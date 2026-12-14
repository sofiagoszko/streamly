import { APP_NAME } from '@buscador/shared/constants';
import { renderEmail } from './layout.email.js';

export function mailCuentaExistente({ enlace }) {
  return {
    subject: `Ya tenés una cuenta de ${APP_NAME}`,
    ...renderEmail({
      preheader: 'Tu mail ya tiene una cuenta activa.',
      titulo: 'Ya tenés una cuenta',
      parrafos: [
        `Alguien intentó crear una cuenta de ${APP_NAME} con este mail, pero ya tenés una activa.`,
        'Iniciá sesión con tu contraseña. Si no te la acordás, podés elegir una nueva desde «¿Olvidaste tu contraseña?».',
      ],
      accion: { texto: 'Iniciar sesión', url: enlace },
      nota: 'Si no fuiste vos, ignorá este mail: tu cuenta no cambia.',
    }),
  };
}
