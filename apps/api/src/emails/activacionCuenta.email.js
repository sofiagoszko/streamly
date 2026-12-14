import { APP_NAME, MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { renderEmail } from './layout.email.js';

export function mailActivacionCuenta({ enlace }) {
  return {
    subject: `Activá tu cuenta de ${APP_NAME}`,
    ...renderEmail({
      preheader: 'Elegí tu contraseña y tu cuenta queda lista.',
      titulo: 'Activá tu cuenta',
      parrafos: [
        `Gracias por registrarte en ${APP_NAME}.`,
        'Tocá el botón para elegir tu contraseña y activar tu cuenta.',
      ],
      accion: { texto: 'Elegir contraseña', url: enlace },
      nota: `El enlace vence a los ${MINUTOS_VENCIMIENTO_ENLACE} minutos y se puede usar una sola vez. Si no creaste una cuenta, ignorá este mail.`,
    }),
  };
}
