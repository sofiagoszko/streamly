import nodemailer from 'nodemailer';
import { env } from '../config/env.config.js';
import { SMTP_CONFIG } from '../config/mail.config.js';
import { ExternalServiceError, RateLimitError } from '../errors/index.js';

const SERVICIO = 'el servicio de mails';

let transporter;

export function isConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.MAIL_FROM);
}

function obtenerTransporter() {
  if (!isConfigured()) {
    throw new ExternalServiceError(
      SERVICIO,
      new Error('Falta configurar SMTP_HOST, SMTP_USER, SMTP_PASSWORD o MAIL_FROM'),
    );
  }

  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === SMTP_CONFIG.PUERTO_SEGURO,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: SMTP_CONFIG.TIMEOUT_MS,
    greetingTimeout: SMTP_CONFIG.TIMEOUT_MS,
    socketTimeout: SMTP_CONFIG.TIMEOUT_MS,
  });
  return transporter;
}

function esLimiteDeEnvio(error) {
  return (
    SMTP_CONFIG.CODIGOS_LIMITE.includes(error?.responseCode) ||
    SMTP_CONFIG.PATRON_CUOTA.test(error?.response ?? '')
  );
}

export async function sendEmail({ to, subject, html, text, attachments }) {
  const transport = obtenerTransporter();
  try {
    await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, text, attachments });
  } catch (error) {
    if (esLimiteDeEnvio(error)) {
      throw new RateLimitError(error);
    }
    throw new ExternalServiceError(SERVICIO, error);
  }
}
