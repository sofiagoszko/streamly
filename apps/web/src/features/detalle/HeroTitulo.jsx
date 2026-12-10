import { Chip } from '../../components/ui/Chip.jsx';
import { FranjaHero } from '../../components/ui/FranjaHero.jsx';
import { PageHeader } from '../../components/ui/PageHeader.jsx';
import { Poster } from '../../components/ui/Poster.jsx';
import { ETIQUETAS_TIPO_TITULO_SINGULAR } from '../busqueda/busqueda.constants.js';
import { DatosDetalle } from './DatosDetalle.jsx';
import { GRILLA_HERO_CLASS_NAME, POSTER_HERO_CLASS_NAME } from './detalle.constants.js';
import { Puntuaciones } from './Puntuaciones.jsx';
import { VolverBusqueda } from './VolverBusqueda.jsx';

function FondoPosterDifuminado({ posterUrl }) {
  return (
    <>
      {posterUrl && (
        <img
          src={posterUrl}
          alt=""
          className="size-full scale-110 object-cover opacity-40 blur-2xl dark:opacity-30"
        />
      )}
      <div className="absolute inset-0 bg-linear-to-b from-background/50 via-background/85 to-background" />
    </>
  );
}

export function HeroTitulo({ titulo, accionWatchlist, avisoWatchlist }) {
  const nombre = titulo.nombre ?? 'Título no disponible';

  return (
    <FranjaHero
      fondo={<FondoPosterDifuminado posterUrl={titulo.posterUrl} />}
      className="border-b border-border"
      contenidoClassName="space-y-6 pt-6 pb-8 md:pt-8 md:pb-10"
    >
      <VolverBusqueda />
      <article className={GRILLA_HERO_CLASS_NAME}>
        <Poster
          posterUrl={titulo.posterUrl}
          nombre={nombre}
          loading="eager"
          className={POSTER_HERO_CLASS_NAME}
        />
        <div className="flex min-w-0 flex-col gap-5">
          <div className="space-y-3">
            <Chip>{ETIQUETAS_TIPO_TITULO_SINGULAR[titulo.tipo] ?? 'Título'}</Chip>
            <div className="flex items-start gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
                <PageHeader titulo={nombre} size="hero" />
                {titulo.anio && (
                  <span className="text-2xl font-semibold text-muted sm:text-3xl">
                    ({titulo.anio})
                  </span>
                )}
              </div>
              {accionWatchlist}
            </div>
            {avisoWatchlist}
          </div>
          <DatosDetalle titulo={titulo} />
          <p className="max-w-3xl leading-7 text-muted">
            {titulo.sinopsis ?? 'Sinopsis no disponible'}
          </p>
          <Puntuaciones
            tipo={titulo.tipo}
            tmdbId={titulo.tmdbId}
            puntuacionTmdb={titulo.puntuacion}
          />
        </div>
      </article>
    </FranjaHero>
  );
}
