import { Translations } from '../i18n/translations';

interface AboutPageProps {
  t: Translations;
  onStartCreating: () => void;
}

export function AboutPage({ t, onStartCreating }: AboutPageProps) {
  const shortcuts = [
    { key: 'Space', desc: t.about.shortcutSpace },
    { key: 'C', desc: t.about.shortcutClear },
    { key: 'R', desc: t.about.shortcutRandom },
    { key: 'F', desc: t.about.shortcutFullscreen },
    { key: 'Ctrl + Z', desc: t.about.shortcutUndo },
    { key: 'H', desc: t.about.shortcutPanel },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pt-28 pb-24 text-[var(--text-primary)]">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-16">
        <header className="space-y-4">
          <p className="text-xs font-medium tracking-[0.24em] text-[#8B5CF6]">{t.tagline}</p>
          <h1 className="headline-balance font-display text-4xl sm:text-5xl font-bold tracking-tight">
            {t.about.title}
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            {t.about.lead}
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--border-hairline)] pt-12">
          <div className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold">{t.about.sectionPhysicsTitle}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t.about.sectionPhysicsBody}
            </p>
          </div>
          <div className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold">{t.about.sectionCraftTitle}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t.about.sectionCraftBody}
            </p>
          </div>
          <div className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold">{t.about.sectionLocalTitle}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t.about.sectionLocalBody}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold">{t.about.shortcutsTitle}</h2>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {shortcuts.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3 last:border-b-0 sm:last:border-b"
              >
                <span className="text-sm text-[var(--text-secondary)]">{s.desc}</span>
                <kbd className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] whitespace-nowrap shrink-0">
                  {s.key}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        <div>
          <button
            type="button"
            onClick={onStartCreating}
            className="rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-7 py-3 text-sm font-semibold text-white cursor-pointer hover:opacity-92 transition-opacity"
          >
            {t.hero.startCreating}
          </button>
        </div>
      </div>
    </div>
  );
}
