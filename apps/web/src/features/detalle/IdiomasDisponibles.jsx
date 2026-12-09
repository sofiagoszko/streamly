import { useId, useMemo, useState } from 'react';
import { ChipRadioGroup } from '../../components/ui/ChipRadioGroup.jsx';
import { SeccionPlegable } from '../../components/ui/SeccionPlegable.jsx';
import { LanguagesIcon } from '../../components/ui/icons.jsx';
import { LogoPlataforma } from '../plataformas/LogoPlataforma.jsx';
import { ListaIdiomas } from './ListaIdiomas.jsx';
import { obtenerIdiomaPreferido, unirIdiomasPorPlataforma } from './idiomas.js';

export function IdiomasDisponibles({ ofertas }) {
  const idGrupo = useId();
  const plataformas = useMemo(() => unirIdiomasPorPlataforma(ofertas), [ofertas]);
  const idiomaPreferido = useMemo(() => obtenerIdiomaPreferido(), []);
  const [plataformaElegidaId, setPlataformaElegidaId] = useState(null);
  const elegida =
    plataformas.find(({ plataforma }) => plataforma.id === plataformaElegidaId) ?? plataformas[0];
  const elegidaSinIdiomas = elegida && !elegida.audios.length && !elegida.subtitulos.length;

  return (
    <SeccionPlegable
      titulo="Idiomas disponibles"
      resumen="Audio y subtítulos de cada plataforma"
      nivelTitulo="h3"
      icono={LanguagesIcon}
      plegableEnEscritorio
    >
      {elegida && (
        <div className="space-y-4">
          <p className="text-sm text-muted">Elegí una plataforma. Tu idioma aparece primero.</p>
          <ChipRadioGroup
            legend="Plataforma"
            legendHidden
            name={`${idGrupo}-plataforma`}
            value={elegida.plataforma.id}
            options={plataformas.map(({ plataforma }) => ({
              value: plataforma.id,
              label: plataforma.nombre,
              leading: <LogoPlataforma plataforma={plataforma} size="small" />,
            }))}
            onChange={setPlataformaElegidaId}
          />
          {elegidaSinIdiomas ? (
            <p className="text-sm text-muted">Idioma no disponible</p>
          ) : (
            <div key={elegida.plataforma.id} className="space-y-4">
              <ListaIdiomas
                titulo="Audio"
                codigos={elegida.audios}
                idiomaPreferido={idiomaPreferido}
              />
              <ListaIdiomas
                titulo="Subtítulos"
                codigos={elegida.subtitulos}
                idiomaPreferido={idiomaPreferido}
              />
            </div>
          )}
        </div>
      )}
    </SeccionPlegable>
  );
}
