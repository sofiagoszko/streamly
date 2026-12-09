import { Link } from 'react-router';
import { RUTAS } from '../../app/rutas.js';
import { FOCUS_RING_CLASS_NAME } from '../../components/ui/focusRing.js';
import { TOOLTIP_TRIGGER_CLASS_NAME, Tooltip } from '../../components/ui/Tooltip.jsx';
import { BookmarkIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { useSession } from '../../contexts/session/SessionContext.js';

const BOTON_CLASS_NAME = `inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-current text-primary transition-colors duration-150 hover:bg-chip disabled:cursor-default disabled:opacity-60 dark:text-foreground ${FOCUS_RING_CLASS_NAME}`;

function etiquetaBoton({ consultando, agregado }) {
  if (consultando) {
    return 'Consultando tu watchlist…';
  }
  return agregado ? 'Quitar de mi watchlist' : 'Agregar a mi watchlist';
}

export function BotonWatchlist({ agregado, estadoCargado, cargando, actualizando, onAlternar }) {
  const { user, loading: cargandoSesion } = useSession();

  if (!cargandoSesion && !user) {
    const etiqueta = 'Iniciá sesión para guardar este título';
    return (
      <span className={TOOLTIP_TRIGGER_CLASS_NAME}>
        <Link to={RUTAS.INICIAR_SESION} aria-label={etiqueta} className={BOTON_CLASS_NAME}>
          <BookmarkIcon />
        </Link>
        <Tooltip decorative>{etiqueta}</Tooltip>
      </span>
    );
  }

  const etiqueta = etiquetaBoton({ consultando: cargandoSesion || cargando, agregado });

  return (
    <span className={TOOLTIP_TRIGGER_CLASS_NAME}>
      <button
        type="button"
        aria-label={etiqueta}
        aria-busy={actualizando || undefined}
        disabled={!estadoCargado || actualizando}
        onClick={onAlternar}
        className={BOTON_CLASS_NAME}
      >
        {actualizando ? (
          <SpinnerIcon />
        ) : (
          <BookmarkIcon className={`size-5 ${agregado ? 'fill-current' : ''}`} />
        )}
      </button>
      <Tooltip decorative>{etiqueta}</Tooltip>
    </span>
  );
}
