import { FOCUS_RING_CLASS_NAME } from './focusRing.js';

const VARIANTS = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
  accent: 'bg-accent text-accent-foreground hover:bg-accent-hover',
  secondary: 'border border-border bg-surface text-foreground hover:bg-background',
  outline: 'border border-primary text-primary hover:bg-primary/10',
  outlineDanger: 'border border-danger text-danger hover:bg-danger/10',
  danger: 'bg-danger text-danger-foreground hover:bg-danger/90',
  soft: 'border border-primary bg-chip text-chip-foreground hover:bg-chip/70',
};

const SIZES = {
  md: 'min-h-12 rounded-field px-5',
  compact: 'min-h-11 rounded-field px-5 py-2',
  sm: 'min-h-10 rounded-field px-4 py-1.5 text-sm',
  pillIconOnMobile:
    'relative size-11 shrink-0 rounded-full sm:size-auto sm:min-h-11 sm:px-5 sm:py-2',
};

const SIZES_WITH_OWN_WIDTH = new Set(['pillIconOnMobile']);

const WIDTHS = {
  true: 'w-full',
  false: 'w-auto',
  mobile: 'w-full sm:w-auto',
};

export function buttonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth = true,
  className = '',
} = {}) {
  const width = SIZES_WITH_OWN_WIDTH.has(size) ? '' : WIDTHS[fullWidth];
  return `inline-flex ${width} cursor-pointer items-center justify-center gap-2 font-semibold transition-colors duration-150 ${FOCUS_RING_CLASS_NAME} active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 ${SIZES[size]} ${VARIANTS[variant]} ${className}`;
}
