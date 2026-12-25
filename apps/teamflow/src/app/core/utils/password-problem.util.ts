const MIN_CHARACTERS = 10;
// The server cannot read any further.
const MAX_BYTES = 72;

/** What is wrong with a new password. The server also rejects the common ones. */
export function passwordProblem(password: string): string | null {
  if ([...password].length < MIN_CHARACTERS) {
    return `Use ${MIN_CHARACTERS} characters or more`;
  }
  return new TextEncoder().encode(password).length > MAX_BYTES
    ? `Use ${MAX_BYTES} characters at most`
    : null;
}
