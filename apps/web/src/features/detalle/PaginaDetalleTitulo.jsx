import { useMemo } from 'react';
import { CODIGOS_REGION_SOPORTADOS } from '@buscador/shared/constants';
import { useParams } from 'react-router';
import { NotFoundPage } from '../../app/NotFoundPage.jsx';
import { Alert } from '../../components/ui/Alert.jsx';
import { Container } from '../../components/ui/Container.jsx';
import { useRegion } from '../../contexts/region/RegionContext.js';
import { useSession } from '../../contexts/session/SessionContext.js';
import { API_ERROR_CODES } from '../../services/api.service.js';
import { BotonWatchlist } from '../watchlist/BotonWatchlist.jsx';
import { useWatchlistTitle } from '../watchlist/useWatchlistTitle.js';
import { ComparadorRegiones } from './ComparadorRegiones.jsx';
import { DetalleTituloCargando } from './DetalleTituloCargando.jsx';
import { marcarPlataformasPropias } from './detalle.constants.js';
import { HeroTitulo } from './HeroTitulo.jsx';
import { IdiomasDisponibles } from './IdiomasDisponibles.jsx';
import { RepartoEquipo } from './RepartoEquipo.jsx';
import { SeccionDisponibilidad } from './SeccionDisponibilidad.jsx';
import { TitulosSimilares } from './TitulosSimilares.jsx';
import { VolverBusqueda } from './VolverBusqueda.jsx';
import { useDetalleTitulo } from './useDetalleTitulo.js';
import { useDisponibilidad } from './useDisponibilidad.js';
import { useDistincionPropias } from './useDistincionPropias.js';

export function PaginaDetalleTitulo() {
  const { tipo, tmdbId } = useParams();
  const { region, source, loading: regionLoading } = useRegion();
  const { titulo, isLoading, error, errorCode, reintentar } = useDetalleTitulo({ tipo, tmdbId });
  const {
    ofertas,
    enlaceTmdb,
    isLoading: cargandoDisponibilidad,
    error: errorDisponibilidad,
    reintentar: reintentarDisponibilidad,
  } = useDisponibilidad({ tipo, tmdbId, region, regionLoading });
  const { user } = useSession();
  const {
    agregado,
    estadoCargado: estadoWatchlistCargado,
    cargando: cargandoWatchlist,
    actualizando: actualizandoWatchlist,
    error: errorWatchlist,
    alternar: alternarWatchlist,
    reintentar: reintentarWatchlist,
  } = useWatchlistTitle({ tipo, tmdbId });
  const { seleccionadas, distinguirPropias } = useDistincionPropias();

  const ofertasConPropiedad = useMemo(
    () => marcarPlataformasPropias(ofertas, { distinguirPropias, seleccionadas }),
    [ofertas, distinguirPropias, seleccionadas],
  );

  if (isLoading) {
    return <DetalleTituloCargando />;
  }

  if (error) {
    if (errorCode === API_ERROR_CODES.NOT_FOUND) {
      return (
        <Container className="pt-8">
          <NotFoundPage />
        </Container>
      );
    }

    return (
      <Container as="section" className="space-y-6 pt-8">
        <VolverBusqueda />
        <Alert onRetry={reintentar}>{error}</Alert>
      </Container>
    );
  }

  if (!titulo) {
    return null;
  }

  const disponibilidadLista = !cargandoDisponibilidad && !errorDisponibilidad;

  return (
    <>
      <HeroTitulo
        titulo={titulo}
        accionWatchlist={
          <BotonWatchlist
            agregado={agregado}
            estadoCargado={estadoWatchlistCargado}
            cargando={cargandoWatchlist}
            actualizando={actualizandoWatchlist}
            onAlternar={alternarWatchlist}
          />
        }
        avisoWatchlist={
          user &&
          errorWatchlist && (
            <Alert onRetry={reintentarWatchlist}>
              {errorWatchlist}
              {estadoWatchlistCargado &&
                ` Estado guardado: ${agregado ? 'está en tu watchlist.' : 'no está en tu watchlist.'}`}
            </Alert>
          )
        }
      />

      <Container className="space-y-8 pt-8">
        <SeccionDisponibilidad
          region={region}
          source={source}
          regionLoading={regionLoading}
          ofertas={ofertasConPropiedad}
          enlaceTmdb={enlaceTmdb}
          cargando={cargandoDisponibilidad}
          error={errorDisponibilidad}
          onReintentar={reintentarDisponibilidad}
          distinguirPropias={distinguirPropias}
          nombreTitulo={titulo.nombre}
        />

        <div>
          {disponibilidadLista && ofertasConPropiedad.length > 0 && (
            <IdiomasDisponibles
              ofertas={ofertasConPropiedad}
              regionConIdiomas={CODIGOS_REGION_SOPORTADOS.includes(region)}
            />
          )}
          {!regionLoading && (
            <ComparadorRegiones
              tipo={tipo}
              tmdbId={tmdbId}
              regionActual={region}
              ofertasRegionActual={disponibilidadLista ? ofertas : null}
              nombreTitulo={titulo.nombre}
            />
          )}
          <RepartoEquipo equipo={titulo.equipo ?? []} reparto={titulo.reparto ?? []} />
          <TitulosSimilares tipo={tipo} tmdbId={tmdbId} nombreTitulo={titulo.nombre} />
        </div>
      </Container>
    </>
  );
}
