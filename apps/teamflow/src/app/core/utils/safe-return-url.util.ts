/**
 * The path to open after the login. `returnUrl` comes from the address bar, so
 * anything that is not a path of this app becomes the home page.
 */
export function safeReturnUrl(value: string | null): string {
  if (!value?.startsWith('/')) return '/';

  try {
    // The parser reads `//host` and `/\host` as another site, as a browser does.
    const url = new URL(value, location.origin);
    const isInternal = url.origin === location.origin;
    // Going back to the login would leave the user where they were.
    if (!isInternal || url.pathname === '/login') return '/';
    decodeURI(url.pathname);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}
