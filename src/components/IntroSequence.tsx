import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Translations } from '../i18n/translations';

interface IntroSequenceProps {
  onComplete: () => void;
  t: Translations;
  reducedMotion?: boolean;
}

export function IntroSequence({ onComplete, t, reducedMotion = false }: IntroSequenceProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = reducedMotion ? 700 : 2800;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / duration);
      setProgress(ratio);
      if (ratio < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(onComplete, 220);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete, reducedMotion]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#08090D] text-white"
    >
      {/* Expanding organic liquid aura */}
      <div className="relative flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.25, opacity: 0 }}
          animate={{ scale: 1.05, opacity: 0.85 }}
          transition={{ duration: reducedMotion ? 0.3 : 1.5, ease: [0.16, 1, 0.3, 1] }}
          className="absolute h-64 w-64 sm:h-80 sm:w-80 animate-blob"
          style={{
            background:
              'radial-gradient(circle at 30% 30%, #8B5CF6 0%, #06B6D4 42%, #EC4899 78%, #F97316 100%)',
            filter: 'blur(42px)',
          }}
        />
        <motion.div
          initial={{ scale: 0.15, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.92 }}
          transition={{ duration: reducedMotion ? 0.3 : 1.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-44 w-44 sm:h-56 sm:w-56 animate-blob"
          style={{
            background:
              'conic-gradient(from 120deg, #8B5CF6, #06B6D4, #EC4899, #F97316, #3B82F6, #8B5CF6)',
            boxShadow:
              '0 0 60px rgba(139, 92, 246, 0.45), inset 0 0 36px rgba(255, 255, 255, 0.28)',
          }}
        >
          <div
            className="absolute inset-3 animate-blob"
            style={{
              background:
                'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45) 0%, rgba(8,9,13,0.45) 55%, rgba(8,9,13,0.9) 100%)',
            }}
          />
        </motion.div>

        {/* Wordmark overlay */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reducedMotion ? 0.05 : 0.65, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none"
        >
          <h1
            className="font-display text-4xl sm:text-6xl font-extrabold tracking-[0.14em] text-white whitespace-nowrap"
            style={{
              textShadow: '0 0 32px rgba(139,92,246,0.55), 0 0 64px rgba(6,182,212,0.35)',
            }}
          >
            {t.brand}
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            transition={{ delay: reducedMotion ? 0.1 : 1.05, duration: 0.6 }}
            className="mt-3 text-xs sm:text-sm tracking-[0.26em] text-white/80 whitespace-nowrap"
          >
            {t.tagline}
          </motion.p>
        </motion.div>
      </div>

      {/* Loading progress indicator */}
      <div className="mt-20 flex w-48 sm:w-56 flex-col items-center gap-3">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/12">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#06B6D4] to-[#EC4899] transition-[width] duration-75"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <span className="text-xs text-white/55 tracking-wide">{t.intro.loading}</span>
      </div>

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 right-6 sm:bottom-10 sm:right-10 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-medium text-white/85 hover:bg-white/12 hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
      >
        {t.intro.skip}
      </button>
    </motion.div>
  );
}
