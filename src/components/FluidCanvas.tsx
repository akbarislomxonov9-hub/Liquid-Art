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
  splatRipple: (
    x: number,
    y: number,
    dx: number,
    dy: number,
    radiusScale?: number,
    color?: { r: number; g: number; b: number }
  ) => void;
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
}

interface TearTrailPoint {
  x: number;
  y: number;
  life: number;
}

interface TearSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  isDust?: boolean;
}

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
    const tearFxCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<FluidEngine | null>(null);
    const fallbackRef = useRef<CanvasFallbackEngine | null>(null);
    const pointersRef = useRef<Map<number, PointerTrack>>(new Map());
    const clickCountRef = useRef<number>(0);
    const clickTimerRef = useRef<number | null>(null);
    const tearTrailRef = useRef<TearTrailPoint[]>([]);
    const tearSparksRef = useRef<TearSpark[]>([]);
    const tearPointerRef = useRef<{ x: number; y: number; down: boolean; inside: boolean }>({
      x: 0,
      y: 0,
      down: false,
      inside: false,
    });
    const tearFxRafRef = useRef<number | null>(null);
    const configRef = useRef<FluidConfig>(config);
    const hasImageRef = useRef(hasImage);
    const tearModeRef = useRef(tearMode);
    const portalActiveRef = useRef(portalActive);
    const onSupernovaRef = useRef(onSupernovaTriggered);

    const [contextLost, setContextLost] = useState(false);

    configRef.current = config;
    hasImageRef.current = hasImage;
    tearModeRef.current = tearMode;
    portalActiveRef.current = portalActive;
    onSupernovaRef.current = onSupernovaTriggered;
    void onTearModeAutoActivate;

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
      splatRipple: (
        x: number,
        y: number,
        dx: number,
        dy: number,
        radiusScale = 1.0,
        color?: { r: number; g: number; b: number }
      ) => {
        const tint = color ?? { r: 0.16, g: 0.52, b: 0.68 };
        if (engineRef.current) engineRef.current.splatNormalized(x, y, dx, dy, tint, radiusScale);
        else fallbackRef.current?.splatNormalized(x, y, dx, dy, tint, radiusScale);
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

    // Dedicated rAF renderer for elastic tear mode visual FX (blade trail, sparks, dust, reticle)
    useEffect(() => {
      const fxCanvas = tearFxCanvasRef.current;
      const el = containerRef.current;
      if (!fxCanvas || !el) return;

      const resizeFx = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, el.clientWidth);
        const h = Math.max(1, el.clientHeight);
        if (fxCanvas.width !== Math.round(w * dpr) || fxCanvas.height !== Math.round(h * dpr)) {
          fxCanvas.width = Math.round(w * dpr);
          fxCanvas.height = Math.round(h * dpr);
        }
      };
      resizeFx();

      let lastTime = performance.now();
      const renderFx = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const ctx = fxCanvas.getContext('2d');
        const activeTear =
          tearModeRef.current && hasImageRef.current && configRef.current.imageMode === 'elastic';
        const trail = tearTrailRef.current;
        const sparks = tearSparksRef.current;

        if (!ctx) {
          tearFxRafRef.current = null;
          return;
        }

        resizeFx();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = fxCanvas.width / dpr;
        const h = fxCanvas.height / dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Update trail points
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= dt * 3.1;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }

        // 3-layer chromatic energy blade trail (cyan outer -> pink core -> white hot filament)
        if (trail.length >= 2) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1];
            const b = trail[i];
            const life = Math.max(0, Math.min(1, b.life));
            const alpha = life * life;
            const dist = Math.hypot(b.x - a.x, b.y - a.y);
            if (dist > 180) continue;

            // Outer electric cyan glow
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.55})`;
            ctx.lineWidth = 10 * life + 2;
            ctx.stroke();

            // Mid magenta / pink core
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(236, 72, 153, ${alpha * 0.85})`;
            ctx.lineWidth = 4.2 * life + 1;
            ctx.stroke();

            // Inner white-hot filament
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.96})`;
            ctx.lineWidth = 1.8 * life + 0.5;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Update & draw sparks and paper-dust motes bursting from the tear seam
        if (sparks.length > 0) {
          ctx.save();
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life -= dt;
            if (s.life <= 0) {
              sparks.splice(i, 1);
              continue;
            }
            const t = s.life / s.maxLife;
            if (s.isDust) {
              s.vx *= 0.95;
              s.vy = s.vy * 0.95 - 12 * dt;
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              ctx.globalAlpha = t * 0.72;
              ctx.fillStyle = s.color;
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.size * (0.65 + 0.35 * t), 0, Math.PI * 2);
              ctx.fill();
            } else {
              s.vx *= 0.92;
              s.vy = s.vy * 0.92 + 260 * dt;
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              const speed = Math.hypot(s.vx, s.vy);
              const len = Math.min(14, Math.max(3, speed * 0.032));
              const nx = speed > 0.01 ? s.vx / speed : 1;
              const ny = speed > 0.01 ? s.vy / speed : 0;

              ctx.globalAlpha = Math.pow(t, 0.75);
              ctx.strokeStyle = s.color;
              ctx.lineWidth = s.size * t + 0.6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(s.x - nx * len, s.y - ny * len);
              ctx.lineTo(s.x + nx * len * 0.35, s.y + ny * len * 0.35);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Precision blade reticle & pressed diamond glint in explicit Tear Mode
        const ptr = tearPointerRef.current;
        if (activeTear && ptr.inside) {
          ctx.save();
          ctx.translate(ptr.x, ptr.y);
          if (ptr.down) {
            const pulse = 1 + Math.sin(now * 0.025) * 0.14;
            // Inner razor aura
            const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 26 * pulse);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
            grad.addColorStop(0.32, 'rgba(236, 72, 153, 0.55)');
            grad.addColorStop(0.7, 'rgba(34, 211, 238, 0.18)');
            grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
            ctx.fill();

            // 4-point diamond razor glint
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.lineWidth = 1.6;
            const r = 13 * pulse;
            ctx.beginPath();
            ctx.moveTo(-r, 0);
            ctx.lineTo(r, 0);
            ctx.moveTo(0, -r);
            ctx.lineTo(0, r);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, 16 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(236, 72, 153, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else {
            // Subtle hover precision blade ring
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(236, 72, 153, 0.72)';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([5, 4]);
            ctx.lineDashOffset = -now * 0.025;
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
          }
          ctx.restore();
        }

        if (activeTear || trail.length > 0 || sparks.length > 0) {
          tearFxRafRef.current = requestAnimationFrame(renderFx);
        } else {
          tearFxRafRef.current = null;
        }
      };

      const startFxLoop = () => {
        if (tearFxRafRef.current === null) {
          lastTime = performance.now();
          tearFxRafRef.current = requestAnimationFrame(renderFx);
        }
      };

      // Expose starter via property on canvas element to avoid extra React state
      (fxCanvas as HTMLCanvasElement & { __startFx?: () => void }).__startFx = startFxLoop;

      if (tearMode && hasImage && config.imageMode === 'elastic') {
        startFxLoop();
      }

      return () => {
        if (tearFxRafRef.current !== null) {
          cancelAnimationFrame(tearFxRafRef.current);
          tearFxRafRef.current = null;
        }
      };
    }, [tearMode, hasImage, config.imageMode]);

    // Pointer interactions (works for mouse & multi-touch, explicit tear mode with rich FX, portal drag)
    useEffect(() => {
      if (!interactive) return;
      const el = containerRef.current;
      if (!el) return;

      const getLocalPos = (clientX: number, clientY: number) => {
        const rect = el.getBoundingClientRect();
        return {
          lx: clientX - rect.left,
          ly: clientY - rect.top,
          nx: (clientX - rect.left) / Math.max(1, rect.width),
          ny: 1 - (clientY - rect.top) / Math.max(1, rect.height),
        };
      };

      const wakeTearFx = () => {
        const fx = tearFxCanvasRef.current as (HTMLCanvasElement & { __startFx?: () => void }) | null;
        fx?.__startFx?.();
      };

      const emitTearBurst = (x: number, y: number, dx: number, dy: number, intensity: number) => {
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const px = -dy / len;
        const py = dx / len;
        const palette = ['#FFFFFF', '#22D3EE', '#EC4899', '#FBBF24', '#F8FAFC'];
        const sparkCount = Math.min(10, Math.max(3, Math.round(3 + intensity * 4)));
        const sparks = tearSparksRef.current;

        for (let i = 0; i < sparkCount; i++) {
          const side = i % 2 === 0 ? 1 : -1;
          const spread = (Math.random() - 0.5) * 180;
          const speed = 90 + Math.random() * 210 * Math.min(1.6, intensity);
          const color = palette[Math.floor(Math.random() * palette.length)];
          sparks.push({
            x,
            y,
            vx: px * side * speed + spread * 0.55 - (dx / len) * 60,
            vy: py * side * speed + spread * 0.55 - (dy / len) * 60,
            size: 1.4 + Math.random() * 2.2,
            life: 0.22 + Math.random() * 0.26,
            maxLife: 0.48,
            color,
          });
        }

        // Paper-lint dust motes drifting out of the ripped seam
        for (let i = 0; i < 3; i++) {
          sparks.push({
            x: x + (Math.random() - 0.5) * 12,
            y: y + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 95,
            vy: (Math.random() - 0.5) * 65 - 15,
            size: 1.8 + Math.random() * 2.6,
            life: 0.45 + Math.random() * 0.5,
            maxLife: 0.95,
            color: i === 0 ? '#FEF3C7' : '#F1F5F9',
            isDust: true,
          });
        }

        if (sparks.length > 260) {
          sparks.splice(0, sparks.length - 260);
        }
      };

      const splatMove = (id: number, clientX: number, clientY: number) => {
        const { lx, ly, nx, ny } = getLocalPos(clientX, clientY);
        const now = performance.now();
        const prev = pointersRef.current.get(id);
        const isHeld = Boolean(prev);

        tearPointerRef.current.x = lx;
        tearPointerRef.current.y = ly;
        tearPointerRef.current.inside = true;
        if (tearModeRef.current && hasImageRef.current && configRef.current.imageMode === 'elastic') {
          wakeTearFx();
        }

        const nextTrack: PointerTrack = {
          x: nx,
          y: ny,
          clientX,
          clientY,
          time: now,
        };
        if (isHeld) {
          pointersRef.current.set(id, nextTrack);
        }
        if (!prev) return;

        const dx = nx - prev.x;
        const dy = ny - prev.y;
        const dist = Math.hypot(dx, dy);
        const dtSec = Math.max(0.008, (now - prev.time) / 1000);
        const speed = dist / dtSec;
        if (dist < 0.0005) return;

        // Dragging while Gravity Portal is active steers the black hole smoothly
        if (portalActiveRef.current && isHeld) {
          engineRef.current?.movePortal(nx, ny);
          fallbackRef.current?.movePortal(nx, ny);
        }

        // Photo Tear only activates when user explicitly enables Tear Mode button;
        // otherwise keep 100% pure liquid water warp & ripple effect.
        const canTearPhoto = hasImageRef.current && configRef.current.imageMode === 'elastic';
        if (canTearPhoto && tearModeRef.current) {
          const tearWidth = Math.min(0.088, 0.028 + speed * 0.018);
          if (engineRef.current) {
            engineRef.current.tearSegment(prev.x, prev.y, nx, ny, tearWidth);
          } else {
            fallbackRef.current?.tearSegment(prev.x, prev.y, nx, ny, tearWidth);
          }
          audioEngine.playRip(Math.min(1.6, 0.65 + speed * 0.3));

          const rect = el.getBoundingClientRect();
          const plx = prev.x * rect.width;
          const ply = (1 - prev.y) * rect.height;
          tearTrailRef.current.push({ x: lx, y: ly, life: 1.0 });
          if (tearTrailRef.current.length > 48) tearTrailRef.current.shift();
          emitTearBurst(lx, ly, lx - plx, ly - ply, Math.min(1.8, 0.6 + speed * 0.35));
          wakeTearFx();
        }

        const velocityScale = Math.min(1.8, 0.8 + speed * 0.25);
        const fx = dx * 5200 * velocityScale;
        const fy = dy * 5200 * velocityScale;

        if (engineRef.current) {
          engineRef.current.splatNormalized(
            nx,
            ny,
            fx,
            fy,
            undefined,
            Math.min(1.6, 0.9 + speed * 0.08)
          );
          if (speed > 2.2) {
            engineRef.current.splatNormalized(
              nx + dx * 0.25,
              ny + dy * 0.25,
              fx * 0.7,
              fy * 0.7,
              undefined,
              0.75
            );
          }
        } else {
          fallbackRef.current?.splatNormalized(nx, ny, fx, fy, undefined, velocityScale);
        }

        audioEngine.playFlow(Math.min(1, speed * 0.42));
      };

      const handlePointerDown = (e: PointerEvent) => {
        // Ignore clicks on UI controls floating over the canvas
        if (e.target !== canvasRef.current && e.target !== el) return;
        const { lx, ly, nx, ny } = getLocalPos(e.clientX, e.clientY);
        const now = performance.now();
        engineRef.current?.saveSnapshot();
        pointersRef.current.set(e.pointerId, {
          x: nx,
          y: ny,
          clientX: e.clientX,
          clientY: e.clientY,
          time: now,
        });

        tearPointerRef.current = { x: lx, y: ly, down: true, inside: true };

        // Emit immediate puncture spark flash when pressing down in explicit Tear Mode
        const canTearPhoto = hasImageRef.current && configRef.current.imageMode === 'elastic';
        if (canTearPhoto && tearModeRef.current) {
          tearTrailRef.current.push({ x: lx, y: ly, life: 1.0 });
          emitTearBurst(lx, ly, 1, 0, 1.35);
          audioEngine.playRip(0.95);
          wakeTearFx();
        }

        // Begin continuous press-and-hold radial water squeeze & color jetting
        if (engineRef.current) engineRef.current.setHoldPoint(e.pointerId, nx, ny);
        else fallbackRef.current?.setHoldPoint(e.pointerId, nx, ny);

        // If portal is active, move portal gently or detonate on double-click
        if (portalActiveRef.current) {
          engineRef.current?.movePortal(nx, ny);
          fallbackRef.current?.movePortal(nx, ny);
        }

        clickCountRef.current += 1;
        if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);

        if (clickCountRef.current >= 2) {
          clickCountRef.current = 0;
          if (portalActiveRef.current) {
            audioEngine.playSupernova();
            if (engineRef.current) engineRef.current.triggerSupernova(nx, ny);
            else fallbackRef.current?.triggerSupernova(nx, ny);
            onSupernovaRef.current?.();
          } else {
            audioEngine.playSplash(1.5);
            if (engineRef.current) engineRef.current.triggerMegaSplash(nx, ny);
            else fallbackRef.current?.triggerMegaSplash(nx, ny);
          }
        } else {
          audioEngine.playSplash(1.05);
          if (engineRef.current) engineRef.current.triggerBurst(nx, ny, 1.15);
          else fallbackRef.current?.triggerBurst(nx, ny, 1.15);
          clickTimerRef.current = window.setTimeout(() => {
            clickCountRef.current = 0;
          }, 260);
        }
      };

      const handlePointerMove = (e: PointerEvent) => {
        // Mouse always trails smoothly; touch trails while pressed
        if (e.pointerType === 'touch' && !pointersRef.current.has(e.pointerId)) return;
        const { nx, ny } = getLocalPos(e.clientX, e.clientY);
        if (pointersRef.current.has(e.pointerId)) {
          engineRef.current?.updateHoldPoint(e.pointerId, nx, ny);
          fallbackRef.current?.updateHoldPoint(e.pointerId, nx, ny);
        }
        splatMove(e.pointerId, e.clientX, e.clientY);
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (!pointersRef.current.has(e.pointerId)) return;
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size === 0) {
          tearPointerRef.current.down = false;
        }
        // Release squeeze -> trigger fast elastic inward recovery pulse
        if (engineRef.current) engineRef.current.releaseHoldPoint(e.pointerId);
        else fallbackRef.current?.releaseHoldPoint(e.pointerId);
        audioEngine.playFlow(0.65);
      };

      const handlePointerLeave = () => {
        tearPointerRef.current.inside = false;
      };

      el.addEventListener('pointerdown', handlePointerDown);
      el.addEventListener('pointerleave', handlePointerLeave);
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);

      return () => {
        el.removeEventListener('pointerdown', handlePointerDown);
        el.removeEventListener('pointerleave', handlePointerLeave);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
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
        const fxCanvas = tearFxCanvasRef.current;
        if (fxCanvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          fxCanvas.width = Math.max(1, Math.round(el.clientWidth * dpr));
          fxCanvas.height = Math.max(1, Math.round(el.clientHeight * dpr));
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden select-none touch-none ${className}`}
        style={{ backgroundColor: config.backgroundColor || '#08090D' }}
      >
        <canvas
          ref={canvasRef}
          className={`block w-full h-full ${tearMode && hasImage ? 'cursor-none' : 'cursor-crosshair'}`}
        />

        {/* Real-time elastic tear blade trail, spark bursts, paper dust & precision reticle */}
        <canvas
          ref={tearFxCanvasRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#08090D]/90 text-white text-sm">
            Restoring WebGL graphics context…
          </div>
        )}
      </div>
    );
  }
);
