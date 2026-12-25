import { motion } from 'framer-motion';
import { ArrowRight, Download, Layers, Sliders, Volume2 } from 'lucide-react';
import { useMemo } from 'react';
import { FluidCanvas } from '../components/FluidCanvas';
import { MagneticButton } from '../components/MagneticButton';
import { ThreeStudio } from '../components/ThreeStudio';
import { DEFAULT_FLUID_CONFIG, MODE_CONFIGS, VISUAL_MODE_LIST } from '../config/presets';
import { Translations } from '../i18n/translations';
import { AppSettings, RoutePage, VisualMode } from '../types/liquid';

interface HomePageProps {
  t: Translations;
  settings: AppSettings;
  onNavigate: (page: RoutePage) => void;
  onOpenMode: (mode: VisualMode) => void;
  onSave3dArtwork: (dataUrl: string, title: string, palette: string[]) => void;
}

const HERO_FLUID_CONFIG = {
  ...DEFAULT_FLUID_CONFIG,
  mode: 'rainbow' as VisualMode,
  rainbowCycle: true,
  randomAutoPlay: true,
  glowIntensity: 0.72,
  swirl: 36,
  density: 0.9,
  backgroundColor: '#08090D',
};

export function HomePage({
  t,
  settings,
  onNavigate,
  onOpenMode,
  onSave3dArtwork,
}: HomePageProps) {
  // Subtle ambient drifting gradient particles
  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 19) % 88)}%`,
        top: `${10 + ((i * 23) % 78)}%`,
        size: 3 + (i % 4) * 2.5,
        duration: 5 + (i % 5) * 1.4,
        delay: (i % 4) * 0.6,
        color: ['#8B5CF6', '#06B6D4', '#EC4899', '#F97316', '#3B82F6'][i % 5],
      })),
    []
  );

  const features = [
    {
      icon: <Layers size={19} />,
      title: t.home.featureFluidTitle,
      desc: t.home.featureFluidDesc,
      color: '#8B5CF6',
    },
    {
      icon: <Download size={19} />,
      title: t.home.featureExportTitle,
      desc: t.home.featureExportDesc,
      color: '#06B6D4',
    },
    {
      icon: <Sliders size={19} />,
      title: t.home.featureModesTitle,
      desc: t.home.featureModesDesc,
      color: '#EC4899',
    },
    {
      icon: <Volume2 size={19} />,
      title: t.home.featureAudioTitle,
      desc: t.home.featureAudioDesc,
      color: '#F97316',
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* 1. Cinematic Interactive Fluid Hero */}
      <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#08090D] pt-16 text-white">
        <div className="absolute inset-0">
          <FluidCanvas
            config={HERO_FLUID_CONFIG}
            quality={settings.quality}
            interactive
            ambientSwirl
          />
        </div>

        {/* Floating gradient particles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {particles.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full opacity-55 animate-float"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                boxShadow: `0 0 14px ${p.color}`,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
              }}
            />
          ))}
        </div>

        {/* Measured contrast scrim for crisp typography over fluid motion */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,9,13,0.52)_0%,rgba(8,9,13,0.28)_52%,rgba(8,9,13,0.72)_100%)]"
        />

        {/* Hero Copy Overlay */}
        <div className="pointer-events-none relative z-10 mx-auto flex max-w-4xl flex-col items-center px-6 text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="text-xs sm:text-sm font-medium tracking-[0.28em] text-white/75"
          >
            {t.tagline}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="headline-balance mt-5 font-display text-5xl sm:text-7xl lg:text-[5.5rem] font-extrabold leading-[0.98] tracking-[0.04em] text-white"
            style={{
              textShadow: '0 8px 42px rgba(8,9,13,0.65)',
            }}
          >
            {t.hero.title}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 max-w-xl text-base sm:text-xl text-white/82 leading-relaxed"
          >
            {t.hero.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <MagneticButton variant="primary" onClick={() => onNavigate('playground')}>
              {t.hero.startCreating}
              <ArrowRight size={16} />
            </MagneticButton>
            <MagneticButton
              variant="secondary"
              onClick={() => onNavigate('gallery')}
              className="!text-white !border-white/25 !bg-[#08090D]/55 hover:!bg-[#08090D]/80"
            >
              {t.hero.exploreGallery}
            </MagneticButton>
          </motion.div>

          <p className="mt-10 text-xs text-white/55 tracking-wide">{t.hero.hint}</p>
        </div>
      </section>

      {/* Subtle Editorial Marquee Divider */}
      <div className="overflow-hidden border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3.5">
        <div className="flex w-max animate-marquee items-center gap-10 text-xs font-medium tracking-[0.2em] text-[var(--text-muted)]">
          {Array.from({ length: 2 }).map((_, loopIdx) => (
            <div key={loopIdx} className="flex items-center gap-10">
              <span>{t.modes.rainbow.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.neon.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.chrome.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.ink.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.holographic.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.galaxy.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.fire.name}</span>
              <span aria-hidden="true">·</span>
              <span>{t.modes.minimal.name}</span>
              <span aria-hidden="true">·</span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Eight Visual Modes Showcase */}
      <section className="mx-auto max-w-[1320px] px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl">
          <h2 className="headline-balance font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {t.home.modesTitle}
          </h2>
          <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
            {t.home.modesDesc}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VISUAL_MODE_LIST.map((mode, idx) => {
            const meta = MODE_CONFIGS[mode];
            return (
              <motion.button
                key={mode}
                type="button"
                onClick={() => onOpenMode(mode)}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.04, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:border-[#8B5CF6]/55"
              >
                <div
                  className="relative h-32 w-full overflow-hidden"
                  style={{ background: meta.gradient }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-35 transition-transform duration-500 group-hover:scale-110"
                    style={{
                      background:
                        'radial-gradient(circle at 28% 35%, rgba(255,255,255,0.65) 0%, transparent 48%), radial-gradient(circle at 75% 70%, rgba(8,9,13,0.45) 0%, transparent 55%)',
                    }}
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                      {t.modes[mode].name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {t.modes[mode].desc}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5CF6] group-hover:gap-2.5 transition-all">
                    {t.home.openMode}
                    <ArrowRight size={13} />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. Interactive Three.js 3D Objects Section */}
      <section id="studio-3d" className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 py-20 sm:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="headline-balance font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {t.home.studio3dTitle}
            </h2>
            <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
              {t.home.studio3dDesc}
            </p>
          </div>

          <ThreeStudio
            t={t}
            onSaveArtwork={onSave3dArtwork}
            reducedMotion={settings.reducedMotion}
          />
        </div>
      </section>

      {/* 4. Studio Capabilities */}
      <section className="mx-auto max-w-[1320px] px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl">
          <h2 className="headline-balance font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {t.home.featuresTitle}
          </h2>
          <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
            {t.home.featuresDesc}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
            >
              <div
                className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${feat.color}1F`, color: feat.color }}
              >
                {feat.icon}
              </div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Closing Call to Action */}
      <section className="mx-auto max-w-[1320px] px-5 sm:px-8 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[#090B12] px-6 py-16 sm:px-14 sm:py-20 text-center text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[540px] -translate-x-1/2 rounded-full opacity-35"
            style={{
              background:
                'radial-gradient(circle, #8B5CF6 0%, #06B6D4 45%, #EC4899 80%, transparent 100%)',
              filter: 'blur(68px)',
            }}
          />
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="headline-balance font-display text-3xl sm:text-5xl font-bold tracking-tight">
              {t.home.ctaTitle}
            </h2>
            <p className="mt-4 text-base text-white/75 leading-relaxed">{t.home.ctaDesc}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <MagneticButton variant="primary" onClick={() => onNavigate('playground')}>
                {t.hero.startCreating}
                <ArrowRight size={16} />
              </MagneticButton>
              <MagneticButton
                variant="secondary"
                onClick={() => onNavigate('gallery')}
                className="!text-white !border-white/25 !bg-white/5 hover:!bg-white/12"
              >
                {t.hero.exploreGallery}
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
