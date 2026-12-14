const POSICIONES = {
  inline: '',
  corner: 'absolute -top-1 -right-1',
  cornerOnMobile: 'absolute -top-1 -right-1 sm:static',
};

export function CountBadge({ count, position = 'inline', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs leading-5 font-bold text-primary-foreground ${POSICIONES[position]} ${className}`}
    >
      {count}
    </span>
  );
}
