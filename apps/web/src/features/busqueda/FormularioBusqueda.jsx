import { useCallback, useId, useState } from 'react';
import { tieneFiltrosAvanzados } from '@buscador/shared/schemas';
import { FormError } from '../../components/ui/FormError.jsx';
import { BarraBusqueda } from './BarraBusqueda.jsx';
import { CajaBusqueda } from './CajaBusqueda.jsx';
import { FiltrosActivos } from './FiltrosActivos.jsx';
import { listarFiltrosActivos } from './filtrosActivos.js';
import { PanelFiltros } from './PanelFiltros.jsx';

export function FormularioBusqueda({
  filtros,
  erroresFiltros = {},
  isLoading,
  onChange,
  onSubmit,
  onCambiarPersona,
  onCambiarNombrePersona,
  onLimpiarFiltros,
  onQuitarFiltro,
  generos,
  isLoadingGeneros,
  errorGeneros,
  generosCargados,
  onCargarGeneros,
  onReintentarGeneros,
}) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [errorGenerosAnterior, setErrorGenerosAnterior] = useState(errorGeneros);
  const panelFiltrosId = useId();
  const abrirFiltros = useCallback(() => setFiltrosAbiertos(true), []);
  const filtrosActivos = listarFiltrosActivos(filtros, generos);
  const { anio: errorAnio, ...erroresGenerales } = erroresFiltros;
  const [errorGeneral] = Object.values(erroresGenerales);
  const hayFiltrosAvanzados = tieneFiltrosAvanzados(filtros);
  const hayFiltrosParaLimpiar = Boolean(
    filtros.tipo ||
    filtros.anio ||
    filtros.soloPropias ||
    hayFiltrosAvanzados ||
    filtros.personaNombre.trim(),
  );
  const mostrarFiltrosActivos =
    filtrosActivos.length > 0 || (hayFiltrosParaLimpiar && !filtrosAbiertos);
  const hayFiltrosSinTitulo = Boolean(
    filtros.tipo || filtros.anio || filtros.soloPropias || hayFiltrosAvanzados,
  );

  if (errorGeneros !== errorGenerosAnterior) {
    setErrorGenerosAnterior(errorGeneros);
    if (errorGeneros) {
      setFiltrosAbiertos(true);
    }
  }

  function enviar(event) {
    const errores = onSubmit(event);
    if (errores?.anio) {
      abrirFiltros();
    }
  }

  function quitarFiltro({ clave, esPersona }) {
    if (esPersona) {
      onCambiarPersona(null, '');
      return;
    }
    onQuitarFiltro(clave);
  }

  return (
    <form noValidate aria-label="Buscar títulos" className="space-y-3" onSubmit={enviar}>
      <CajaBusqueda abierta={filtrosAbiertos}>
        <BarraBusqueda
          titulo={filtros.q}
          tituloRequerido={!hayFiltrosSinTitulo}
          isLoading={isLoading}
          onChange={onChange}
          filtrosAbiertos={filtrosAbiertos}
          cantidadFiltros={filtrosActivos.length}
          panelFiltrosId={panelFiltrosId}
          onAlternarFiltros={() => setFiltrosAbiertos((abiertos) => !abiertos)}
        />
        <PanelFiltros
          id={panelFiltrosId}
          abierto={filtrosAbiertos}
          filtros={filtros}
          errorAnio={errorAnio}
          generos={{
            lista: generos,
            isLoading: isLoadingGeneros,
            error: errorGeneros,
            cargados: generosCargados,
            cargar: onCargarGeneros,
            reintentar: onReintentarGeneros,
          }}
          isLoading={isLoading}
          onChange={onChange}
          onCambiarPersona={onCambiarPersona}
          onCambiarNombrePersona={onCambiarNombrePersona}
          onErrorPersona={abrirFiltros}
        />
      </CajaBusqueda>
      <FormError>{errorGeneral}</FormError>
      {mostrarFiltrosActivos && (
        <FiltrosActivos
          filtros={filtrosActivos}
          onQuitar={quitarFiltro}
          onLimpiar={onLimpiarFiltros}
        />
      )}
    </form>
  );
}
