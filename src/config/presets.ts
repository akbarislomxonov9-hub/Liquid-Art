import { AppSettings, FluidConfig, FluidPreset, VisualMode } from '../types/liquid';

export interface ColorPaletteDef {
  id: string;
  name: string;
  colors: string[];
  background: string;
}

export const COLOR_PALETTES: ColorPaletteDef[] = [
  {
    id: 'electric-aurora',
    name: 'Aurora',
    colors: ['#8B5CF6', '#06B6D4', '#EC4899', '#3B82F6'],
    background: '#08090D',
  },
  {
    id: 'solar-flare',
    name: 'Solar',
    colors: ['#F97316', '#EF4444', '#FACC15', '#EC4899'],
    background: '#090606',
  },
  {
    id: 'deep-abyss',
    name: 'Abyss',
    colors: ['#0EA5E9', '#1D4ED8', '#2DD4BF', '#6366F1'],
    background: '#040812',
  },
  {
    id: 'prism-rose',
    name: 'Prism',
    colors: ['#F472B6', '#C084FC', '#38BDF8', '#FB7185'],
    background: '#0B0712',
  },
  {
    id: 'liquid-silver',
    name: 'Silver',
    colors: ['#E2E8F0', '#94A3B8', '#CBD5E1', '#64748B'],
    background: '#08090D',
  },
  {
    id: 'sumi-ink',
    name: 'Sumi',
    colors: ['#1E293B', '#334155', '#0F172A', '#475569'],
    background: '#F4F3EF',
  },
];

export const MODE_CONFIGS: Record<
  VisualMode,
  {
    accent: string;
    gradient: string;
    overrides: Partial<FluidConfig>;
  }
> = {
  rainbow: {
    accent: '#8B5CF6',
    gradient: 'linear-gradient(135deg, #8B5CF6, #06B6D4, #EC4899, #F97316)',
    overrides: {
      mode: 'rainbow',
      rainbowCycle: true,
      palette: ['#8B5CF6', '#06B6D4', '#EC4899', '#F97316', '#3B82F6'],
      primaryColor: '#8B5CF6',
      secondaryColor: '#06B6D4',
      backgroundColor: '#08090D',
      glowIntensity: 0.55,
      blur: 0.08,
      contrast: 1.08,
      brightness: 1.08,
      swirl: 32,
      gravity: 0,
      viscosity: 0.14,
      density: 0.88,
      diffusion: 0.18,
    },
  },
  neon: {
    accent: '#06B6D4',
    gradient: 'linear-gradient(135deg, #00F5FF, #C026D3, #3B82F6)',
    overrides: {
      mode: 'neon',
      rainbowCycle: false,
      palette: ['#00F5FF', '#FF00A8', '#7C3AED', '#3B82F6'],
      primaryColor: '#00F5FF',
      secondaryColor: '#FF00A8',
      backgroundColor: '#050509',
      glowIntensity: 1.15,
      blur: 0.16,
      contrast: 1.26,
      brightness: 1.2,
      swirl: 38,
      gravity: 0,
      viscosity: 0.1,
      density: 0.84,
      diffusion: 0.22,
    },
  },
  chrome: {
    accent: '#CBD5E1',
    gradient: 'linear-gradient(135deg, #F8FAFC, #64748B, #E2E8F0)',
    overrides: {
      mode: 'chrome',
      rainbowCycle: false,
      palette: ['#E2E8F0', '#94A3B8', '#CBD5E1', '#F8FAFC'],
      primaryColor: '#E2E8F0',
      secondaryColor: '#64748B',
      backgroundColor: '#090B10',
      glowIntensity: 0.3,
      blur: 0.05,
      contrast: 1.25,
      brightness: 1.1,
      swirl: 22,
      gravity: 0.05,
      viscosity: 0.32,
      density: 0.94,
      diffusion: 0.1,
    },
  },
  ink: {
    accent: '#475569',
    gradient: 'linear-gradient(135deg, #E2E8F0, #475569, #0F172A)',
    overrides: {
      mode: 'ink',
      rainbowCycle: false,
      palette: ['#0F172A', '#1E3A5F', '#334155', '#3B0764'],
      primaryColor: '#1E293B',
      secondaryColor: '#1E3A5F',
      backgroundColor: '#F2EFE9',
      glowIntensity: 0.0,
      blur: 0.06,
      contrast: 1.15,
      brightness: 1.0,
      swirl: 28,
      gravity: 0.12,
      viscosity: 0.24,
      density: 0.95,
      diffusion: 0.34,
    },
  },
  holographic: {
    accent: '#EC4899',
    gradient: 'linear-gradient(135deg, #A5F3FC, #E879F9, #FDE68A, #93C5FD)',
    overrides: {
      mode: 'holographic',
      rainbowCycle: true,
      palette: ['#67E8F9', '#E879F9', '#FDE047', '#818CF8'],
      primaryColor: '#67E8F9',
      secondaryColor: '#E879F9',
      backgroundColor: '#090812',
      glowIntensity: 0.72,
      blur: 0.1,
      contrast: 1.18,
      brightness: 1.12,
      swirl: 34,
      gravity: 0,
      viscosity: 0.18,
      density: 0.9,
      diffusion: 0.16,
    },
  },
  galaxy: {
    accent: '#6366F1',
    gradient: 'linear-gradient(135deg, #1E1B4B, #7C3AED, #06B6D4, #EC4899)',
    overrides: {
      mode: 'galaxy',
      rainbowCycle: false,
      palette: ['#6366F1', '#A855F7', '#06B6D4', '#EC4899'],
      primaryColor: '#7C3AED',
      secondaryColor: '#06B6D4',
      backgroundColor: '#03030A',
      glowIntensity: 0.88,
      blur: 0.14,
      contrast: 1.24,
      brightness: 1.12,
      swirl: 42,
      gravity: 0,
      viscosity: 0.16,
      density: 0.94,
      diffusion: 0.24,
    },
  },
  fire: {
    accent: '#F97316',
    gradient: 'linear-gradient(135deg, #DC2626, #F97316, #FACC15)',
    overrides: {
      mode: 'fire',
      rainbowCycle: false,
      palette: ['#F97316', '#EF4444', '#FACC15', '#EA580C'],
      primaryColor: '#F97316',
      secondaryColor: '#FACC15',
      backgroundColor: '#070404',
      glowIntensity: 0.95,
      blur: 0.14,
      contrast: 1.22,
      brightness: 1.15,
      swirl: 45,
      gravity: -0.45,
      viscosity: 0.1,
      density: 0.68,
      diffusion: 0.26,
    },
  },
  minimal: {
    accent: '#A1A1AA',
    gradient: 'linear-gradient(135deg, #27272A, #71717A, #E4E4E7)',
    overrides: {
      mode: 'minimal',
      rainbowCycle: false,
      palette: ['#E4E4E7', '#A1A1AA', '#D4D4D8', '#71717A'],
      primaryColor: '#E4E4E7',
      secondaryColor: '#71717A',
      backgroundColor: '#0A0A0D',
      glowIntensity: 0.15,
      blur: 0.04,
      contrast: 1.12,
      brightness: 1.0,
      swirl: 18,
      gravity: 0,
      viscosity: 0.28,
      density: 0.9,
      diffusion: 0.14,
    },
  },
};

export const DEFAULT_FLUID_CONFIG: FluidConfig = {
  mode: 'rainbow',
  primaryColor: '#8B5CF6',
  secondaryColor: '#06B6D4',
  palette: ['#8B5CF6', '#06B6D4', '#EC4899', '#F97316', '#3B82F6'],
  rainbowCycle: true,
  randomColors: false,
  randomAutoPlay: false,

  brushSize: 0.48,
  brushStrength: 1.0,
  flowIntensity: 1.15,
  splashIntensity: 1.2,

  flowSpeed: 1.0,
  viscosity: 0.14,
  density: 0.88,
  diffusion: 0.18,
  swirl: 32,
  gravity: 0,

  glowIntensity: 0.55,
  blur: 0.08,
  contrast: 1.08,
  brightness: 1.08,
  backgroundColor: '#08090D',

  imageFit: 'cover',
  imageMode: 'elastic',
  liquifyStrength: 1.25,
  imageRecovery: 0.45,
  imageDyeMix: 0.35,
  imageChroma: 0.42,

  symmetry: 'none',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'en',
  soundEnabled: false,
  soundVolume: 0.35,
  quality: 'auto',
  reducedMotion: false,
  showIntro: true,
  targetFpsCap: false,
};

export const BUILT_IN_PRESETS: FluidPreset[] = [
  {
    id: 'builtin-aurora-silk',
    name: 'Aurora Silk',
    createdAt: 1,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG },
  },
  {
    id: 'builtin-cyber-bloom',
    name: 'Neon Bloom',
    createdAt: 2,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG, ...MODE_CONFIGS.neon.overrides },
  },
  {
    id: 'builtin-mercury',
    name: 'Liquid Mercury',
    createdAt: 3,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG, ...MODE_CONFIGS.chrome.overrides },
  },
  {
    id: 'builtin-sumi',
    name: 'Ink in Water',
    createdAt: 4,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG, ...MODE_CONFIGS.ink.overrides },
  },
  {
    id: 'builtin-nebula',
    name: 'Cosmic Nebula',
    createdAt: 5,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG, ...MODE_CONFIGS.galaxy.overrides },
  },
  {
    id: 'builtin-ember',
    name: 'Rising Ember',
    createdAt: 6,
    isBuiltIn: true,
    config: { ...DEFAULT_FLUID_CONFIG, ...MODE_CONFIGS.fire.overrides },
  },
];

export const VISUAL_MODE_LIST: VisualMode[] = [
  'rainbow',
  'neon',
  'chrome',
  'ink',
  'holographic',
  'galaxy',
  'fire',
  'minimal',
];
