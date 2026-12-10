import { StarIcon } from '../../components/ui/icons.jsx';
import { ESCALA_PUNTUACION, formatearValorPuntuacion } from '../../utils/formatearPuntuacion.js';

const VALOR_CLASS_NAME = 'flex items-baseline gap-1.5 text-lg font-bold text-foreground';
const SIN_DATO_CLASS_NAME = 'text-sm text-muted';

function Dato({ etiqueta, children }) {
  return (
    <div className="space-y-2">
      <dt className="flex h-6 items-center text-sm text-muted">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function EtiquetaFuente({ children }) {
  return (
    <span className="rounded-md bg-border/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-muted">
      <span className="sr-only">Puntuación en </span>
      {children}
    </span>
  );
}

export function DatosDetalle({ anio, puntuacion }) {
  const valorPuntuacion = formatearValorPuntuacion(puntuacion);

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-12">
      <Dato etiqueta="Año">
        {anio ? (
          <span className={VALOR_CLASS_NAME}>{anio}</span>
        ) : (
          <span className={SIN_DATO_CLASS_NAME}>Año no disponible</span>
        )}
      </Dato>
      <Dato etiqueta={<EtiquetaFuente>TMDB</EtiquetaFuente>}>
        {valorPuntuacion === null ? (
          <span className={SIN_DATO_CLASS_NAME}>Puntuación no disponible</span>
        ) : (
          <span className={VALOR_CLASS_NAME}>
            <StarIcon className="size-4 self-center fill-rating text-rating" />
            {valorPuntuacion}
            <span className="font-mono text-xs font-normal text-muted">{ESCALA_PUNTUACION}</span>
          </span>
        )}
      </Dato>
    </dl>
  );
}
