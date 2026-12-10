import { useState } from 'react';

const ESTADO_IMAGEN = Object.freeze({ CARGANDO: 'cargando', LISTA: 'lista', ERROR: 'error' });

export function PosterFondo({ posterUrlChica, posterUrlGrande, tono, className = '' }) {
  const [estado, setEstado] = useState(ESTADO_IMAGEN.CARGANDO);

  return (
    <div
      className={`aspect-2/3 overflow-hidden rounded-card bg-linear-to-b ${tono} to-background ${className}`}
    >
      {posterUrlChica && estado !== ESTADO_IMAGEN.ERROR && (
        <picture>
          {posterUrlGrande && <source media="(min-width: 640px)" srcSet={posterUrlGrande} />}
          <img
            src={posterUrlChica}
            alt=""
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            referrerPolicy="no-referrer"
            onLoad={() => setEstado(ESTADO_IMAGEN.LISTA)}
            onError={() => setEstado(ESTADO_IMAGEN.ERROR)}
            className={`size-full object-cover transition-opacity duration-500 ${
              estado === ESTADO_IMAGEN.LISTA ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </picture>
      )}
    </div>
  );
}
