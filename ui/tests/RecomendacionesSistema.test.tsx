import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RecomendacionSistema } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { Recomendaciones } from "../src/zonas/Recomendaciones";

const s = textos.recomendaciones.sistema;

const base = {
  beneficio_texto: "b",
  riesgo: "bajo",
  riesgo_texto: "r",
  reversible: true,
  umbral: 80,
  valor: 95,
} as const;

const cpu: RecomendacionSistema = {
  ...base,
  id: "cpu1",
  tipo: "cpu_sostenida",
  accion: "renice",
  metrica: "cpu_porcentaje_nucleo",
  proceso: { nombre: "ffmpeg", pid: 4242, create_time: null },
  pid_padre: null,
  ventana_s: 300,
};

const zombi: RecomendacionSistema = {
  ...base,
  id: "z1",
  tipo: "proceso_zombi",
  accion: "reiniciar_padre",
  metrica: "procesos_zombi",
  proceso: { nombre: "defunct", pid: 777, create_time: null },
  pid_padre: 123,
  ventana_s: null,
  umbral: 1,
  valor: 2,
};

afterEach(cleanup);

describe("Recomendaciones de sistema", () => {
  it("lista ambos títulos, renice deshabilitado y sin cuarentena", () => {
    render(
      <Recomendaciones
        recomendaciones={[]}
        sistema={[cpu, zombi]}
        onMover={vi.fn()}
      />,
    );
    const lista = screen.getByRole("list");
    expect(within(lista).getByText(s.tipo.cpu_sostenida.titulo)).toBeVisible();
    expect(within(lista).getByText(s.tipo.proceso_zombi.titulo)).toBeVisible();
    const renice = within(lista).getByRole("button", {
      name: new RegExp(s.acciones.renice),
    });
    expect(renice).toBeDisabled();
    expect(renice).toHaveAttribute("aria-disabled", "true");
    expect(renice).toHaveTextContent(textos.nav.proximamente);
    expect(within(lista).getByText(/ffmpeg \(4242\)/)).toBeInTheDocument();
    expect(within(lista).getByText(/durante 5 min/)).toBeInTheDocument();
    expect(within(lista).getByText(/Proceso padre: 123/)).toBeInTheDocument();
    expect(within(lista).getAllByRole("button")).toHaveLength(1);
    expect(lista.textContent?.toLowerCase()).not.toContain("cuarentena");
  });

  it("sin recomendaciones_sistema no hay sección", () => {
    render(
      <Recomendaciones recomendaciones={[]} sistema={null} onMover={vi.fn()} />,
    );
    expect(screen.queryByText(s.tipo.cpu_sostenida.titulo)).toBeNull();
    expect(screen.queryByLabelText("Rendimiento del equipo")).toBeNull();
  });
});
