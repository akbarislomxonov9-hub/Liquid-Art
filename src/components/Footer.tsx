import { Translations } from '../i18n/translations';
import { RoutePage } from '../types/liquid';

interface FooterProps {
  t: Translations;
  onNavigate: (page: RoutePage) => void;
}

export function Footer({ t, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <span className="font-display text-base font-bold tracking-[0.06em] text-[var(--text-primary)]">
            {t.brand}
          </span>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t.footer.tagline}
            <span aria-hidden="true"> · </span>
            {t.footer.localNote}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-6 text-xs font-medium" aria-label="Footer">
          {(['home', 'playground', 'gallery', 'about', 'settings'] as RoutePage[]).map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className="hover:text-[var(--text-primary)] cursor-pointer transition-colors whitespace-nowrap"
            >
              {t.nav[page]}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
