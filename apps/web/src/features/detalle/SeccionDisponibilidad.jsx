import { REGION_SOURCE } from '@buscador/shared/constants';
import { Alert } from '../../components/ui/Alert.jsx';
import { AttributionDisponibilidad } from '../../components/ui/Attribution.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Chip } from '../../components/ui/Chip.jsx';
import { ExternalLink } from '../../components/ui/ExternalLink.jsx';
import { SectionTitle } from '../../components/ui/SectionTitle.jsx';
import { LINK_CLASS_NAME } from '../../components/ui/focusRing.js';
import { ArrowUpRightIcon } from '../../components/ui/icons.jsx';
import { LeyendaDisponibilidad } from './LeyendaDisponibilidad.jsx';
import { ListaOfertas } from './ListaOfertas.jsx';

const ESTADO_CLASS_NAME = 'text-sm text-muted';

export function SeccionDisponibilidad({
  region,
  source,
  regionLoading,
  ofertas,
  enlaceTmdb,
  cargando,
  error,
  onReintentar,
  distinguirPropias,
  nombreTitulo,
}) {
  const listo = !cargando && !error;

  return (
    <section aria-labelledby="seccion-disponibilidad" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle id="seccion-disponibilidad">Plataformas disponibles</SectionTitle>
        {!regionLoading && region && (
          <span aria-label={`Región de disponibilidad: ${region}`}>
            <Chip>{region}</Chip>
          </span>
        )}
      </div>

      {distinguirPropias && ofertas.length > 0 && <LeyendaDisponibilidad />}

      {regionLoading && (
        <p role="status" aria-live="polite" className={ESTADO_CLASS_NAME}>
          Detectando región...
        </p>
      )}

      {!regionLoading && source === REGION_SOURCE.DEFAULT && (
        <p className={ESTADO_CLASS_NAME}>
          No pudimos detectar tu región. Mostramos la región predeterminada {region}.
        </p>
      )}

      {!regionLoading && cargando && (
        <p role="status" aria-live="polite" className={ESTADO_CLASS_NAME}>
          Consultando disponibilidad...
        </p>
      )}

      {!cargando && error && <Alert onRetry={onReintentar}>{error}</Alert>}

      {listo && ofertas.length === 0 && (
        <Card tone="inset" padding="sm" className={ESTADO_CLASS_NAME}>
          No encontramos disponibilidad en plataformas de streaming para tu región.
        </Card>
      )}

      {listo && ofertas.length > 0 && (
        <ListaOfertas
          ofertas={ofertas}
          nombreTitulo={nombreTitulo}
          etiquetaLista="Plataformas disponibles"
        />
      )}

      <div className="flex flex-col items-start gap-4">
        {listo && enlaceTmdb && (
          <ExternalLink
            href={enlaceTmdb}
            className={`${LINK_CLASS_NAME} inline-flex items-center gap-1 rounded-sm text-sm font-semibold`}
          >
            Ver disponibilidad en TMDB
            <ArrowUpRightIcon className="size-4" />
          </ExternalLink>
        )}
        <AttributionDisponibilidad />
      </div>
    </section>
  );
}
