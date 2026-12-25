export interface Session {
  username: string | null;
  /** In milliseconds. */
  expiresAt: number;
}

/**
 * What a stored token says, or null when it is not a JWT. The app only uses it
 * to decide what to show: the backend is the one that verifies the signature.
 */
export function readSession(token: string): Session | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims: unknown = JSON.parse(atob(payload));
    if (typeof claims !== 'object' || claims === null) return null;
    if (!('exp' in claims) || typeof claims.exp !== 'number') return null;
    const username =
      'sub' in claims && typeof claims.sub === 'string' ? claims.sub : null;
    return { username, expiresAt: claims.exp * 1000 };
  } catch {
    return null;
  }
}
