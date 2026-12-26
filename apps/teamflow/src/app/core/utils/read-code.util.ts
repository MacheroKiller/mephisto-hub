/** The 6 digits of an email, also when they are pasted with spaces. Else null. */
export function readCode(written: string): string | null {
  const digits = written.replace(/[\s-]/g, '');
  return /^\d{6}$/.test(digits) ? digits : null;
}
