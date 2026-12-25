import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Heart,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { VISUAL_MODE_LIST } from '../config/presets';
import { Translations } from '../i18n/translations';
import { ArtworkItem, ArtworkStyle, VisualMode } from '../types/liquid';

type GalleryFilter = 'all' | 'saved' | 'favorites' | ArtworkStyle;
type SortBy = 'newest' | 'popular';

interface GalleryPageProps {
  t: Translations;
  studioArtworks: ArtworkItem[];
  userArtworks: ArtworkItem[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onDeleteArtwork: (id: string) => void;
  onOpenMode: (mode: VisualMode) => void;
  onStartCreating: () => void;
}

export function GalleryPage({
  t,
  studioArtworks,
  userArtworks,
  favorites,
  onToggleFavorite,
  onDeleteArtwork,
  onOpenMode,
  onStartCreating,
}: GalleryPageProps) {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allArtworks = useMemo(
    () => [...userArtworks, ...studioArtworks],
    [userArtworks, studioArtworks]
  );

  const filtered = useMemo(() => {
    let list = allArtworks;
    if (filter === 'saved') list = userArtworks;
    else if (filter === 'favorites') list = allArtworks.filter((a) => favorites.includes(a.id));
    else if (filter !== 'all') list = allArtworks.filter((a) => a.style === filter);

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') {
        const scoreA = a.likes + (favorites.includes(a.id) ? 1 : 0);
        const scoreB = b.likes + (favorites.includes(b.id) ? 1 : 0);
        return scoreB - scoreA;
      }
      return b.createdAt - a.createdAt;
    });
  }, [allArtworks, userArtworks, favorites, filter, sortBy]);

  const selectedIndex = useMemo(
    () => (selectedId ? filtered.findIndex((item) => item.id === selectedId) : -1),
    [filtered, selectedId]
  );
  const selectedItem = selectedIndex >= 0 ? filtered[selectedIndex] : null;

  useEffect(() => {
    if (!selectedItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
      if (e.key === 'ArrowRight' && filtered.length > 1) {
        setSelectedId(filtered[(selectedIndex + 1) % filtered.length].id);
      }
      if (e.key === 'ArrowLeft' && filtered.length > 1) {
        setSelectedId(filtered[(selectedIndex - 1 + filtered.length) % filtered.length].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedItem, selectedIndex, filtered]);

  const handleDownload = (item: ArtworkItem) => {
    const a = document.createElement('a');
    a.href = item.imageDataUrl;
    a.download = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filterChips: Array<{ id: GalleryFilter; label: string }> = [
    { id: 'all', label: t.gallery.filters.all },
    { id: 'saved', label: `${t.gallery.filters.saved} (${userArtworks.length})` },
    { id: 'favorites', label: `${t.gallery.filters.favorites} (${favorites.length})` },
    { id: '3d', label: t.gallery.filters['3d'] },
    ...VISUAL_MODE_LIST.map((m) => ({ id: m as GalleryFilter, label: t.modes[m].name })),
  ];

  const getStyleLabel = (style: ArtworkStyle) =>
    style === '3d' ? t.gallery.filters['3d'] : t.modes[style].name;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pt-24 pb-24 text-[var(--text-primary)]">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Heading & Sort Row */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="headline-balance font-display text-4xl sm:text-5xl font-bold tracking-tight">
              {t.gallery.title}
            </h1>
            <p className="mt-3 text-base text-[var(--text-secondary)] leading-relaxed">
              {t.gallery.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 self-start">
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                sortBy === 'newest'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.gallery.sortNewest}
            </button>
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                sortBy === 'popular'
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.gallery.sortPopular}
            </button>
          </div>
        </div>

        {/* Interactive Filter Bar */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Masonry Gallery Grid */}
        {filtered.length === 0 ? (
          <div className="mt-16 flex flex-col items-center justify-center rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-20 text-center">
            <p className="max-w-md text-sm text-[var(--text-secondary)] leading-relaxed">
              {filter === 'saved' ? t.gallery.emptySaved : t.gallery.emptyFavorites}
            </p>
            <button
              type="button"
              onClick={onStartCreating}
              className="mt-6 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer hover:opacity-92 transition-opacity"
            >
              {t.gallery.createNow}
            </button>
          </div>
        ) : (
          <div className="mt-10 columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {filtered.map((item) => {
              const isFav = favorites.includes(item.id);
              const aspectClass =
                item.aspectRatio === 'tall'
                  ? 'aspect-[3/4]'
                  : item.aspectRatio === 'wide'
                    ? 'aspect-[16/10]'
                    : 'aspect-square';

              return (
                <article
                  key={item.id}
                  className="group break-inside-avoid overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors hover:border-[#8B5CF6]/50"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`relative block w-full overflow-hidden ${aspectClass} cursor-pointer`}
                  >
                    <img
                      src={item.imageDataUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                  </button>

                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
                        {getStyleLabel(item.style)}
                        <span aria-hidden="true"> · </span>
                        {item.isUserCreated ? t.gallery.userCreated : t.gallery.studioStudy}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs tabular-nums cursor-pointer transition-colors ${
                          isFav
                            ? 'text-pink-500 bg-pink-500/10'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <Heart size={14} fill={isFav ? 'currentColor' : 'none'} />
                        <span>{item.likes + (isFav ? 1 : 0)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        title={t.gallery.download}
                        aria-label={t.gallery.download}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                      >
                        <Download size={14} />
                      </button>

                      {item.isUserCreated && (
                        <button
                          type="button"
                          onClick={() => onDeleteArtwork(item.id)}
                          title={t.gallery.delete}
                          aria-label={t.gallery.delete}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Lightbox Viewer */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070B]/95 p-4 sm:p-8 text-white"
            onClick={() => setSelectedId(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0C0E15]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative flex max-h-[68vh] items-center justify-center bg-[#08090D]">
                <img
                  src={selectedItem.imageDataUrl}
                  alt={selectedItem.title}
                  className="max-h-[68vh] w-auto object-contain"
                />

                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedId(
                          filtered[(selectedIndex - 1 + filtered.length) % filtered.length].id
                        )
                      }
                      aria-label="Previous artwork"
                      className="absolute left-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    >
                      <ArrowLeft size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedId(filtered[(selectedIndex + 1) % filtered.length].id)
                      }
                      aria-label="Next artwork"
                      className="absolute right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    >
                      <ArrowRight size={18} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label={t.gallery.close}
                  className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-4 border-t border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {selectedItem.title}
                  </h2>
                  <p className="mt-1 text-xs text-white/60">
                    {getStyleLabel(selectedItem.style)}
                    <span aria-hidden="true"> · </span>
                    {selectedItem.isUserCreated ? t.gallery.userCreated : t.gallery.studioStudy}
                  </p>
                  {selectedItem.description && (
                    <p className="mt-2 text-sm text-white/75">{selectedItem.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(selectedItem.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      favorites.includes(selectedItem.id)
                        ? 'border-pink-500/50 bg-pink-500/15 text-pink-300'
                        : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/12'
                    }`}
                  >
                    <Heart
                      size={14}
                      fill={favorites.includes(selectedItem.id) ? 'currentColor' : 'none'}
                    />
                    <span className="tabular-nums">
                      {selectedItem.likes + (favorites.includes(selectedItem.id) ? 1 : 0)}
                    </span>
                  </button>

                  {selectedItem.style !== '3d' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(null);
                        onOpenMode(selectedItem.style as VisualMode);
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/12 cursor-pointer transition-colors"
                    >
                      {t.gallery.openInPlayground}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownload(selectedItem)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:opacity-92 transition-opacity"
                  >
                    <Download size={14} />
                    {t.gallery.download}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
