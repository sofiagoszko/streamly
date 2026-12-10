import { Link } from 'react-router';
import { rutaDetalle } from '../../app/rutas.js';
import { InlineList } from '../../components/ui/InlineList.jsx';
import { Poster } from '../../components/ui/Poster.jsx';
import { FOCUS_RING_CLASS_NAME } from '../../components/ui/focusRing.js';
import { StarIcon } from '../../components/ui/icons.jsx';
import { formatearValorPuntuacion } from '../../utils/formatearPuntuacion.js';
import { LogosPlataformas } from '../plataformas/LogosPlataformas.jsx';
import { obtenerEtiquetaEnlace } from '../titulos/etiquetaEnlaceTitulo.js';
import { ETIQUETAS_TIPO_TITULO_SINGULAR, MAX_LOGOS_POR_CARD } from '../titulos/titulo.constants.js';

const INSIGNIA_CLASS_NAME = 'absolute flex items-center rounded-full bg-background/85 shadow-sm';

export function TarjetaTituloSimilar({ titulo, plataformas }) {
  const nombre = titulo.nombre ?? 'Título no disponible';
  const puntuacion = formatearValorPuntuacion(titulo.puntuacion);

  return (
    <Link
      to={rutaDetalle(titulo.tipo, titulo.tmdbId)}
      aria-label={obtenerEtiquetaEnlace(nombre, plataformas)}
      className={`group block space-y-2 rounded-card ${FOCUS_RING_CLASS_NAME}`}
    >
      <div className="relative">
        <Poster
          posterUrl={titulo.posterUrl}
          nombre={nombre}
          className="aspect-2/3 w-full rounded-card transition group-hover:-translate-y-0.5 group-hover:shadow-md"
        />
        {puntuacion && (
          <span
            className={`${INSIGNIA_CLASS_NAME} top-2 left-2 gap-1 px-2 py-0.5 font-mono text-xs font-semibold text-foreground`}
          >
            <StarIcon className="size-3 fill-rating text-rating" />
            {puntuacion}
          </span>
        )}
        <LogosPlataformas
          plataformas={plataformas}
          max={MAX_LOGOS_POR_CARD}
          className={`${INSIGNIA_CLASS_NAME} right-2 bottom-2 gap-1 p-1`}
        />
      </div>
      <p className="line-clamp-2 text-sm font-semibold text-foreground">{nombre}</p>
      <InlineList className="text-xs text-muted">
        <span key="tipo">{ETIQUETAS_TIPO_TITULO_SINGULAR[titulo.tipo]}</span>
        {titulo.anio && <span key="anio">{titulo.anio}</span>}
      </InlineList>
    </Link>
  );
}
