// Preload for check-nostorage.js: // Simulates a browser that blocks site data: touching localStorage / sessionStorage throws.
for (const k of ['localStorage', 'sessionStorage']) {
  Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
}
