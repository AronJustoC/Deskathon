import "@testing-library/jest-dom/vitest";

// jsdom no trae EventSource. App monta useStream; este stub evita el error.
// Los tests de useStream sustituyen este stub con su propio FakeEventSource.
if (typeof globalThis.EventSource === "undefined") {
  class SinStream {
    addEventListener() {}
    removeEventListener() {}
    close() {}
  }
  Object.assign(globalThis, { EventSource: SinStream });
}
