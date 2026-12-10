import { RUTAS } from '../../app/rutas.js';
import { IconButton } from '../../components/ui/IconButton.jsx';
import { IconButtonLink } from '../../components/ui/IconButtonLink.jsx';
import { TOOLTIP_TRIGGER_CLASS_NAME, Tooltip } from '../../components/ui/Tooltip.jsx';
import { BookmarkIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { useSession } from '../../contexts/session/SessionContext.js';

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
        <IconButtonLink variant="outline" to={RUTAS.INICIAR_SESION} aria-label={etiqueta}>
          <BookmarkIcon />
        </IconButtonLink>
        <Tooltip decorative>{etiqueta}</Tooltip>
      </span>
    );
  }

  const etiqueta = etiquetaBoton({ consultando: cargandoSesion || cargando, agregado });

  return (
    <span className={TOOLTIP_TRIGGER_CLASS_NAME}>
      <IconButton
        variant="outline"
        aria-label={etiqueta}
        aria-busy={actualizando || undefined}
        disabled={!estadoCargado || actualizando}
        onClick={onAlternar}
      >
        {actualizando ? (
          <SpinnerIcon />
        ) : (
          <BookmarkIcon className={`size-5 ${agregado ? 'fill-current' : ''}`} />
        )}
      </IconButton>
      <Tooltip decorative>{etiqueta}</Tooltip>
    </span>
  );
}
