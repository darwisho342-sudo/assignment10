import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';

export const passwordLengthMessage = 'Password must be at least 8 characters and at most 72 UTF-8 bytes';

export function fitsBcrypt(password) {
  return Buffer.byteLength(password, 'utf8') <= 72;
}

export function validPassword(password) {
  return typeof password === 'string' && fitsBcrypt(password) && [...password].length >= 8;
}

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function makeDummyHash() {
  return hashPassword(randomBytes(32).toString('hex'));
}
