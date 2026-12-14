import * as smtpIntegration from '../integrations/smtp.integration.js';
import { LOGO_ATTACHMENT } from '../emails/layout.email.js';
import { mailActivacionCuenta } from '../emails/activacionCuenta.email.js';
import { mailCuentaExistente } from '../emails/cuentaExistente.email.js';
import { mailRecuperacionPassword } from '../emails/recuperacionPassword.email.js';
import { mailConfirmacionCambioMail } from '../emails/confirmacionCambioMail.email.js';
import { mailAvisoCambioMail } from '../emails/avisoCambioMail.email.js';
import { mailAvisoDisponibilidad } from '../emails/avisoDisponibilidad.email.js';

export function estaConfigurado() {
  return smtpIntegration.isConfigured();
}

function enviar(destinatario, mail) {
  return smtpIntegration.sendEmail({ to: destinatario, ...mail, attachments: [LOGO_ATTACHMENT] });
}

export function enviarActivacionCuenta(email, enlace) {
  return enviar(email, mailActivacionCuenta({ enlace }));
}

export function enviarAvisoCuentaExistente(email, enlace) {
  return enviar(email, mailCuentaExistente({ enlace }));
}

export function enviarRecuperacionPassword(email, enlace) {
  return enviar(email, mailRecuperacionPassword({ enlace }));
}

export function enviarConfirmacionCambioMail(nuevoEmail, enlace) {
  return enviar(nuevoEmail, mailConfirmacionCambioMail({ enlace }));
}

export function enviarAvisoCambioMail(emailAnterior, nuevoEmail) {
  return enviar(emailAnterior, mailAvisoCambioMail({ nuevoEmail }));
}

export function enviarAvisoDisponibilidad(email, { titulo, plataformas, enlace }) {
  return enviar(email, mailAvisoDisponibilidad({ titulo, plataformas, enlace }));
}
