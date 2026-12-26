const EMAIL = /^\S+@\S+\.\S+$/;

/** Only what is surely wrong. The server checks the rest, and the code proves it. */
export function emailProblem(email: string): string | null {
  return EMAIL.test(email.trim())
    ? null
    : 'Write an email, such as maya@example.com';
}
