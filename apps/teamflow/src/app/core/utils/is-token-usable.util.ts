import { readSession } from './read-session.util';

/** Whether a stored token is a JWT that has not expired. */
export function isTokenUsable(token: string, now = Date.now()): boolean {
  const session = readSession(token);
  return session !== null && session.expiresAt > now;
}
