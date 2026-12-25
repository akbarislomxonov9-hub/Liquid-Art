import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  CutRippleCallback,
  HangingTearEngine,
} from '../simulation/HangingTearEngine';
import { CutHangConfig } from '../types/liquid';
import { audioEngine } from '../utils/audioEngine';

export interface HangingTearLayerHandle {
  resetPhoto: () => void;
  shredRibbons: () => void;
  dropCutLoose: () => void;
  getCanvas: () => HTMLCanvasElement | null;
}

interface HangingTearLayerProps {
  active: boolean;
  image: HTMLImageElement | null;
  config: CutHangConfig;
  fitMode: 'cover' | 'contain';
  paused?: boolean;
  onRipple?: CutRippleCallback;
}

export const HangingTearLayer = forwardRef<HangingTearLayerHandle, HangingTearLayerProps>(
  function HangingTearLayer({ active, image, config, fitMode, paused = false, onRipple }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<HangingTearEngine | null>(null);
    const configRef = useRef(config);
    const fitRef = useRef(fitMode);
    const onRippleRef = useRef(onRipple);

    configRef.current = config;
    fitRef.current = fitMode;
    onRippleRef.current = onRipple;

    useImperativeHandle(ref, () => ({
      resetPhoto: () => engineRef.current?.resetPhoto(),
      shredRibbons: () => engineRef.current?.shredRibbons(),
      dropCutLoose: () => engineRef.current?.dropCutLoose(),
      getCanvas: () => canvasRef.current,
    }));

    useEffect(() => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new HangingTearEngine(
        canvas,
        configRef.current,
        fitRef.current,
        (nx, ny, dx, dy, sc) => onRippleRef.current?.(nx, ny, dx, dy, sc),
        (intensity) => audioEngine.playRip(intensity)
      );
      engineRef.current = engine;

      const onResize = () => engine.resize();
      window.addEventListener('resize', onResize);

      return () => {
        window.removeEventListener('resize', onResize);
        engine.destroy();
        engineRef.current = null;
      };
    }, [active]);

    // Sync uploaded image into the Verlet cloth/paper mesh
    useEffect(() => {
      if (!active || !engineRef.current) return;
      if (image) {
        engineRef.current.setImage(image);
      } else {
        engineRef.current.clearImage();
      }
    }, [active, image]);

    useEffect(() => {
      engineRef.current?.updateConfig(config, fitMode);
    }, [config, fitMode]);

    useEffect(() => {
      engineRef.current?.setPaused(paused);
    }, [paused]);

    // Capture pointer events directly on the overlay canvas so slashing/grabbing works cleanly
    useEffect(() => {
      if (!active) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const handleDown = (e: PointerEvent) => {
        canvas.setPointerCapture?.(e.pointerId);
        engineRef.current?.onPointerDown(e.clientX, e.clientY);
      };
      const handleMove = (e: PointerEvent) => {
        engineRef.current?.onPointerMove(e.clientX, e.clientY);
      };
      const handleUp = () => {
        engineRef.current?.onPointerUp();
      };

      canvas.addEventListener('pointerdown', handleDown);
      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleUp);

      return () => {
        canvas.removeEventListener('pointerdown', handleDown);
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleUp);
      };
    }, [active]);

    if (!active || !image) return null;

    return (
      <canvas
        ref={canvasRef}
        className={`fixed inset-0 z-[12] block h-full w-full touch-none select-none ${
          config.tool === 'slash' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label="Interactive cut and hang photo canvas"
      />
    );
  }
);
