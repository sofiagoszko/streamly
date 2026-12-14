import { APP_NAME, MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { renderEmail } from './layout.email.js';

export function mailActivacionCuenta({ enlace }) {
  return {
    subject: `Activá tu cuenta de ${APP_NAME}`,
    ...renderEmail({
      preheader: 'Un paso más y tu cuenta queda lista.',
      titulo: 'Activá tu cuenta',
      parrafos: [
        `Gracias por registrarte en ${APP_NAME}.`,
        'Tocá el botón para activar tu cuenta. Hasta que la actives, no vas a poder iniciar sesión.',
      ],
      accion: { texto: 'Activar cuenta', url: enlace },
      nota: `El enlace vence a los ${MINUTOS_VENCIMIENTO_ENLACE} minutos y se puede usar una sola vez. Si no creaste una cuenta, ignorá este mail.`,
    }),
  };
}
