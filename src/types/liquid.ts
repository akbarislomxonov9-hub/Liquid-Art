export type RoutePage = 'home' | 'playground' | 'gallery' | 'about' | 'settings';

export type VisualMode =
  | 'rainbow'
  | 'neon'
  | 'chrome'
  | 'ink'
  | 'holographic'
  | 'galaxy'
  | 'fire'
  | 'minimal';

export type Language = 'en' | 'uz' | 'ru';

export type ThemeMode = 'dark' | 'light';

export type SimulationQuality = 'low' | 'medium' | 'high' | 'auto';

export type SymmetryMode =
  | 'none'
  | 'mirror-x'
  | 'mirror-y'
  | 'quad'
  | 'kaleido-6'
  | 'kaleido-8';

export interface FluidConfig {
  mode: VisualMode;
  primaryColor: string;
  secondaryColor: string;
  palette: string[];
  rainbowCycle: boolean;
  randomColors: boolean;
  randomAutoPlay: boolean;

  // Brush
  brushSize: number; // 0.1 - 1.5
  brushStrength: number; // 0.2 - 2.0
  flowIntensity: number; // 0.2 - 2.5
  splashIntensity: number; // 0.3 - 2.5

  // Fluid physics
  flowSpeed: number; // 0.2 - 2.0
  viscosity: number; // 0.0 - 1.0 (velocity damping / drag)
  density: number; // 0.1 - 1.0 (dye persistence)
  diffusion: number; // 0.0 - 1.0 (dye softening/spreading)
  swirl: number; // 0 - 60 (vorticity confinement)
  gravity: number; // -1.0 to 1.0 (upward buoyancy to downward pull)

  // Visuals
  glowIntensity: number; // 0.0 - 1.5
  blur: number; // 0.0 - 1.0
  contrast: number; // 0.6 - 1.8
  brightness: number; // 0.5 - 1.8
  backgroundColor: string;

  // Uploaded image liquify
  imageFit: 'cover' | 'contain';
  imageMode: 'elastic' | 'smear';
  liquifyStrength: number; // 0.2 - 2.5
  imageRecovery: number; // 0.0 - 1.0 (0 = stays distorted, 1 = fast elastic spring-back)
  imageDyeMix: number; // 0.0 - 1.0 (blend painted fluid colors over image)
  imageChroma: number; // 0.0 - 1.0 (chromatic liquid edge sheen)

  // Symmetry / Kaleidoscope
  symmetry: SymmetryMode;
}

export interface FluidPreset {
  id: string;
  name: string;
  createdAt: number;
  config: FluidConfig;
  isBuiltIn?: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  language: Language;
  soundEnabled: boolean;
  soundVolume: number; // 0 - 1
  quality: SimulationQuality;
  reducedMotion: boolean;
  showIntro: boolean;
  targetFpsCap: boolean;
}

export type ArtworkStyle = VisualMode | '3d';

export interface ArtworkItem {
  id: string;
  title: string;
  style: ArtworkStyle;
  description: string;
  imageDataUrl: string;
  createdAt: number;
  likes: number;
  isUserCreated: boolean;
  aspectRatio: 'tall' | 'wide' | 'square';
  palette: string[];
  configSnapshot?: Partial<FluidConfig>;
}

export type ThreeObjectType = 'sphere' | 'blob' | 'cube' | 'ring' | 'abstract';

export type ThreeMaterialType = 'chrome' | 'iridescent' | 'obsidian' | 'ceramic' | 'emissive';

export interface ThreeStudioState {
  objectType: ThreeObjectType;
  materialType: ThreeMaterialType;
  primaryColor: string;
  accentColor: string;
  speed: number;
}
