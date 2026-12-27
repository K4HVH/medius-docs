import '@testing-library/jest-dom/vitest';

// jsdom lays nothing out and has no scrollIntoView; pages call it to bring an anchor into view.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};

// jsdom has no Worker, and the dashboard's keepalive runs off one.
globalThis.Worker ??= class {
  onmessage = null;
  terminate() {}
} as unknown as typeof Worker;
