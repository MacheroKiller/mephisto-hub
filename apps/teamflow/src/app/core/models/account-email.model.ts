export interface AccountEmail {
  /** The confirmed one, which recovers the password. */
  email: string | null;
  /** The one that waits for its code. */
  pendingEmail: string | null;
  /** Whether this server sends emails. */
  available: boolean;
}
