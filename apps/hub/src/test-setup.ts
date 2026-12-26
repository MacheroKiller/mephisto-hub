// Node 25 and later define their own `localStorage`, empty unless it is started
// with a file, and it hides the one jsdom creates. Put jsdom's back.
interface TestGlobal {
  jsdom?: { window: Window };
}

const { jsdom } = globalThis as TestGlobal;

if (jsdom && !globalThis.localStorage) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: jsdom.window.localStorage,
  });
}

// jsdom has no media queries. A test that needs one changes this mock.
Object.defineProperty(globalThis, 'matchMedia', {
  configurable: true,
  writable: true,
  value: () => ({ matches: false }),
});
