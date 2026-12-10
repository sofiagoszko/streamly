import { Children } from 'react';

export function Carousel({ etiqueta, id, className = '', children }) {
  return (
    <ul
      id={id}
      aria-label={etiqueta}
      className={`-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-4 lg:grid-cols-6 ${className}`}
    >
      {Children.toArray(children).map((item) => (
        <li key={item.key} className="w-2/5 shrink-0 snap-start sm:w-auto">
          {item}
        </li>
      ))}
    </ul>
  );
}
