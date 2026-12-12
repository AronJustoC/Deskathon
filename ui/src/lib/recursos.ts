// Fuente única de color por recurso. Hex porque SVG (stroke/fill) no resuelve var().
export const RECURSO = {
  memoria: "#2563EB",
  procesador: "#15803D",
  disco: "#B45309",
  otros: "#C2410C",
} as const

export type Recurso = keyof typeof RECURSO
