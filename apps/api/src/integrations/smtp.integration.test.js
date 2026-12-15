import { describe, it, expect, vi, beforeEach } from 'vitest';
import nodemailer from 'nodemailer';
import { ExternalServiceError, RateLimitError } from '../errors/index.js';
import { isConfigured, sendEmail } from './smtp.integration.js';

const sendMail = vi.fn();

vi.mock('nodemailer', () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }));

vi.mock('../config/env.config.js', () => ({
  env: {
    NODE_ENV: 'production',
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: 465,
    SMTP_USER: 'streamly@gmail.com',
    SMTP_PASSWORD: 'clave-de-aplicacion',
    MAIL_FROM: 'Streamly <streamly@gmail.com>',
  },
}));

const MAIL = { to: 'ana@mail.com', subject: 'Asunto', html: '<p>Hola</p>', text: 'Hola' };

beforeEach(() => {
  sendMail.mockReset();
});

describe('sendEmail', () => {
  it('manda el mail desde MAIL_FROM por una conexión segura', async () => {
    sendMail.mockResolvedValue({});

    await sendEmail(MAIL);

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        requireTLS: true,
      }),
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ ...MAIL, from: 'Streamly <streamly@gmail.com>' }),
    );
  });

  it('lanza ExternalServiceError si el envío falla', async () => {
    sendMail.mockRejectedValue(new Error('Invalid login'));

    await expect(sendEmail(MAIL)).rejects.toBeInstanceOf(ExternalServiceError);
  });

  it.each([
    [
      'la cuota diaria',
      { responseCode: 550, response: '550 5.4.5 Daily user sending limit exceeded' },
    ],
    ['demasiados envíos seguidos', { responseCode: 421, response: '421 4.7.0 Try again later' }],
  ])('lanza RateLimitError si Gmail rechaza por %s', async (_caso, datos) => {
    sendMail.mockRejectedValue(Object.assign(new Error('Rechazado'), datos));

    await expect(sendEmail(MAIL)).rejects.toBeInstanceOf(RateLimitError);
  });
});

describe('isConfigured', () => {
  it('es verdadero con el servidor, la cuenta y el remitente configurados', () => {
    expect(isConfigured()).toBe(true);
  });
});
