export type TokenScope = 'READ' | 'READ_WRITE';

/** A personal token without its value, which nobody can read again. */
export interface PersonalToken {
  id: number;
  name: string;
  /** Its start and end, to tell it apart. */
  hint: string;
  scope: TokenScope;
  createdAt: string;
  expiresAt: string;
  /** Null when it was never used. */
  lastUsedAt: string | null;
}

export interface NewToken {
  name: string;
  scope: TokenScope;
  expiresInDays: number;
}

/** The only answer that brings the whole token. */
export interface CreatedToken {
  token: string;
  details: PersonalToken;
}
