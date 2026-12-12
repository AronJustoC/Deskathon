import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// jsdom no trae ResizeObserver; recharts (ResponsiveContainer) lo necesita.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom no trae EventSource; stub inerte por defecto (cada test puede sustituirlo).
if (!("EventSource" in globalThis)) {
  vi.stubGlobal(
    "EventSource",
    class {
      addEventListener() {}
      close() {}
    },
  );
}
