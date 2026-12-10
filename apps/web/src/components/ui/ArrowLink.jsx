import { Link } from 'react-router';
import { ArrowLeftIcon, ArrowRightIcon } from './icons.jsx';
import { FOCUS_RING_CLASS_NAME } from './focusRing.js';

export function ArrowLink({ as: Elemento = Link, direction = 'forward', children, ...props }) {
  return (
    <Elemento
      {...(Elemento === 'button' ? { type: 'button' } : {})}
      {...props}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-sm text-sm font-semibold whitespace-nowrap text-link hover:underline hover:underline-offset-4 ${FOCUS_RING_CLASS_NAME}`}
    >
      {direction === 'back' && <ArrowLeftIcon className="size-4" />}
      {children}
      {direction === 'forward' && <ArrowRightIcon className="size-4" />}
    </Elemento>
  );
}
