import { Button } from '../../components/ui/Button.jsx';
import { SearchField } from '../../components/ui/SearchField.jsx';
import { SearchIcon } from '../../components/ui/icons.jsx';
import { BotonFiltros } from './BotonFiltros.jsx';

export function BarraBusqueda({
  titulo,
  tituloRequerido,
  isLoading,
  onChange,
  filtrosAbiertos,
  cantidadFiltros,
  panelFiltrosId,
  onAlternarFiltros,
}) {
  return (
    <div className="flex items-center gap-2 p-1.5 pl-1 sm:gap-3">
      <div className="min-w-0 flex-1">
        <label htmlFor="q" className="sr-only">
          Título
        </label>
        <SearchField
          id="q"
          name="q"
          tone="bare"
          value={titulo}
          onChange={onChange}
          placeholder="Buscá una película o serie"
          required={tituloRequerido}
        />
      </div>
      <BotonFiltros
        cantidadFiltros={cantidadFiltros}
        abierto={filtrosAbiertos}
        panelId={panelFiltrosId}
        onAlternar={onAlternarFiltros}
      />
      <Button
        type="submit"
        size="pillIconOnMobile"
        fullWidth={false}
        loading={isLoading}
        loadingText={<span className="sr-only sm:not-sr-only">Buscando…</span>}
      >
        <SearchIcon className="size-5 sm:hidden" />
        <span className="sr-only sm:not-sr-only">Buscar</span>
      </Button>
    </div>
  );
}
