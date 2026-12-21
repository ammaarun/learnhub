import { ReactNode } from 'react';

type BadgeVariant = 'brand' | 'accent' | 'gold' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  brand: 'bg-brand-50 text-brand-700 border-brand-200/70 dark:bg-brand-900/40 dark:text-brand-200 dark:border-brand-700/60',
  accent: 'bg-accent-50 text-accent-700 border-accent-200/70 dark:bg-accent-700/20 dark:text-accent-200 dark:border-accent-500/40',
  gold: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function Badge({ variant = 'neutral', className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
