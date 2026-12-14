import { useEffect } from 'react';
import { useSession } from '../../contexts/session/SessionContext.js';
import { LINK_ACTION_STATUS, useLinkAction } from '../../hooks/useLinkAction.js';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { AlertIcon, CheckIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { RUTAS, SECCIONES_CUENTA, rutaSeccionCuenta } from '../../app/rutas.js';
import { EnlaceVencido } from '../auth/EnlaceVencido.jsx';
import { TarjetaAuth } from '../auth/TarjetaAuth.jsx';
import { confirmarCambioMail } from './cuenta.api.js';

export function PaginaConfirmarMail() {
  const { user, reloadSession } = useSession();
  const { status, data, error } = useLinkAction(confirmarCambioMail);

  useEffect(() => {
    if (status === LINK_ACTION_STATUS.SUCCESS) {
      reloadSession();
    }
  }, [status, reloadSession]);

  const irACuenta = (
    <ButtonLink to={rutaSeccionCuenta(SECCIONES_CUENTA.MAIL)}>Ir a mi cuenta</ButtonLink>
  );

  switch (status) {
    case LINK_ACTION_STATUS.SUCCESS:
      return (
        <TarjetaAuth
          role="status"
          icono={CheckIcon}
          titulo="Tu mail se actualizó"
          descripcion={
            <>
              Desde ahora iniciás sesión con{' '}
              <strong className="text-foreground">{data.email}</strong>. Le avisamos del cambio a tu
              mail anterior.
            </>
          }
        >
          {user ? (
            <ButtonLink to={RUTAS.PERFIL}>Ir a mi perfil</ButtonLink>
          ) : (
            <ButtonLink to={RUTAS.INICIAR_SESION}>Iniciar sesión</ButtonLink>
          )}
        </TarjetaAuth>
      );
    case LINK_ACTION_STATUS.INVALID_LINK:
      return (
        <EnlaceVencido
          descripcion="Tu mail no cambió: pedí el cambio de nuevo desde tu cuenta."
          accion={irACuenta}
          pie={null}
        />
      );
    case LINK_ACTION_STATUS.ERROR:
      return (
        <TarjetaAuth
          role="status"
          icono={AlertIcon}
          titulo="No pudimos confirmar tu mail"
          descripcion={error.message}
        >
          {irACuenta}
        </TarjetaAuth>
      );
    default:
      return <TarjetaAuth role="status" icono={SpinnerIcon} titulo="Confirmando tu nuevo mail…" />;
  }
}
