import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";

// La caché de análisis es de módulo: sin limpiar, un test vería el de otro.
// Import dinámico: uno estático ataría el hook al cliente real antes del vi.mock de cada test.
afterEach(async () => {
  const { limpiarCacheAnalisis } = await import(
    "@/componentes/analisis/useAnalisis"
  );
  limpiarCacheAnalisis();
});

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
