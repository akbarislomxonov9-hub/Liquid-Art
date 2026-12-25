import { Moon, Play, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SETTINGS } from '../config/presets';
import { Translations } from '../i18n/translations';
import { AppSettings, Language, SimulationQuality } from '../types/liquid';

interface SettingsPageProps {
  settings: AppSettings;
  t: Translations;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetAll: () => void;
  onReplayIntro: () => void;
}

export function SettingsPage({
  settings,
  t,
  onUpdate,
  onResetAll,
  onReplayIntro,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const languages: Array<{ code: Language; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'uz', label: 'Oʻzbekcha' },
    { code: 'ru', label: 'Русский' },
  ];

  const qualities: Array<{ id: SimulationQuality; label: string }> = [
    { id: 'auto', label: t.settings.qualityAuto },
    { id: 'high', label: t.settings.qualityHigh },
    { id: 'medium', label: t.settings.qualityMedium },
    { id: 'low', label: t.settings.qualityLow },
  ];

  const handleConfirmReset = () => {
    onResetAll();
    setConfirmReset(false);
    setNotice(t.settings.resetDone);
    window.setTimeout(() => setNotice(null), 2600);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pt-28 pb-24 text-[var(--text-primary)]">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-8">
        <header>
          <h1 className="headline-balance font-display text-4xl sm:text-5xl font-bold tracking-tight">
            {t.settings.title}
          </h1>
          <p className="mt-3 text-base text-[var(--text-secondary)]">{t.settings.subtitle}</p>
        </header>

        {notice && (
          <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 px-4 py-3 text-sm font-medium text-[var(--text-primary)]">
            {notice}
          </div>
        )}

        {/* Appearance & Language */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold">{t.settings.appearance}</h2>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-[var(--text-secondary)]">{t.settings.theme}</span>
            <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => onUpdate({ theme: 'dark' })}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon size={14} />
                {t.settings.dark}
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ theme: 'light' })}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun size={14} />
                {t.settings.light}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border-hairline)] pt-5">
            <span className="text-sm text-[var(--text-secondary)]">{t.settings.language}</span>
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdate({ language: lang.code })}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    settings.language === lang.code
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Sound */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold">{t.settings.sound}</h2>

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t.settings.enableSound}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{t.settings.soundNote}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border cursor-pointer transition-colors ${
                settings.soundEnabled
                  ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {settings.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          </div>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">{t.settings.volume}</span>
              <span className="font-mono tabular-nums text-[var(--text-primary)]">
                {Math.round(settings.soundVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.soundVolume}
              onChange={(e) => onUpdate({ soundVolume: Number(e.target.value) })}
              className="liquid-slider"
            />
          </div>
        </section>

        {/* Performance & Motion */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold">{t.settings.performance}</h2>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-[var(--text-secondary)]">{t.settings.quality}</span>
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              {qualities.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onUpdate({ quality: q.id })}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    settings.quality === q.id
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
            <span className="text-sm text-[var(--text-secondary)]">{t.settings.reducedMotion}</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              onClick={() => onUpdate({ reducedMotion: !settings.reducedMotion })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full cursor-pointer transition-colors ${
                settings.reducedMotion
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transform transition-transform ${
                  settings.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
            <span className="text-sm text-[var(--text-secondary)]">{t.settings.showIntroOnLoad}</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showIntro}
              onClick={() => onUpdate({ showIntro: !settings.showIntro })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full cursor-pointer transition-colors ${
                settings.showIntro
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4]'
                  : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transform transition-transform ${
                  settings.showIntro ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Actions */}
        <section className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={onReplayIntro}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
          >
            <Play size={15} />
            {t.settings.replayIntro}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-500 hover:bg-rose-500/18 cursor-pointer transition-colors"
            >
              <RotateCcw size={15} />
              {t.settings.resetAll}
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                {t.settings.resetConfirm}
              </span>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-rose-600"
              >
                {t.settings.resetAll}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-secondary)] cursor-pointer hover:bg-[var(--bg-subtle)]"
              >
                {t.gallery.close}
              </button>
            </div>
          )}
        </section>

        <p className="text-xs text-[var(--text-muted)]">
          Default configuration: {DEFAULT_SETTINGS.language.toUpperCase()} · {DEFAULT_SETTINGS.theme} · {DEFAULT_SETTINGS.quality}
        </p>
      </div>
    </div>
  );
}
