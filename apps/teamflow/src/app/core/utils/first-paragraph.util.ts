/** The text up to its first blank line. */
export function firstParagraph(text: string): string {
  return text
    .trim()
    .split(/\n\s*\n/)[0]
    .trim();
}
