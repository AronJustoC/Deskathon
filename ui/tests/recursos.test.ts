import { describe, expect, it } from "vitest";
import { MODULOS_POR_RECURSO, tieneModulo } from "../src/lib/recursos";

describe("módulos por recurso", () => {
  it("Disco incluye recomendaciones y cuarentena", () => {
    expect(MODULOS_POR_RECURSO.disco).toEqual([
      "recomendaciones",
      "cuarentena",
    ]);
  });

  it("Memoria y CPU no montan reglas ni cuarentena: solo el análisis con IA actúa", () => {
    for (const r of ["ram", "cpu"] as const) {
      expect(MODULOS_POR_RECURSO[r]).toEqual([]);
      expect(tieneModulo(r, "cuarentena")).toBe(false);
      expect(tieneModulo(r, "recomendaciones")).toBe(false);
    }
  });
});
