import { useId, useState } from 'react';
import { ChevronDownIcon } from './icons.jsx';
import { IconBadge } from './IconBadge.jsx';
import { FOCUS_RING_CLASS_NAME } from './focusRing.js';
import { CARD_CLASS_NAME } from './surface.js';

const VARIANTES = {
  tarjeta: {
    seccion: '',
    boton: `px-4.5 py-4 ${CARD_CLASS_NAME}`,
    contenidoAbierto: 'mt-3',
  },
  divisor: {
    seccion: 'border-t border-border',
    boton: 'rounded-sm py-5',
    contenidoAbierto: 'pb-6',
  },
};

function claseTitulo(variante, icono) {
  if (variante === 'divisor') {
    return 'text-xl font-bold sm:text-2xl';
  }
  return icono ? 'font-sans text-base font-semibold' : 'text-xl font-bold';
}

export function SeccionPlegable({
  titulo,
  resumen,
  descripcion,
  nivelTitulo: NivelTitulo = 'h2',
  plegableEnEscritorio = false,
  cargaDiferida = false,
  variante = 'tarjeta',
  icono,
  className = '',
  children,
}) {
  const [abierta, setAbierta] = useState(false);
  const [yaAbierta, setYaAbierta] = useState(false);
  const contenidoId = useId();
  const montarContenido = !cargaDiferida || yaAbierta || !plegableEnEscritorio;
  const estilos = VARIANTES[variante];

  function alternar() {
    setAbierta((actual) => !actual);
    setYaAbierta(true);
  }

  return (
    <section className={`${estilos.seccion} ${className}`}>
      <NivelTitulo className={plegableEnEscritorio ? undefined : 'lg:hidden'}>
        <button
          type="button"
          aria-expanded={abierta}
          aria-controls={contenidoId}
          onClick={alternar}
          className={`flex w-full cursor-pointer items-center gap-3 text-left ${estilos.boton} ${FOCUS_RING_CLASS_NAME}`}
        >
          {icono && <IconBadge icon={icono} size="sm" />}
          <span className="flex-1">
            <span className={`block ${claseTitulo(variante, icono)}`}>{titulo}</span>
            <span className="block font-sans text-sm text-muted">{resumen}</span>
          </span>
          <ChevronDownIcon
            className={`size-5 text-muted transition-transform duration-150 ${abierta ? 'rotate-180' : ''}`}
          />
        </button>
      </NivelTitulo>

      {!plegableEnEscritorio && (
        <header className="hidden space-y-1 lg:block">
          <NivelTitulo className="text-2xl font-bold">{titulo}</NivelTitulo>
          {descripcion && <p className="text-muted">{descripcion}</p>}
        </header>
      )}

      <div
        id={contenidoId}
        className={`${abierta ? estilos.contenidoAbierto : 'hidden'}${plegableEnEscritorio ? '' : ' lg:mt-4 lg:block'}`}
      >
        {montarContenido && children}
      </div>
    </section>
  );
}
