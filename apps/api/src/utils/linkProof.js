import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { env } from '../config/env.config.js';

const KEY = Buffer.from(hkdfSync('sha256', env.SUPABASE_SECRET_KEY, '', 'link-proof', 32));
const PROOF_PATTERN = /^(\d+)\.([\w-]+)$/;

function sign(userId, expiresAt) {
  return createHmac('sha256', KEY).update(`${userId}.${expiresAt}`).digest();
}

/** Prueba de que el usuario abrió un enlace de un mail: una sesión común no la tiene. */
export function createLinkProof(userId) {
  const expiresAt = Date.now() + MINUTOS_VENCIMIENTO_ENLACE * 60_000;
  return `${expiresAt}.${sign(userId, expiresAt).toString('base64url')}`;
}

export function isValidLinkProof(proof, userId) {
  const [, expiresAt, signature] = PROOF_PATTERN.exec(proof ?? '') ?? [];
  if (!signature || Number(expiresAt) <= Date.now()) {
    return false;
  }
  const expected = sign(userId, expiresAt);
  const received = Buffer.from(signature, 'base64url');
  return received.length === expected.length && timingSafeEqual(received, expected);
}
