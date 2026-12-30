import { randomBytes, scrypt, timingSafeEqual, createHash, randomInt } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64);
  return salt + ':' + hash.toString('hex');
}
export async function passwordMatches(password, stored) {
  if (typeof password !== 'string' || password.length > 256) return false;
  const [salt, expected] = stored.split(':');
  const actual = await derive(password, salt, 64);
  return timingSafeEqual(actual, Buffer.from(expected,'hex'));
}
export const newToken = () => randomBytes(32).toString('hex');
export const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
export const safeEqual = (a,b) => typeof a === 'string' && typeof b === 'string' && timingSafeEqual(Buffer.from(tokenHash(a),'hex'),Buffer.from(tokenHash(b),'hex'));
export function confirmationCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({length:6}, () => chars[randomInt(chars.length)]).join('');
}
