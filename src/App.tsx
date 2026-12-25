import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { IntroSequence } from './components/IntroSequence';
import { Navbar } from './components/Navbar';
import { DEFAULT_FLUID_CONFIG, DEFAULT_SETTINGS, MODE_CONFIGS } from './config/presets';
import { TRANSLATIONS } from './i18n/translations';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  AppSettings,
  ArtworkItem,
  FluidConfig,
  FluidPreset,
  RoutePage,
  VisualMode,
} from './types/liquid';
import { audioEngine } from './utils/audioEngine';
import { getStudioArtworks } from './utils/proceduralArtworks';
import { decodeRecipeFromHash } from './utils/recipeShare';
import {
  deleteCustomPreset,
  deleteUserArtwork,
  loadFavorites,
  loadPresets,
  loadSettings,
  loadUserArtworks,
  saveCustomPreset,
  saveFavorites,
  saveSettings,
  saveUserArtwork,
} from './utils/storage';

export default function App() {
  const sharedRecipe = useMemo(() => decodeRecipeFromHash(), []);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [showIntro, setShowIntro] = useState<boolean>(() =>
    sharedRecipe ? false : loadSettings().showIntro
  );
  const [currentPage, setCurrentPage] = useState<RoutePage>(() =>
    sharedRecipe ? 'playground' : 'home'
  );
  const [fluidConfig, setFluidConfig] = useState<FluidConfig>(() =>
    sharedRecipe ? { ...DEFAULT_FLUID_CONFIG, ...sharedRecipe } : { ...DEFAULT_FLUID_CONFIG }
  );
  const [presets, setPresets] = useState<FluidPreset[]>(() => loadPresets());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [userArtworks, setUserArtworks] = useState<ArtworkItem[]>(() => loadUserArtworks());

  const t = TRANSLATIONS[settings.language];
  const studioArtworks = useMemo(() => getStudioArtworks(), []);

  // Sync theme & reduced motion classes onto DOM root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    if (settings.reducedMotion) document.body.classList.add('reduced-motion');
    else document.body.classList.remove('reduced-motion');

    saveSettings(settings);
  }, [settings]);

  // Sync procedural audio engine (disabled by default)
  useEffect(() => {
    audioEngine.setVolume(settings.soundVolume);
    audioEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled, settings.soundVolume]);

  useEffect(() => {
    return () => audioEngine.dispose();
  }, []);

  const handleNavigate = useCallback((page: RoutePage) => {
    audioEngine.playUiTick();
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenMode = useCallback((mode: VisualMode) => {
    audioEngine.playUiTick();
    setFluidConfig((prev) => ({ ...prev, ...MODE_CONFIGS[mode].overrides }));
    setCurrentPage('playground');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleSavePreset = useCallback((name: string, cfg: FluidConfig) => {
    const preset: FluidPreset = {
      id: `custom-${Date.now()}`,
      name,
      createdAt: Date.now(),
      config: { ...cfg },
    };
    setPresets(saveCustomPreset(preset));
  }, []);

  const handleDeletePreset = useCallback((id: string) => {
    setPresets(deleteCustomPreset(id));
  }, []);

  const handleSaveFluidArtwork = useCallback(
    (
      dataUrl: string,
      title: string,
      mode: VisualMode,
      palette: string[],
      cfg: FluidConfig
    ) => {
      const item: ArtworkItem = {
        id: `user-${Date.now()}`,
        title,
        style: mode,
        description: `Created live in ${mode} mode with swirl ${cfg.swirl} and glow ${cfg.glowIntensity.toFixed(2)}.`,
        imageDataUrl: dataUrl,
        createdAt: Date.now(),
        likes: 0,
        isUserCreated: true,
        aspectRatio: 'wide',
        palette,
        configSnapshot: cfg,
      };
      setUserArtworks(saveUserArtwork(item));
    },
    []
  );

  const handleSave3dArtwork = useCallback(
    (dataUrl: string, title: string, palette: string[]) => {
      const item: ArtworkItem = {
        id: `user-3d-${Date.now()}`,
        title,
        style: '3d',
        description: 'Captured live from the interactive Three.js 3D sculpture studio.',
        imageDataUrl: dataUrl,
        createdAt: Date.now(),
        likes: 0,
        isUserCreated: true,
        aspectRatio: 'wide',
        palette,
      };
      setUserArtworks(saveUserArtwork(item));
    },
    []
  );

  const handleDeleteArtwork = useCallback((id: string) => {
    setUserArtworks(deleteUserArtwork(id));
    setFavorites((prev) => {
      const next = prev.filter((x) => x !== id);
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
    setFluidConfig({ ...DEFAULT_FLUID_CONFIG });
  }, []);

  const isPlayground = currentPage === 'playground';
  const isHome = currentPage === 'home';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <AnimatePresence>
        {showIntro && (
          <IntroSequence
            t={t}
            reducedMotion={settings.reducedMotion}
            onComplete={() => setShowIntro(false)}
          />
        )}
      </AnimatePresence>

      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        t={t}
        compact={isPlayground || isHome}
      />

      <main>
        {currentPage === 'home' && (
          <HomePage
            t={t}
            settings={settings}
            onNavigate={handleNavigate}
            onOpenMode={handleOpenMode}
            onSave3dArtwork={handleSave3dArtwork}
          />
        )}

        {currentPage === 'playground' && (
          <PlaygroundPage
            config={fluidConfig}
            settings={settings}
            presets={presets}
            t={t}
            onConfigChange={setFluidConfig}
            onToggleSound={() =>
              handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
            }
            onSavePreset={handleSavePreset}
            onDeletePreset={handleDeletePreset}
            onSaveArtwork={handleSaveFluidArtwork}
          />
        )}

        {currentPage === 'gallery' && (
          <GalleryPage
            t={t}
            studioArtworks={studioArtworks}
            userArtworks={userArtworks}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onDeleteArtwork={handleDeleteArtwork}
            onOpenMode={handleOpenMode}
            onStartCreating={() => handleNavigate('playground')}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage t={t} onStartCreating={() => handleNavigate('playground')} />
        )}

        {currentPage === 'settings' && (
          <SettingsPage
            settings={settings}
            t={t}
            onUpdate={handleUpdateSettings}
            onResetAll={handleResetSettings}
            onReplayIntro={() => setShowIntro(true)}
          />
        )}
      </main>

      {!isPlayground && <Footer t={t} onNavigate={handleNavigate} />}
    </div>
  );
}
