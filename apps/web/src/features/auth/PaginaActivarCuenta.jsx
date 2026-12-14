import { LINK_ACTION_STATUS, useLinkAction } from '../../hooks/useLinkAction.js';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { AlertIcon, CheckIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { RUTAS } from '../../app/rutas.js';
import { EnlaceVencido } from './EnlaceVencido.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';
import { activarCuenta } from './auth.api.js';

export function PaginaActivarCuenta() {
  const { status, error } = useLinkAction(activarCuenta);

  const iniciarSesion = <ButtonLink to={RUTAS.INICIAR_SESION}>Iniciar sesión</ButtonLink>;

  switch (status) {
    case LINK_ACTION_STATUS.SUCCESS:
      return (
        <TarjetaAuth
          role="status"
          icono={CheckIcon}
          titulo="¡Cuenta activada!"
          descripcion="Ya podés iniciar sesión :D"
        >
          {iniciarSesion}
        </TarjetaAuth>
      );
    case LINK_ACTION_STATUS.INVALID_LINK:
      return (
        <EnlaceVencido
          descripcion="Si ya activaste tu cuenta, iniciá sesión. Si no, registrate de nuevo para recibir otro enlace."
          accion={<ButtonLink to={RUTAS.REGISTRO}>Registrarme de nuevo</ButtonLink>}
        />
      );
    case LINK_ACTION_STATUS.ERROR:
      return (
        <TarjetaAuth
          role="status"
          icono={AlertIcon}
          titulo="No pudimos activar tu cuenta"
          descripcion={error.message}
        >
          {iniciarSesion}
        </TarjetaAuth>
      );
    default:
      return <TarjetaAuth role="status" icono={SpinnerIcon} titulo="Activando tu cuenta…" />;
  }
}
