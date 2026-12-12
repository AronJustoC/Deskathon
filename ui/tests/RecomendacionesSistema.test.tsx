import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorApi, renice as reniceReal } from "../src/api/cliente";
import type { RecomendacionSistema } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { Recomendaciones } from "../src/zonas/Recomendaciones";

vi.mock("../src/api/cliente", async (original) => ({
  ...(await original<typeof import("../src/api/cliente")>()),
  renice: vi.fn(),
}));
const renice = vi.mocked(reniceReal);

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
  ventana_s: null,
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
        recurso="cpu"
        recomendaciones={[]}
        sistema={[cpu, zombi]}
        onMover={vi.fn()}
      />,
    );
    const lista = screen.getByRole("list");
    expect(within(lista).getByText(s.tipo.cpu_sostenida.titulo)).toBeVisible();
    expect(within(lista).getByText(s.tipo.proceso_zombi.titulo)).toBeVisible();
    const boton = within(lista).getByRole("button", {
      name: new RegExp(s.acciones.renice),
    });
    expect(boton).toBeEnabled();
    expect(boton).not.toHaveTextContent(textos.nav.proximamente);
    expect(within(lista).getByText(/ffmpeg \(4242\)/)).toBeInTheDocument();
    expect(within(lista).queryByText(/durante/)).toBeNull();
    expect(within(lista).getByText(/Proceso padre: 123/)).toBeInTheDocument();
    expect(within(lista).getAllByRole("button")).toHaveLength(1);
    expect(lista.textContent?.toLowerCase()).not.toContain("cuarentena");
  });

  it("un clic llama a renice, muestra aplicando y luego aplicado con el nice", async () => {
    let resolver!: (v: unknown) => void;
    renice.mockReturnValueOnce(new Promise((r) => (resolver = r)));
    render(
      <Recomendaciones
        recurso="cpu"
        recomendaciones={[]}
        sistema={[cpu]}
        onMover={vi.fn()}
      />,
    );
    const boton = screen.getByRole("button", {
      name: new RegExp(s.acciones.renice),
    });
    fireEvent.click(boton);
    expect(renice).toHaveBeenCalledExactlyOnceWith("cpu1");
    expect(await screen.findByText("Aplicando…")).toBeVisible();
    expect(boton).toBeDisabled();
    resolver({
      id_recomendacion: "cpu1",
      pid: 4242,
      nice_anterior: 0,
      nice_nuevo: 10,
    });
    expect(
      await screen.findByText("Prioridad bajada (nice 0 → 10)"),
    ).toBeVisible();
  });

  it("si falla muestra el error en texto y permite reintentar", async () => {
    renice.mockRejectedValueOnce(new ErrorApi("proceso_cambiado", 409));
    render(
      <Recomendaciones
        recurso="cpu"
        recomendaciones={[]}
        sistema={[cpu]}
        onMover={vi.fn()}
      />,
    );
    const boton = screen.getByRole("button", {
      name: new RegExp(s.acciones.renice),
    });
    fireEvent.click(boton);
    expect(
      await screen.findByText(
        `No se pudo bajar la prioridad: ${textos.errores.proceso_cambiado}`,
      ),
    ).toBeVisible();
    expect(boton).toBeEnabled();
  });

  it("sin recomendaciones_sistema no hay sección", () => {
    render(
      <Recomendaciones
        recurso="cpu"
        recomendaciones={[]}
        sistema={null}
        onMover={vi.fn()}
      />,
    );
    expect(screen.queryByText(s.tipo.cpu_sostenida.titulo)).toBeNull();
    expect(screen.queryByLabelText("Rendimiento del equipo")).toBeNull();
  });
});
