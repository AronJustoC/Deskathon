import { describe, expect, it } from "vitest";
import { formatoBytes, formatoFecha, formatoPorcentaje } from "../src/formato";

describe("formato", () => {
  describe("formatoBytes", () => {
    it("devuelve '—' para null", () => {
      expect(formatoBytes(null)).toBe("—");
    });

    it("devuelve '2 GB' para 2147483648 bytes", () => {
      expect(formatoBytes(2147483648)).toBe("2 GB");
    });

    it("devuelve '600 MB' para 629145600 bytes", () => {
      expect(formatoBytes(629145600)).toBe("600 MB");
    });

    it("devuelve '1.5 GB' para 1610612736 bytes", () => {
      expect(formatoBytes(1610612736)).toBe("1.5 GB");
    });

    it("devuelve '0 MB' para 0 bytes", () => {
      expect(formatoBytes(0)).toBe("0 MB");
    });

    it("devuelve '1 GB' para 1073741824 bytes (límite exacto)", () => {
      expect(formatoBytes(1073741824)).toBe("1 GB");
    });

    it("devuelve '1.1 GB' para 1199999999 bytes (just over 1 GB)", () => {
      expect(formatoBytes(1199999999)).toBe("1.1 GB");
    });
  });

  describe("formatoPorcentaje", () => {
    it("devuelve '50%' para 0.5", () => {
      expect(formatoPorcentaje(0.5)).toBe("50%");
    });

    it("devuelve '100%' para 1", () => {
      expect(formatoPorcentaje(1)).toBe("100%");
    });

    it("devuelve '0%' para 0", () => {
      expect(formatoPorcentaje(0)).toBe("0%");
    });
  });

  describe("formatoFecha", () => {
    it("formatea una fecha ISO en español", () => {
      expect(formatoFecha("2024-01-15T10:30:00Z")).toBeDefined();
    });

    it("usa formato en español (es-ES)", () => {
      const result = formatoFecha("2024-06-15T14:25:00Z");
      expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}/);
    });
  });
});
