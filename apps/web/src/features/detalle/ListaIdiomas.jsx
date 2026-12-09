import { useId, useMemo } from 'react';
import { Chip } from '../../components/ui/Chip.jsx';
import { TextButton } from '../../components/ui/TextButton.jsx';
import { CheckIcon, ChevronDownIcon } from '../../components/ui/icons.jsx';
import { useCollapsibleList } from '../../hooks/useCollapsibleList.js';
import { MAX_IDIOMAS_VISIBLES } from './detalle.constants.js';
import { formatearCantidadIdiomas, ordenarIdiomas } from './idiomas.js';

export function ListaIdiomas({ titulo, codigos, idiomaPreferido }) {
  const id = useId();
  const idiomas = useMemo(
    () => ordenarIdiomas(codigos, idiomaPreferido),
    [codigos, idiomaPreferido],
  );
  const { visibleItems, hiddenCount, expanded, toggle } = useCollapsibleList(
    idiomas,
    MAX_IDIOMAS_VISIBLES,
  );
  const idTitulo = `${id}-titulo`;
  const idLista = `${id}-lista`;

  return (
    <section aria-labelledby={idTitulo} className="space-y-2">
      <h4 id={idTitulo} className="flex items-baseline gap-2 text-sm font-semibold text-foreground">
        {titulo}
        <span className="font-mono text-xs font-normal text-muted">
          {formatearCantidadIdiomas(idiomas.length)}
        </span>
      </h4>

      {idiomas.length === 0 ? (
        <p className="text-sm text-muted">No disponible</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <ul id={idLista} aria-labelledby={idTitulo} className="flex flex-wrap gap-2">
            {visibleItems.map(({ codigo, nombre, esPreferido }) => (
              <li key={codigo}>
                <Chip size="md" variant={esPreferido ? 'filled' : 'outline'}>
                  {esPreferido && <CheckIcon className="size-4" />}
                  {nombre}
                  {esPreferido && <span className="sr-only"> (tu idioma)</span>}
                </Chip>
              </li>
            ))}
          </ul>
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
      )}
    </section>
  );
}
