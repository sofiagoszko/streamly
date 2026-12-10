import { useId } from 'react';
import { Alert } from '../../components/ui/Alert.jsx';
import { Carousel } from '../../components/ui/Carousel.jsx';
import { SeccionPlegable } from '../../components/ui/SeccionPlegable.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { TextButton } from '../../components/ui/TextButton.jsx';
import { ChevronDownIcon } from '../../components/ui/icons.jsx';
import { useRegion } from '../../contexts/region/RegionContext.js';
import { useCollapsibleList } from '../../hooks/useCollapsibleList.js';
import { MENSAJE_VERIFICACION_INCOMPLETA, SIMILARES_VISIBLES } from './detalle.constants.js';
import { TarjetaTituloSimilar } from './TarjetaTituloSimilar.jsx';
import { useDistincionPropias } from './useDistincionPropias.js';
import { useTitulosSimilares } from './useTitulosSimilares.js';

function SimilaresCargando() {
  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        Cargando títulos similares...
      </p>
      <div aria-hidden="true" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: SIMILARES_VISIBLES }, (_, indice) => (
          <Skeleton key={indice} shape="block" className="aspect-2/3" />
        ))}
      </div>
    </>
  );
}

function ListaSimilares({ tipo, tmdbId }) {
  const idLista = useId();
  const { region, loading: regionLoading } = useRegion();
  const { similares, verificacionIncompleta, isLoading, error, reintentar } = useTitulosSimilares({
    tipo,
    tmdbId,
    region,
    regionLoading,
  });
  const { seleccionadas, distinguirPropias } = useDistincionPropias();
  const { visibleItems, hiddenCount, expanded, toggle } = useCollapsibleList(
    similares,
    SIMILARES_VISIBLES,
  );

  if (isLoading) {
    return <SimilaresCargando />;
  }
  if (error) {
    return <Alert onRetry={reintentar}>{error}</Alert>;
  }
  if (similares.length === 0) {
    return <p className="text-sm text-muted">No encontramos títulos similares.</p>;
  }

  return (
    <div className="space-y-3">
      {distinguirPropias && verificacionIncompleta && (
        <Alert tone="info" onRetry={reintentar}>
          {MENSAJE_VERIFICACION_INCOMPLETA}
        </Alert>
      )}
      <Carousel id={idLista} label="Títulos similares">
        {visibleItems.map((titulo) => (
          <TarjetaTituloSimilar
            key={`${titulo.tipo}-${titulo.tmdbId}`}
            titulo={titulo}
            plataformas={
              distinguirPropias ? titulo.plataformas.filter(({ id }) => seleccionadas.has(id)) : []
            }
          />
        ))}
      </Carousel>
      {hiddenCount > 0 && (
        <TextButton
          aria-expanded={expanded}
          aria-controls={idLista}
          onClick={toggle}
          className="inline-flex items-center gap-1 text-sm text-link"
        >
          {expanded ? 'Ver menos' : `Ver más (${hiddenCount})`}
          <ChevronDownIcon
            className={`size-4 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
          />
        </TextButton>
      )}
    </div>
  );
}

export function TitulosSimilares({ tipo, tmdbId, nombreTitulo }) {
  return (
    <SeccionPlegable
      titulo="Títulos similares"
      resumen={nombreTitulo ? `Si te gustó ${nombreTitulo}` : 'Otros títulos que te pueden gustar'}
      variante="divisor"
      plegableEnEscritorio
      cargaDiferida
    >
      <ListaSimilares tipo={tipo} tmdbId={tmdbId} />
    </SeccionPlegable>
  );
}
