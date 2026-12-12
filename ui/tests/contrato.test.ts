import { describe, expect, it } from "vitest";
import { ErrorBody, PlanSalida } from "../src/contrato/api_v1";
import { ReportV1 } from "../src/contrato/report_v1";
import report from "./fixtures/report.json";

// Ejemplo de POST /api/v1/plan de docs/arquitectura/contrato-report-v1.md
const plan = {
  plan_id: "9b1e...",
  elementos: [
    {
      id: "rec-001",
      ruta: "/home/aron/.cache/pip",
      tamano_bytes: 2147483648,
      accion: "mover_a_cuarentena",
      destino: "<cuarentena>/rec-001",
      riesgo: "bajo",
      consecuencias: { procesos_abiertos: [], programas: [] },
    },
  ],
};

describe("ReportV1", () => {
  it("valida el fixture", () => {
    expect(ReportV1.safeParse(report).success).toBe(true);
  });

  it("rechaza schema report@2", () => {
    expect(ReportV1.safeParse({ ...report, schema: "report@2" }).success).toBe(
      false,
    );
  });

  it("acepta ram null con no_disponible.ram", () => {
    const r = { ...report, ram: null, no_disponible: { ram: "no expuesto" } };
    expect(ReportV1.safeParse(r).success).toBe(true);
  });

  it("rechaza ram ausente (campo requerido)", () => {
    const { ram: _ram, ...sinRam } = report;
    expect(ReportV1.safeParse(sinRam).success).toBe(false);
  });
});

describe("api_v1", () => {
  const cuerpo = (codigo: string) => ({
    error: { codigo, mensaje: "x", detalle: {} },
  });

  it("ErrorBody acepta elemento_no_encontrado", () => {
    expect(ErrorBody.safeParse(cuerpo("elemento_no_encontrado")).success).toBe(
      true,
    );
  });

  it("ErrorBody rechaza un código desconocido", () => {
    expect(ErrorBody.safeParse(cuerpo("otro")).success).toBe(false);
  });

  it("PlanSalida valida el ejemplo del contrato", () => {
    expect(PlanSalida.safeParse(plan).success).toBe(true);
  });
});
