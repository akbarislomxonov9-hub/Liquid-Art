import { BUILT_IN_PRESETS, DEFAULT_SETTINGS } from '../config/presets';
import { AppSettings, ArtworkItem, FluidPreset } from '../types/liquid';

const KEYS = {
  settings: 'liquid_art_settings_v1',
  presets: 'liquid_art_presets_v1',
  favorites: 'liquid_art_favorites_v1',
  artworks: 'liquid_art_user_artworks_v1',
  introSeen: 'liquid_art_intro_seen_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  const stored = safeRead<Partial<AppSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: AppSettings) {
  safeWrite(KEYS.settings, settings);
}

export function loadPresets(): FluidPreset[] {
  const custom = safeRead<FluidPreset[]>(KEYS.presets, []);
  return [...BUILT_IN_PRESETS, ...custom];
}

export function saveCustomPreset(preset: FluidPreset): FluidPreset[] {
  const custom = safeRead<FluidPreset[]>(KEYS.presets, []);
  const next = [preset, ...custom.filter((p) => p.id !== preset.id)].slice(0, 24);
  safeWrite(KEYS.presets, next);
  return [...BUILT_IN_PRESETS, ...next];
}

export function deleteCustomPreset(id: string): FluidPreset[] {
  const custom = safeRead<FluidPreset[]>(KEYS.presets, []).filter((p) => p.id !== id);
  safeWrite(KEYS.presets, custom);
  return [...BUILT_IN_PRESETS, ...custom];
}

export function loadFavorites(): string[] {
  return safeRead<string[]>(KEYS.favorites, []);
}

export function saveFavorites(ids: string[]) {
  safeWrite(KEYS.favorites, ids);
}

export function loadUserArtworks(): ArtworkItem[] {
  return safeRead<ArtworkItem[]>(KEYS.artworks, []);
}

export function saveUserArtwork(item: ArtworkItem): ArtworkItem[] {
  const current = loadUserArtworks();
  const next = [item, ...current].slice(0, 18);
  safeWrite(KEYS.artworks, next);
  return next;
}

export function deleteUserArtwork(id: string): ArtworkItem[] {
  const next = loadUserArtworks().filter((a) => a.id !== id);
  safeWrite(KEYS.artworks, next);
  return next;
}

export function clearAllAppData() {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}
