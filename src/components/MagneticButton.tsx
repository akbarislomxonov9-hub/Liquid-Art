import { motion } from 'framer-motion';
import React, { useRef, useState } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  strength?: number;
}

export function MagneticButton({
  children,
  variant = 'primary',
  strength = 0.22,
  className = '',
  onClick,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setOffset({
      x: (e.clientX - cx) * strength,
      y: (e.clientY - cy) * strength,
    });
  };

  const reset = () => setOffset({ x: 0, y: 0 });

  const variantClasses =
    variant === 'primary'
      ? 'text-white bg-gradient-to-r from-[#8B5CF6] via-[#6366F1] to-[#06B6D4] shadow-[0_10px_30px_rgba(139,92,246,0.32)] hover:shadow-[0_14px_38px_rgba(6,182,212,0.38)]'
      : variant === 'secondary'
        ? 'text-[var(--text-primary)] border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:border-[#8B5CF6]/60'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]';

  return (
    <motion.button
      ref={ref}
      type={rest.type ?? 'button'}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      onClick={onClick}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.4 }}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-[box-shadow,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${variantClasses} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {variant === 'primary' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-r from-[#EC4899]/50 via-[#8B5CF6]/30 to-[#06B6D4]/50"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
