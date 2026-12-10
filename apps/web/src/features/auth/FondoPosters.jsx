import { CANTIDAD_POSTERS_DESTACADOS } from '@buscador/shared/constants';
import { POSTERS_FONDO_CELULAR, TONOS_FONDO } from './auth.constants.js';
import { PosterFondo } from './PosterFondo.jsx';
import { usePostersDestacados } from './usePostersDestacados.js';

const CELDAS = Array.from({ length: CANTIDAD_POSTERS_DESTACADOS }, (_, indice) => indice);

export function FondoPosters() {
  const posters = usePostersDestacados();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -inset-x-1/4 -inset-y-1/3 grid -rotate-12 auto-rows-max grid-cols-3 content-center gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-7 lg:gap-5">
        {CELDAS.map((indice) => {
          const poster = posters[indice];
          return (
            <PosterFondo
              key={poster?.posterUrlGrande ?? indice}
              posterUrlChica={poster?.posterUrlChica}
              posterUrlGrande={poster?.posterUrlGrande}
              tono={TONOS_FONDO[indice % TONOS_FONDO.length]}
              className={indice >= POSTERS_FONDO_CELULAR ? 'hidden sm:block' : ''}
            />
          );
        })}
      </div>
      <div className="absolute inset-0 bg-linear-to-b from-background/80 via-background/55 to-background/95" />
    </div>
  );
}
