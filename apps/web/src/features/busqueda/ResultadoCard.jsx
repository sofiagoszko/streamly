import { Link } from 'react-router';
import { LogosPlataformas } from '../plataformas/LogosPlataformas.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Chip } from '../../components/ui/Chip.jsx';
import { Poster } from '../../components/ui/Poster.jsx';
import { SectionTitle } from '../../components/ui/SectionTitle.jsx';
import { FOCUS_RING_CLASS_NAME } from '../../components/ui/focusRing.js';
import { rutaDetalle } from '../../app/rutas.js';
import { obtenerEtiquetaEnlace } from '../titulos/etiquetaEnlaceTitulo.js';
import { ETIQUETAS_TIPO_TITULO_SINGULAR, MAX_LOGOS_POR_CARD } from '../titulos/titulo.constants.js';
import { DatosTitulo } from './DatosTitulo.jsx';

export function ResultadoCard({ resultado, contenidoAdicional }) {
  const plataformas = resultado.plataformas ?? [];
  const nombre = resultado.nombre ?? 'Título no disponible';

  return (
    <Link
      to={rutaDetalle(resultado.tipo, resultado.tmdbId)}
      state={{ desdeBusqueda: true }}
      aria-label={obtenerEtiquetaEnlace(nombre, plataformas)}
      className={`group block h-full rounded-card ${FOCUS_RING_CLASS_NAME}`}
    >
      <Card
        as="article"
        padding="none"
        elevated
        className="flex h-full overflow-hidden transition group-hover:-translate-y-0.5 group-hover:shadow-md sm:flex-col"
      >
        <Poster
          posterUrl={resultado.posterUrl}
          nombre={nombre}
          className="aspect-2/3 w-28 shrink-0 sm:w-auto"
        />
        <div className="flex flex-1 flex-col gap-2 p-4">
          <Chip className="self-start">{ETIQUETAS_TIPO_TITULO_SINGULAR[resultado.tipo]}</Chip>
          <SectionTitle as="h3" size="card" className="line-clamp-2 text-foreground">
            {nombre}
          </SectionTitle>
          <DatosTitulo anio={resultado.anio} puntuacion={resultado.puntuacion} />
          {contenidoAdicional && <p className="text-sm text-muted">{contenidoAdicional}</p>}
          <LogosPlataformas
            plataformas={plataformas}
            max={MAX_LOGOS_POR_CARD}
            className="mt-auto gap-1.5 border-t border-border pt-3"
          />
        </div>
      </Card>
    </Link>
  );
}
