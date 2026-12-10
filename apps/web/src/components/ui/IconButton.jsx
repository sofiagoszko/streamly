import { iconButtonClassName } from './iconButtonClassName.js';

export function IconButton({ variant, size, className, children, ...props }) {
  return (
    <button type="button" className={iconButtonClassName({ variant, size, className })} {...props}>
      {children}
    </button>
  );
}
