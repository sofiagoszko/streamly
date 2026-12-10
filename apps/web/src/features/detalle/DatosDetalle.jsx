import { Chip } from '../../components/ui/Chip.jsx';
import { InlineList } from '../../components/ui/InlineList.jsx';
import { ClockIcon, LayersIcon } from '../../components/ui/icons.jsx';
import { RESPONSABLES_POR_TIPO } from './detalle.constants.js';
import { formatearDuracion, formatearTemporadas, nombrePais, unirNombres } from './formatoFicha.js';
import { nombresConFuncion } from './reparto.js';

const LINEA_CON_ICONO_CLASS_NAME = 'flex items-center gap-2';

export function DatosDetalle({ titulo }) {
  const {
    tipo,
    generos = [],
    clasificacion = null,
    paises = [],
    duracionMinutos = null,
    temporadas = null,
    episodios = null,
    equipo = [],
  } = titulo;
  const duracion = formatearDuracion(duracionMinutos, tipo);
  const temporadasYEpisodios = formatearTemporadas({ temporadas, episodios });
  const responsables = RESPONSABLES_POR_TIPO[tipo];
  const nombresResponsables = responsables
    ? unirNombres(nombresConFuncion(equipo, responsables.funcion))
    : null;

  return (
    <div className="space-y-2 text-sm text-muted">
      <InlineList>
        {generos.map((genero) => (
          <span key={`genero-${genero}`}>{genero}</span>
        ))}
        {clasificacion && (
          <Chip key="clasificacion" variant="outline">
            <span className="sr-only">Clasificación: </span>
            {clasificacion}
          </Chip>
        )}
        {paises.length > 0 && <span key="paises">{paises.map(nombrePais).join(', ')}</span>}
      </InlineList>
      {duracion && (
        <p className={LINEA_CON_ICONO_CLASS_NAME}>
          <ClockIcon className="size-4" />
          {duracion}
        </p>
      )}
      {temporadasYEpisodios.length > 0 && (
        <div className={LINEA_CON_ICONO_CLASS_NAME}>
          <LayersIcon className="size-4" />
          <InlineList>
            {temporadasYEpisodios.map((texto) => (
              <span key={texto}>{texto}</span>
            ))}
          </InlineList>
        </div>
      )}
      {nombresResponsables && (
        <p>
          {responsables.etiqueta}{' '}
          <span className="font-semibold text-foreground">{nombresResponsables}</span>
        </p>
      )}
    </div>
  );
}
