import type { Recurso } from "@/lib/recursos";

// Hex porque SVG no resuelve var() en fill/stroke.
// Tonos sobrios y sólidos, sin gradientes (referencia: azul acero, lavanda, arena).
export const COLOR: Record<Recurso, string> = {
  ram: "#4A7BB7",
  cpu: "#7A68C2",
  disco: "#C98A4B",
};
export const COLOR_ANTERIOR: Record<Recurso, string> = {
  ram: "#B8CFE3",
  cpu: "#CFC7EE",
  disco: "#E9D3B0",
};
// Fondo de la tarjeta de cada recurso cuando no está activa.
export const FONDO_RECURSO: Record<Recurso, string> = {
  ram: "#E7F0F7",
  cpu: "#ECEAF8",
  disco: "#F5EEE2",
};
export const PISTA = "#EEEDF4";
export const TINTA = "#1F1F2E";
