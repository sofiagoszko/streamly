import { useMemo } from 'react';
import { SeccionPlegable } from '../../components/ui/SeccionPlegable.jsx';
import { combinarEquipoYReparto } from './reparto.js';

export function RepartoEquipo({ equipo, reparto }) {
  const integrantes = useMemo(() => combinarEquipoYReparto({ equipo, reparto }), [equipo, reparto]);

  if (integrantes.length === 0) {
    return null;
  }

  return (
    <SeccionPlegable
      titulo="Reparto y equipo"
      resumen="Dirección y reparto principal"
      variante="divisor"
      plegableEnEscritorio
    >
      <ul aria-label="Reparto y equipo" className="grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-4">
        {integrantes.map(({ clave, nombre, rol }) => (
          <li key={clave} className="min-w-0">
            <p className="truncate font-semibold text-foreground">{nombre}</p>
            <p className="line-clamp-2 text-sm text-muted">{rol}</p>
          </li>
        ))}
      </ul>
    </SeccionPlegable>
  );
}
