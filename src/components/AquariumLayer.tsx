import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { AquariumEngine, RippleCallback } from '../simulation/AquariumEngine';
import { AquariumConfig } from '../types/liquid';

export interface AquariumLayerHandle {
  dropFood: (clientX?: number, clientY?: number) => void;
  scatterAll: () => void;
  getCanvas: () => HTMLCanvasElement | null;
}

interface AquariumLayerProps {
  config: AquariumConfig;
  paused?: boolean;
  onRipple?: RippleCallback;
}

export const AquariumLayer = forwardRef<AquariumLayerHandle, AquariumLayerProps>(
  function AquariumLayer({ config, paused = false, onRipple }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<AquariumEngine | null>(null);
    const configRef = useRef(config);
    const onRippleRef = useRef(onRipple);

    configRef.current = config;
    onRippleRef.current = onRipple;

    useImperativeHandle(ref, () => ({
      dropFood: (cx?: number, cy?: number) => engineRef.current?.dropFood(cx, cy),
      scatterAll: () => engineRef.current?.scatterAll(),
      getCanvas: () => canvasRef.current,
    }));

    useEffect(() => {
      if (!config.enabled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new AquariumEngine(canvas, configRef.current, (nx, ny, dx, dy, sc) => {
        onRippleRef.current?.(nx, ny, dx, dy, sc);
      });
      engineRef.current = engine;

      const onPointerMove = (e: PointerEvent) => {
        engine.setPointer(e.clientX, e.clientY, e.buttons > 0, true);
      };
      const onPointerDown = (e: PointerEvent) => {
        engine.setPointer(e.clientX, e.clientY, true, true);
        if (configRef.current.feedMode && (e.target as HTMLElement)?.tagName === 'CANVAS') {
          engine.dropFood(e.clientX, e.clientY);
        }
      };
      const onPointerUp = (e: PointerEvent) => {
        engine.setPointer(e.clientX, e.clientY, false, e.pointerType !== 'touch');
      };
      const onPointerLeave = () => {
        engine.clearPointer();
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave);

      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        document.removeEventListener('pointerleave', onPointerLeave);
        engine.destroy();
        engineRef.current = null;
      };
    }, [config.enabled]);

    useEffect(() => {
      engineRef.current?.updateConfig(config);
    }, [config]);

    useEffect(() => {
      engineRef.current?.setPaused(paused);
    }, [paused]);

    if (!config.enabled) return null;

    return (
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[15] block h-full w-full"
        aria-hidden="true"
      />
    );
  }
);
