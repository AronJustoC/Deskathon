import "@testing-library/jest-dom/vitest";

// jsdom no trae ResizeObserver; recharts (ResponsiveContainer) lo necesita.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
