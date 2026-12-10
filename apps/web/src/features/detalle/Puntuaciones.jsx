import { FUENTE_PUNTUACION } from '@buscador/shared/constants';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { CircleIcon, StarIcon } from '../../components/ui/icons.jsx';
import { PRESENTACION_PUNTUACION } from './detalle.constants.js';
import { EtiquetaFuente } from './EtiquetaFuente.jsx';
import { usePuntuaciones } from './usePuntuaciones.js';

const ICONO_POR_FUENTE = Object.freeze({
  [FUENTE_PUNTUACION.TMDB]: <StarIcon className="size-4 self-center fill-rating text-rating" />,
  [FUENTE_PUNTUACION.ROTTEN_TOMATOES]: (
    <CircleIcon className="size-3 self-center fill-rating-critica text-rating-critica" />
  ),
});

function Puntuacion({ fuente, valor }) {
  const { etiqueta, nombre, decimales, sufijo } = PRESENTACION_PUNTUACION[fuente];
  const disponible = Number.isFinite(valor);

  return (
    <div className="space-y-1.5">
      <dt className="flex h-6 items-center">
        <EtiquetaFuente nombre={nombre}>{etiqueta}</EtiquetaFuente>
      </dt>
      <dd>
        {disponible ? (
          <span className="flex items-baseline gap-1.5 text-lg font-bold text-foreground">
            {ICONO_POR_FUENTE[fuente]}
            {valor.toFixed(decimales)}
            <span className="font-mono text-xs font-normal text-muted">{sufijo}</span>
          </span>
        ) : (
          <span className="text-sm text-muted">Puntuación no disponible</span>
        )}
      </dd>
    </div>
  );
}

export function Puntuaciones({ tipo, tmdbId, puntuacionTmdb }) {
  const { puntuaciones, isLoading } = usePuntuaciones({ tipo, tmdbId });

  return (
    <section aria-label="Puntuaciones" className="space-y-2">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          <Puntuacion fuente={FUENTE_PUNTUACION.TMDB} valor={puntuacionTmdb} />
          {puntuaciones.map(({ fuente, valor }) => (
            <Puntuacion key={fuente} fuente={fuente} valor={valor} />
          ))}
        </dl>
        {isLoading && <Skeleton shape="block" className="h-14 w-36" />}
      </div>
      {puntuaciones.length > 0 && (
        <p className="text-xs text-muted">Puntuaciones de IMDb y Rotten Tomatoes vía MDBList.</p>
      )}
    </section>
  );
}
