/** An unsigned JWT for the tests; the app only reads its expiration. */
export function testToken(secondsLeft: number, sub = 'alice'): string {
  const exp = Math.floor(Date.now() / 1000) + secondsLeft;
  return `header.${btoa(JSON.stringify({ sub, exp }))}.signature`;
}
