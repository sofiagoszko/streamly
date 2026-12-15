import { Button } from '../../components/ui/Button.jsx';
import { CountBadge } from '../../components/ui/CountBadge.jsx';
import { FiltersIcon } from '../../components/ui/icons.jsx';

export function BotonFiltros({ cantidadFiltros, abierto, panelId, onAlternar }) {
  const hayFiltros = cantidadFiltros > 0;

  return (
    <Button
      variant={hayFiltros || abierto ? 'soft' : 'secondary'}
      size="pillIconOnMobile"
      aria-label={hayFiltros ? `Filtros, ${cantidadFiltros} activos` : 'Filtros'}
      aria-expanded={abierto}
      aria-controls={panelId}
      onClick={onAlternar}
    >
      <FiltersIcon />
      <span className="hidden sm:inline">Filtros</span>
      {hayFiltros && <CountBadge count={cantidadFiltros} position="cornerOnMobile" />}
    </Button>
  );
}
