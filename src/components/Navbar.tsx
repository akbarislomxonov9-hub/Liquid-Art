import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Translations } from '../i18n/translations';
import { RoutePage } from '../types/liquid';

interface NavbarProps {
  currentPage: RoutePage;
  onNavigate: (page: RoutePage) => void;
  t: Translations;
  compact?: boolean;
}

export function Navbar({ currentPage, onNavigate, t, compact = false }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: RoutePage; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'playground', label: t.nav.playground },
    { id: 'gallery', label: t.nav.gallery },
    { id: 'about', label: t.nav.about },
    { id: 'settings', label: t.nav.settings },
  ];

  const handleNav = (page: RoutePage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-200 ${
        compact
          ? 'bg-[#08090D]/72 border-b border-white/10 text-white'
          : 'bg-[var(--bg-panel)] border-b border-[var(--border-hairline)] text-[var(--text-primary)]'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-bold tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean Typography Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded ${
                  active
                    ? compact
                      ? 'text-white'
                      : 'text-[var(--text-primary)]'
                    : compact
                      ? 'text-white/65 hover:text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#EC4899]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('playground')}
            className="hidden sm:inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] hover:opacity-92 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {t.hero.startCreating}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
              compact
                ? 'border-white/15 text-white hover:bg-white/10'
                : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div
          className={`md:hidden border-t px-5 py-4 space-y-1 ${
            compact
              ? 'bg-[#08090D]/95 border-white/10 text-white'
              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)]'
          }`}
        >
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full min-h-[44px] items-center rounded-lg px-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? compact
                      ? 'bg-white/10 text-white'
                      : 'bg-[#8B5CF6]/12 text-[#8B5CF6]'
                    : compact
                      ? 'text-white/75 hover:bg-white/5 hover:text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleNav('playground')}
              className="flex w-full min-h-[44px] items-center justify-center rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-sm font-semibold text-white cursor-pointer"
            >
              {t.hero.startCreating}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
