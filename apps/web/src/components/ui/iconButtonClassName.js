import { FOCUS_RING_CLASS_NAME } from './focusRing.js';
import { HOVER_SURFACE_CLASS_NAME } from './surface.js';

const SIZES = {
  md: 'size-11',
  sm: 'size-6',
};

const OUTLINE_CLASS_NAME =
  'border-2 border-current text-primary transition-colors duration-150 hover:bg-chip dark:text-foreground';

const VARIANTS = {
  ghost: {
    md: `text-muted hover:text-foreground ${HOVER_SURFACE_CLASS_NAME}`,
    sm: `text-current ${HOVER_SURFACE_CLASS_NAME}`,
  },
  outline: {
    md: OUTLINE_CLASS_NAME,
    sm: OUTLINE_CLASS_NAME,
  },
};

export function iconButtonClassName({ variant = 'ghost', size = 'md', className = '' } = {}) {
  return `inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-60 ${SIZES[size]} ${VARIANTS[variant][size]} ${FOCUS_RING_CLASS_NAME} ${className}`;
}
