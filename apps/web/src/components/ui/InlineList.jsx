import { Children, Fragment } from 'react';

export function InlineList({ as: Elemento = 'p', className = '', children }) {
  const items = Children.toArray(children);

  if (items.length === 0) {
    return null;
  }

  return (
    <Elemento className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      {items.map((item, indice) => (
        <Fragment key={item.key ?? indice}>
          {indice > 0 && <span aria-hidden="true">·</span>}
          {item}
        </Fragment>
      ))}
    </Elemento>
  );
}
