import { ANIO_MAXIMO, ANIO_MINIMO, TIPOS_TITULO } from '@buscador/shared/constants';
import { Alert } from '../../components/ui/Alert.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { TextButton } from '../../components/ui/TextButton.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { FIELD_LABEL_CLASS_NAME } from '../../components/ui/fieldClassName.js';
import {
  ETIQUETA_FILTRO_PERSONA,
  ETIQUETAS_TIPO_TITULO,
  PLACEHOLDER_FILTRO_PERSONA,
} from './busqueda.constants.js';
import { SelectorPersona } from './SelectorPersona.jsx';

const OPCIONES_TIPO = [
  { value: '', label: 'Todos' },
  ...TIPOS_TITULO.map((tipo) => ({ value: tipo, label: ETIQUETAS_TIPO_TITULO[tipo] })),
];

function textoOpcionGenero({ isLoading, cargados }) {
  if (isLoading) {
    return 'Cargando géneros...';
  }
  return cargados ? 'Todos los géneros' : 'Seleccioná para cargar géneros';
}

export function PanelFiltros({
  id,
  abierto,
  filtros,
  errorAnio,
  generos,
  isLoading,
  onChange,
  onCambiarPersona,
  onCambiarNombrePersona,
  onErrorPersona,
  onLimpiar,
}) {
  return (
    <div
      id={id}
      hidden={!abierto}
      className="animate-desplegar space-y-5 border-t border-border p-4 sm:p-6"
    >
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[minmax(16rem,auto)_10rem_12rem_1fr]">
        <div className="col-span-2 lg:col-span-1">
          <SegmentedControl
            legend="Tipo"
            name="tipo"
            value={filtros.tipo}
            options={OPCIONES_TIPO}
            onChange={onChange}
          />
        </div>

        <TextField
          id="anio"
          label="Año"
          name="anio"
          type="number"
          min={ANIO_MINIMO}
          max={ANIO_MAXIMO}
          value={filtros.anio}
          onChange={onChange}
          placeholder="Cualquier año"
          error={errorAnio}
        />

        <div className="space-y-1.5">
          <label htmlFor="genero" className={FIELD_LABEL_CLASS_NAME}>
            Género
          </label>
          <Select
            id="genero"
            name="genero"
            value={filtros.genero}
            onChange={onChange}
            onFocus={generos.cargar}
            aria-busy={generos.isLoading}
            disabled={Boolean(generos.error)}
          >
            <option value="">{textoOpcionGenero(generos)}</option>
            {generos.lista.map((genero) => (
              <option key={genero.id} value={genero.id}>
                {genero.nombre}
              </option>
            ))}
          </Select>
          {generos.error && <Alert onRetry={generos.reintentar}>{generos.error}</Alert>}
        </div>

        <div className="col-span-2 lg:col-span-1">
          <SelectorPersona
            etiqueta={ETIQUETA_FILTRO_PERSONA}
            placeholder={PLACEHOLDER_FILTRO_PERSONA}
            persona={
              filtros.persona ? { id: filtros.persona, nombre: filtros.personaNombre } : null
            }
            consulta={filtros.personaNombre}
            onConsultaChange={(consulta) => onCambiarPersona(null, consulta)}
            onSeleccionar={(persona) => onCambiarPersona(persona)}
            onNombreCargado={onCambiarNombrePersona}
            onErrorPersona={onErrorPersona}
          />
        </div>
      </div>

      <div className="flex flex-col-reverse items-center gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end sm:gap-5">
        <TextButton onClick={onLimpiar} className="text-sm text-muted">
          Limpiar
        </TextButton>
        <Button type="submit" size="compact" fullWidth="mobile" disabled={isLoading}>
          Aplicar filtros
        </Button>
      </div>
    </div>
  );
}
