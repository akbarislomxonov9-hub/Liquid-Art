import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CanvasFallbackEngine } from '../simulation/CanvasFallbackEngine';
import { FluidEngine } from '../simulation/FluidEngine';
import { FluidConfig, SimulationQuality } from '../types/liquid';
import { audioEngine } from '../utils/audioEngine';

export interface FluidCanvasHandle {
  clear: () => void;
  randomize: () => void;
  burst: (x?: number, y?: number) => void;
  undo: () => boolean;
  redo: () => boolean;
  exportDataUrl: (format?: 'png' | 'jpeg', quality?: number) => string;
  exportThumbnail: (maxSize?: number) => string;
  getCanvas: () => HTMLCanvasElement | null;
  captureFrameCanvas: () => HTMLCanvasElement | null;
  setUploadedImage: (img: HTMLImageElement) => void;
  reapplyImage: () => void;
  clearUploadedImage: () => void;
  healTears: () => void;
  setPortal: (active: boolean, x?: number, y?: number, strength?: number) => void;
  triggerSupernova: (x?: number, y?: number) => void;
  injectAudioPulse: (bass: number, mid: number, treble: number, beat: boolean) => void;
}

interface FluidCanvasProps {
  config: FluidConfig;
  quality: SimulationQuality;
  paused?: boolean;
  interactive?: boolean;
  ambientSwirl?: boolean;
  hasImage?: boolean;
  tearMode?: boolean;
  portalActive?: boolean;
  className?: string;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  onEngineModeChange?: (isFallback: boolean) => void;
  onTearModeAutoActivate?: () => void;
  onSupernovaTriggered?: () => void;
}

interface PointerTrack {
  x: number;
  y: number;
  clientX: number;
  clientY: number;
  time: number;
  holdStart: number;
  armedTear: boolean;
}

interface ChargeIndicator {
  x: number;
  y: number;
  progress: number; // 0..1
  armed: boolean;
}

const TEAR_HOLD_MS = 2000;

export const FluidCanvas = forwardRef<FluidCanvasHandle, FluidCanvasProps>(
  function FluidCanvas(
    {
      config,
      quality,
      paused = false,
      interactive = true,
      ambientSwirl = true,
      hasImage = false,
      tearMode = false,
      portalActive = false,
      className = '',
      onHistoryChange,
      onEngineModeChange,
      onTearModeAutoActivate,
      onSupernovaTriggered,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<FluidEngine | null>(null);
    const fallbackRef = useRef<CanvasFallbackEngine | null>(null);
    const pointersRef = useRef<Map<number, PointerTrack>>(new Map());
    const clickCountRef = useRef<number>(0);
    const clickTimerRef = useRef<number | null>(null);
    const chargeRafRef = useRef<number | null>(null);
    const configRef = useRef<FluidConfig>(config);
    const hasImageRef = useRef(hasImage);
    const tearModeRef = useRef(tearMode);
    const portalActiveRef = useRef(portalActive);
    const onTearAutoRef = useRef(onTearModeAutoActivate);
    const onSupernovaRef = useRef(onSupernovaTriggered);

    const [contextLost, setContextLost] = useState(false);
    const [chargeUi, setChargeUi] = useState<ChargeIndicator | null>(null);

    configRef.current = config;
    hasImageRef.current = hasImage;
    tearModeRef.current = tearMode;
    portalActiveRef.current = portalActive;
    onTearAutoRef.current = onTearModeAutoActivate;
    onSupernovaRef.current = onSupernovaTriggered;

    useImperativeHandle(ref, () => ({
      clear: () => {
        if (engineRef.current) engineRef.current.clear();
        else fallbackRef.current?.clear();
      },
      randomize: () => {
        audioEngine.playSplash(1.1);
        if (engineRef.current) engineRef.current.randomizeScene();
        else fallbackRef.current?.randomizeScene();
      },
      burst: (x = 0.5, y = 0.5) => {
        audioEngine.playSplash(1.2);
        if (engineRef.current) engineRef.current.triggerBurst(x, y, 1.15);
        else fallbackRef.current?.triggerBurst(x, y, 1.15);
      },
      undo: () => engineRef.current?.undo() ?? false,
      redo: () => engineRef.current?.redo() ?? false,
      exportDataUrl: (format = 'png', q = 0.92) => {
        if (engineRef.current) return engineRef.current.exportDataUrl(format, q);
        if (fallbackRef.current) return fallbackRef.current.exportDataUrl(format, q);
        return '';
      },
      exportThumbnail: (maxSize = 640) => {
        if (engineRef.current) return engineRef.current.exportThumbnail(maxSize);
        if (fallbackRef.current) return fallbackRef.current.exportThumbnail(maxSize);
        return '';
      },
      getCanvas: () => canvasRef.current,
      captureFrameCanvas: () => {
        if (engineRef.current) return engineRef.current.getExportCanvas('png');
        return canvasRef.current;
      },
      setUploadedImage: (img: HTMLImageElement) => {
        if (engineRef.current) engineRef.current.setUploadedImage(img);
        else fallbackRef.current?.setUploadedImage(img);
      },
      reapplyImage: () => {
        if (engineRef.current) engineRef.current.reapplyImage();
        else fallbackRef.current?.reapplyImage();
      },
      clearUploadedImage: () => {
        if (engineRef.current) engineRef.current.clearUploadedImage();
        else fallbackRef.current?.clearUploadedImage();
      },
      healTears: () => {
        if (engineRef.current) engineRef.current.healTears();
        else fallbackRef.current?.healTears();
      },
      setPortal: (active: boolean, x = 0.5, y = 0.5, strength = 1.0) => {
        if (engineRef.current) engineRef.current.setPortal(active, x, y, strength);
        else fallbackRef.current?.setPortal(active, x, y);
      },
      triggerSupernova: (x?: number, y?: number) => {
        audioEngine.playSupernova();
        if (engineRef.current) engineRef.current.triggerSupernova(x, y);
        else fallbackRef.current?.triggerSupernova(x, y);
      },
      injectAudioPulse: (bass: number, mid: number, treble: number, beat: boolean) => {
        if (engineRef.current) engineRef.current.injectAudioPulse(bass, mid, treble, beat);
        else fallbackRef.current?.injectAudioPulse(bass, mid, treble, beat);
      },
    }));

    // Initialize simulation engine once
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      let mounted = true;
      try {
        const engine = new FluidEngine(canvas, configRef.current, {
          quality,
          ambientSwirl,
          onContextLost: () => {
            if (mounted) setContextLost(true);
          },
          onContextRestored: () => {
            if (mounted) setContextLost(false);
          },
          onHistoryChange: (canUndo, canRedo) => {
            onHistoryChange?.(canUndo, canRedo);
          },
        });
        engineRef.current = engine;
        onEngineModeChange?.(false);
      } catch {
        try {
          const fallback = new CanvasFallbackEngine(canvas, configRef.current);
          fallbackRef.current = fallback;
          onEngineModeChange?.(true);
        } catch {
          onEngineModeChange?.(true);
        }
      }

      return () => {
        mounted = false;
        if (engineRef.current) {
          engineRef.current.destroy();
          engineRef.current = null;
        }
        if (fallbackRef.current) {
          fallbackRef.current.destroy();
          fallbackRef.current = null;
        }
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Live config sync
    useEffect(() => {
      engineRef.current?.updateConfig(config);
      fallbackRef.current?.updateConfig(config);
    }, [config]);

    // Quality sync
    useEffect(() => {
      engineRef.current?.setQuality(quality);
    }, [quality]);

    // Pause sync
    useEffect(() => {
      engineRef.current?.setPaused(paused);
      fallbackRef.current?.setPaused(paused);
    }, [paused]);

    // Pointer interactions (works for mouse & multi-touch, 2s hold-to-tear ring, pull-hard tear, portal drag)
    useEffect(() => {
      if (!interactive) return;
      const el = containerRef.current;
      if (!el) return;

      const getNormPos = (clientX: number, clientY: number) => {
        const rect = el.getBoundingClientRect();
        return {
          x: (clientX - rect.left) / Math.max(1, rect.width),
          y: 1 - (clientY - rect.top) / Math.max(1, rect.height),
        };
      };

      const stopChargeLoop = () => {
        if (chargeRafRef.current !== null) {
          cancelAnimationFrame(chargeRafRef.current);
          chargeRafRef.current = null;
        }
        setChargeUi(null);
      };

      const startChargeLoop = (pointerId: number) => {
        if (chargeRafRef.current !== null) cancelAnimationFrame(chargeRafRef.current);
        const tick = () => {
          const track = pointersRef.current.get(pointerId);
          if (!track || !hasImageRef.current || tearModeRef.current) {
            setChargeUi(null);
            chargeRafRef.current = null;
            return;
          }
          const elapsed = performance.now() - track.holdStart;
          const progress = Math.min(1, elapsed / TEAR_HOLD_MS);
          if (progress >= 1 && !track.armedTear) {
            track.armedTear = true;
            audioEngine.playTearLock();
            onTearAutoRef.current?.();
            setChargeUi({
              x: track.clientX,
              y: track.clientY,
              progress: 1,
              armed: true,
            });
            window.setTimeout(() => {
              setChargeUi((curr) => (curr?.armed ? null : curr));
            }, 650);
            chargeRafRef.current = null;
            return;
          }
          if (elapsed > 140) {
            setChargeUi({
              x: track.clientX,
              y: track.clientY,
              progress,
              armed: false,
            });
          }
          chargeRafRef.current = requestAnimationFrame(tick);
        };
        chargeRafRef.current = requestAnimationFrame(tick);
      };

      const splatMove = (id: number, clientX: number, clientY: number) => {
        const pos = getNormPos(clientX, clientY);
        const now = performance.now();
        const prev = pointersRef.current.get(id);
        const isHeld = Boolean(prev);

        const nextTrack: PointerTrack = {
          x: pos.x,
          y: pos.y,
          clientX,
          clientY,
          time: now,
          holdStart: prev?.holdStart ?? now,
          armedTear: prev?.armedTear ?? false,
        };
        if (isHeld) {
          pointersRef.current.set(id, nextTrack);
        }
        if (!prev) return;

        const dx = pos.x - prev.x;
        const dy = pos.y - prev.y;
        const dist = Math.hypot(dx, dy);
        const dtSec = Math.max(0.008, (now - prev.time) / 1000);
        const speed = dist / dtSec;
        if (dist < 0.0005) return;

        // Dragging while Gravity Portal is active steers the black hole smoothly
        if (portalActiveRef.current && isHeld) {
          engineRef.current?.movePortal(pos.x, pos.y);
          fallbackRef.current?.movePortal(pos.x, pos.y);
        }

        // Photo Tear Trigger:
        // 1) Tear Mode active (manually toggled or locked after 2s press-and-hold)
        // 2) OR holding pointer down on an image and pulling HARD/FAST (speed > 1.75)
        const canTearPhoto = hasImageRef.current && configRef.current.imageMode === 'elastic';
        const hardPull = isHeld && speed > 1.75 && dist > 0.008;
        if (canTearPhoto && (tearModeRef.current || nextTrack.armedTear || hardPull)) {
          const tearWidth = Math.min(0.088, 0.028 + speed * 0.018);
          if (engineRef.current) {
            engineRef.current.tearSegment(prev.x, prev.y, pos.x, pos.y, tearWidth);
          } else {
            fallbackRef.current?.tearSegment(prev.x, prev.y, pos.x, pos.y, tearWidth);
          }
          audioEngine.playRip(Math.min(1.6, 0.65 + speed * 0.3));
        }

        const velocityScale = Math.min(1.8, 0.8 + speed * 0.25);
        const fx = dx * 5200 * velocityScale;
        const fy = dy * 5200 * velocityScale;

        if (engineRef.current) {
          engineRef.current.splatNormalized(
            pos.x,
            pos.y,
            fx,
            fy,
            undefined,
            Math.min(1.6, 0.9 + speed * 0.08)
          );
          if (speed > 2.2) {
            engineRef.current.splatNormalized(
              pos.x + dx * 0.25,
              pos.y + dy * 0.25,
              fx * 0.7,
              fy * 0.7,
              undefined,
              0.75
            );
          }
        } else {
          fallbackRef.current?.splatNormalized(pos.x, pos.y, fx, fy, undefined, velocityScale);
        }

        audioEngine.playFlow(Math.min(1, speed * 0.42));
      };

      const handlePointerDown = (e: PointerEvent) => {
        // Ignore clicks on UI controls floating over the canvas
        if (e.target !== canvasRef.current && e.target !== el) return;
        const pos = getNormPos(e.clientX, e.clientY);
        const now = performance.now();
        engineRef.current?.saveSnapshot();
        pointersRef.current.set(e.pointerId, {
          x: pos.x,
          y: pos.y,
          clientX: e.clientX,
          clientY: e.clientY,
          time: now,
          holdStart: now,
          armedTear: tearModeRef.current,
        });

        // Start 2-second press-and-hold radial charge indicator when photo is loaded
        if (hasImageRef.current && configRef.current.imageMode === 'elastic' && !tearModeRef.current) {
          startChargeLoop(e.pointerId);
        }

        // Begin continuous press-and-hold radial squeeze & color jetting
        if (engineRef.current) engineRef.current.setHoldPoint(e.pointerId, pos.x, pos.y);
        else fallbackRef.current?.setHoldPoint(e.pointerId, pos.x, pos.y);

        // If portal is active, move portal gently or detonate on double-click
        if (portalActiveRef.current) {
          engineRef.current?.movePortal(pos.x, pos.y);
          fallbackRef.current?.movePortal(pos.x, pos.y);
        }

        clickCountRef.current += 1;
        if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);

        if (clickCountRef.current >= 2) {
          clickCountRef.current = 0;
          if (portalActiveRef.current) {
            audioEngine.playSupernova();
            if (engineRef.current) engineRef.current.triggerSupernova(pos.x, pos.y);
            else fallbackRef.current?.triggerSupernova(pos.x, pos.y);
            onSupernovaRef.current?.();
          } else {
            audioEngine.playSplash(1.5);
            if (engineRef.current) engineRef.current.triggerMegaSplash(pos.x, pos.y);
            else fallbackRef.current?.triggerMegaSplash(pos.x, pos.y);
          }
        } else {
          audioEngine.playSplash(1.05);
          if (engineRef.current) engineRef.current.triggerBurst(pos.x, pos.y, 1.15);
          else fallbackRef.current?.triggerBurst(pos.x, pos.y, 1.15);
          clickTimerRef.current = window.setTimeout(() => {
            clickCountRef.current = 0;
          }, 260);
        }
      };

      const handlePointerMove = (e: PointerEvent) => {
        // Mouse always trails smoothly; touch trails while pressed
        if (e.pointerType === 'touch' && !pointersRef.current.has(e.pointerId)) return;
        const pos = getNormPos(e.clientX, e.clientY);
        if (pointersRef.current.has(e.pointerId)) {
          engineRef.current?.updateHoldPoint(e.pointerId, pos.x, pos.y);
          fallbackRef.current?.updateHoldPoint(e.pointerId, pos.x, pos.y);
        }
        splatMove(e.pointerId, e.clientX, e.clientY);
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (!pointersRef.current.has(e.pointerId)) return;
        pointersRef.current.delete(e.pointerId);
        stopChargeLoop();
        // Release squeeze -> trigger fast elastic inward recovery pulse
        if (engineRef.current) engineRef.current.releaseHoldPoint(e.pointerId);
        else fallbackRef.current?.releaseHoldPoint(e.pointerId);
        audioEngine.playFlow(0.65);
      };

      el.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);

      return () => {
        el.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
        stopChargeLoop();
        if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
      };
    }, [interactive]);

    // Resize observer for crisp layout changes
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const ro = new ResizeObserver(() => {
        if (engineRef.current?.resizeCanvas()) {
          engineRef.current.renderDisplay();
        }
        fallbackRef.current?.resizeCanvas();
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    const ringRadius = 26;
    const ringCircumference = 2 * Math.PI * ringRadius;

    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden select-none touch-none ${className}`}
        style={{ backgroundColor: config.backgroundColor || '#08090D' }}
      >
        <canvas
          ref={canvasRef}
          className={`block w-full h-full ${tearMode && hasImage ? 'cursor-cell' : 'cursor-crosshair'}`}
        />

        {/* 2-second hold-to-activate Tear Mode circular charge ring */}
        {chargeUi && (
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
            style={{ left: chargeUi.x, top: chargeUi.y }}
          >
            <svg width="68" height="68" viewBox="0 0 68 68" className="-rotate-90 drop-shadow-[0_0_12px_rgba(236,72,153,0.7)]">
              <circle
                cx="34"
                cy="34"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="3"
              />
              <circle
                cx="34"
                cy="34"
                r={ringRadius}
                fill="none"
                stroke={chargeUi.armed ? '#22D3EE' : '#EC4899'}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - chargeUi.progress)}
              />
            </svg>
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#08090D]/90 text-white text-sm">
            Restoring WebGL graphics context…
          </div>
        )}
      </div>
    );
  }
);
