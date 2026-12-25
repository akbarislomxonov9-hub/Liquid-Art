import { DEFAULT_FLUID_CONFIG } from '../config/presets';
import { FluidConfig, SymmetryMode, VisualMode } from '../types/liquid';

const VALID_MODES: VisualMode[] = [
  'rainbow',
  'neon',
  'chrome',
  'ink',
  'holographic',
  'galaxy',
  'fire',
  'minimal',
];

const VALID_SYMMETRY: SymmetryMode[] = [
  'none',
  'mirror-x',
  'mirror-y',
  'quad',
  'kaleido-6',
  'kaleido-8',
];

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const full = mod ? padded + '='.repeat(4 - mod) : padded;
  const bin = atob(full);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeRecipeHash(config: FluidConfig): string {
  const compact = {
    m: config.mode,
    pc: config.primaryColor,
    sc: config.secondaryColor,
    pl: config.palette,
    rc: config.rainbowCycle ? 1 : 0,
    rn: config.randomColors ? 1 : 0,
    ap: config.randomAutoPlay ? 1 : 0,
    bs: config.brushSize,
    bt: config.brushStrength,
    fi: config.flowIntensity,
    si: config.splashIntensity,
    fs: config.flowSpeed,
    v: config.viscosity,
    d: config.density,
    df: config.diffusion,
    sw: config.swirl,
    g: config.gravity,
    gl: config.glowIntensity,
    bl: config.blur,
    c: config.contrast,
    br: config.brightness,
    bg: config.backgroundColor,
    sy: config.symmetry,
  };
  return `#recipe=${toBase64Url(JSON.stringify(compact))}`;
}

export function buildShareUrl(config: FluidConfig): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${encodeRecipeHash(config)}`;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function validHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val)) return val;
  return fallback;
}

export function decodeRecipeFromHash(): Partial<FluidConfig> | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#recipe=')) return null;
    const raw = hash.slice('#recipe='.length);
    if (!raw || raw.length > 2048) return null;
    const data = JSON.parse(fromBase64Url(raw)) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;

    const mode = VALID_MODES.includes(data.m as VisualMode)
      ? (data.m as VisualMode)
      : DEFAULT_FLUID_CONFIG.mode;
    const symmetry = VALID_SYMMETRY.includes(data.sy as SymmetryMode)
      ? (data.sy as SymmetryMode)
      : DEFAULT_FLUID_CONFIG.symmetry;

    const palette = Array.isArray(data.pl)
      ? data.pl
          .filter((x): x is string => typeof x === 'string' && /^#[0-9A-Fa-f]{6}$/.test(x))
          .slice(0, 6)
      : DEFAULT_FLUID_CONFIG.palette;

    return {
      mode,
      primaryColor: validHex(data.pc, DEFAULT_FLUID_CONFIG.primaryColor),
      secondaryColor: validHex(data.sc, DEFAULT_FLUID_CONFIG.secondaryColor),
      palette: palette.length > 0 ? palette : DEFAULT_FLUID_CONFIG.palette,
      rainbowCycle: Boolean(data.rc),
      randomColors: Boolean(data.rn),
      randomAutoPlay: Boolean(data.ap),
      brushSize: clampNum(data.bs, 0.1, 1.5, DEFAULT_FLUID_CONFIG.brushSize),
      brushStrength: clampNum(data.bt, 0.2, 2.0, DEFAULT_FLUID_CONFIG.brushStrength),
      flowIntensity: clampNum(data.fi, 0.2, 2.5, DEFAULT_FLUID_CONFIG.flowIntensity),
      splashIntensity: clampNum(data.si, 0.3, 2.5, DEFAULT_FLUID_CONFIG.splashIntensity),
      flowSpeed: clampNum(data.fs, 0.2, 2.0, DEFAULT_FLUID_CONFIG.flowSpeed),
      viscosity: clampNum(data.v, 0.0, 1.0, DEFAULT_FLUID_CONFIG.viscosity),
      density: clampNum(data.d, 0.15, 0.99, DEFAULT_FLUID_CONFIG.density),
      diffusion: clampNum(data.df, 0.0, 1.0, DEFAULT_FLUID_CONFIG.diffusion),
      swirl: clampNum(data.sw, 0, 60, DEFAULT_FLUID_CONFIG.swirl),
      gravity: clampNum(data.g, -1.0, 1.0, DEFAULT_FLUID_CONFIG.gravity),
      glowIntensity: clampNum(data.gl, 0.0, 1.5, DEFAULT_FLUID_CONFIG.glowIntensity),
      blur: clampNum(data.bl, 0.0, 1.0, DEFAULT_FLUID_CONFIG.blur),
      contrast: clampNum(data.c, 0.6, 1.8, DEFAULT_FLUID_CONFIG.contrast),
      brightness: clampNum(data.br, 0.5, 1.8, DEFAULT_FLUID_CONFIG.brightness),
      backgroundColor: validHex(data.bg, DEFAULT_FLUID_CONFIG.backgroundColor),
      symmetry,
    };
  } catch {
    return null;
  }
}
