import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../contexts/session/SessionContext.js';
import { useLinkToken } from '../../hooks/useLinkToken.js';
import { API_ERROR_CODES } from '../../services/api.service.js';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { AlertIcon, CheckIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { RUTAS, SECCIONES_CUENTA, rutaSeccionCuenta } from '../../app/rutas.js';
import { EnlaceVencido } from '../auth/EnlaceVencido.jsx';
import { TarjetaAuth } from '../auth/TarjetaAuth.jsx';
import { confirmarCambioMail } from './cuenta.api.js';

const ESTADOS = Object.freeze({
  CONFIRMANDO: 'confirmando',
  CONFIRMADO: 'confirmado',
  ENLACE_INVALIDO: 'enlaceInvalido',
  ERROR: 'error',
});

export function PaginaConfirmarMail() {
  const token = useLinkToken();
  const { user, reloadSession } = useSession();
  const [estado, setEstado] = useState(token ? ESTADOS.CONFIRMANDO : ESTADOS.ENLACE_INVALIDO);
  const [email, setEmail] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const confirmacionPedida = useRef(false);

  useEffect(() => {
    if (!token || confirmacionPedida.current) {
      return;
    }
    confirmacionPedida.current = true;
    confirmarCambioMail(token)
      .then((data) => {
        setEmail(data.email);
        setEstado(ESTADOS.CONFIRMADO);
        reloadSession();
      })
      .catch((error) => {
        setMensajeError(error.message);
        setEstado(
          error.code === API_ERROR_CODES.INVALID_LINK ? ESTADOS.ENLACE_INVALIDO : ESTADOS.ERROR,
        );
      });
  }, [token, reloadSession]);

  const irACuenta = (
    <ButtonLink to={rutaSeccionCuenta(SECCIONES_CUENTA.MAIL)}>Ir a mi cuenta</ButtonLink>
  );

  switch (estado) {
    case ESTADOS.CONFIRMADO:
      return (
        <TarjetaAuth
          role="status"
          icono={CheckIcon}
          titulo="Tu mail se actualizó"
          descripcion={
            <>
              Desde ahora iniciás sesión con <strong className="text-foreground">{email}</strong>.
              Le avisamos del cambio a tu mail anterior.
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
    case ESTADOS.ENLACE_INVALIDO:
      return (
        <EnlaceVencido
          descripcion="Tu mail no cambió: pedí el cambio de nuevo desde tu cuenta."
          accion={irACuenta}
          pie={null}
        />
      );
    case ESTADOS.ERROR:
      return (
        <TarjetaAuth
          role="status"
          icono={AlertIcon}
          titulo="No pudimos confirmar tu mail"
          descripcion={mensajeError}
        >
          {irACuenta}
        </TarjetaAuth>
      );
    default:
      return <TarjetaAuth role="status" icono={SpinnerIcon} titulo="Confirmando tu nuevo mail…" />;
  }
}
