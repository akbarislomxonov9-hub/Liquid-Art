import { SymmetryMode } from '../types/liquid';

export interface SymPoint {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export const SYMMETRY_MODE_LIST: SymmetryMode[] = [
  'none',
  'mirror-x',
  'mirror-y',
  'quad',
  'kaleido-6',
  'kaleido-8',
];

/**
 * Generates mirrored / rotationally symmetric positions and force vectors
 * around the canvas center (0.5, 0.5) using aspect-ratio compensation for
 * circular kaleidoscope mandalas.
 */
export function getSymmetryTransforms(
  x: number,
  y: number,
  dx: number,
  dy: number,
  mode: SymmetryMode,
  aspectRatio = 1
): SymPoint[] {
  if (mode === 'none') {
    return [{ x, y, dx, dy }];
  }

  if (mode === 'mirror-x') {
    return [
      { x, y, dx, dy },
      { x: 1 - x, y, dx: -dx, dy },
    ];
  }

  if (mode === 'mirror-y') {
    return [
      { x, y, dx, dy },
      { x, y: 1 - y, dx, dy: -dy },
    ];
  }

  if (mode === 'quad') {
    return [
      { x, y, dx, dy },
      { x: 1 - x, y, dx: -dx, dy },
      { x, y: 1 - y, dx, dy: -dy },
      { x: 1 - x, y: 1 - y, dx: -dx, dy: -dy },
    ];
  }

  const petals = mode === 'kaleido-8' ? 8 : 6;
  const cx = (x - 0.5) * aspectRatio;
  const cy = y - 0.5;
  const results: SymPoint[] = [];

  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rx = cx * cos - cy * sin;
    const ry = cx * sin + cy * cos;
    const rdx = dx * cos - dy * sin;
    const rdy = dx * sin + dy * cos;

    results.push({
      x: Math.max(0.01, Math.min(0.99, rx / aspectRatio + 0.5)),
      y: Math.max(0.01, Math.min(0.99, ry + 0.5)),
      dx: rdx,
      dy: rdy,
    });
  }

  return results;
}
