import { Link } from 'react-router';
import { iconButtonClassName } from './iconButtonClassName.js';

export function IconButtonLink({ variant, size, className, ...props }) {
  return <Link className={iconButtonClassName({ variant, size, className })} {...props} />;
}
