import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { ErrorApi, ErrorRed } from "../src/api/cliente";
import { textos } from "../src/textos/es";
import report from "./fixtures/report.json";

const api = vi.hoisted(() => ({
  obtenerSnapshot: vi.fn(),
  obtenerCuarentena: vi.fn(),
  crearPlan: vi.fn(),
  aplicarPlan: vi.fn(),
  restaurar: vi.fn(),
}));

vi.mock("@/api/cliente", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/api/cliente")>();
  return { ...original, ...api };
});

const informe = report;
const cuarentenaVacia = { bytes_en_cuarentena: 0, elementos: [] };
const plan = {
  plan_id: "plan-123",
  elementos: [
    {
      id: "rec-001",
      ruta: "/home/demo/.cache/demo",
      tamano_bytes: 2147483648,
      accion: "mover_a_cuarentena" as const,
      destino: "<cuarentena>/rec-001",
      riesgo: "bajo" as const,
      consecuencias: { procesos_abiertos: [], programas: [] },
    },
  ],
};

const orden: string[] = [];
class FakeEventSource {
  static instancias: FakeEventSource[] = [];
  listeners = new Map<string, Set<(event: Event) => void>>();
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();

  constructor(public url: string) {
    orden.push("stream");
    FakeEventSource.instancias.push(this);
  }

  addEventListener(tipo: string, listener: (event: Event) => void) {
    if (!this.listeners.has(tipo)) this.listeners.set(tipo, new Set());
    this.listeners.get(tipo)?.add(listener);
  }

  removeEventListener(tipo: string, listener: (event: Event) => void) {
    this.listeners.get(tipo)?.delete(listener);
  }

  emitir(data: unknown) {
    for (const listener of this.listeners.get("snapshot") ?? []) {
      listener(new MessageEvent("snapshot", { data: JSON.stringify(data) }));
    }
  }
}

beforeEach(() => {
  orden.length = 0;
  FakeEventSource.instancias = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
  api.obtenerSnapshot.mockImplementation(async () => {
    orden.push("snapshot");
    return informe;
  });
  api.obtenerCuarentena.mockImplementation(async () => {
    orden.push("quarantine");
    return cuarentenaVacia;
  });
  api.crearPlan.mockResolvedValue(plan);
  api.aplicarPlan.mockResolvedValue({ plan_id: "plan-123", resultados: [] });
  api.restaurar.mockResolvedValue({
    id_cuarentena: "q-001",
    ruta_restaurada: "/home/demo/Downloads/demo.deb",
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function ultimoStream() {
  return FakeEventSource.instancias.at(-1) as FakeEventSource;
}

describe("App", () => {
  it("carga snapshot antes del stream y actualiza el estado vivo sin perder recomendaciones", async () => {
    render(<App />);
    await screen.findByText("firefox");
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    // Las recomendaciones de archivos son de disco: hay que elegir ese recurso.
    await userEvent.click(screen.getByRole("radio", { name: /Disco/ }));

    expect(orden.indexOf("snapshot")).toBeLessThan(orden.indexOf("stream"));
    expect(
      screen.getByText(informe.recomendaciones[0].beneficio_texto),
    ).toBeInTheDocument();
    expect(FakeEventSource.instancias[0].url).toBe("/api/v1/stream");

    const actualizado = {
      ...informe,
      report_id: "b1c4e7d2-5b36-4f18-8c9a-0d3e2f1b4a67",
      cpu: { ...informe.cpu, porcentaje: 71 },
    };
    act(() => ultimoStream().emitir(actualizado));

    expect(screen.getByText("71%")).toBeInTheDocument();
    expect(
      screen.getByText(informe.recomendaciones[0].beneficio_texto),
    ).toBeInTheDocument();
  });

  it("tras aplicar actualiza snapshot y cuarentena y muestra el total antes y después", async () => {
    const user = userEvent.setup();
    api.obtenerCuarentena
      .mockResolvedValueOnce(cuarentenaVacia)
      .mockResolvedValueOnce({
        bytes_en_cuarentena: 2147483648,
        elementos: [],
      });
    render(<App />);
    await screen.findByText("firefox");
    await user.click(screen.getByRole("radio", { name: /Disco/ }));
    await screen.findByText(informe.recomendaciones[0].beneficio_texto);
    await user.click(
      screen.getByRole("checkbox", {
        name: informe.recomendaciones[0].beneficio_texto,
      }),
    );
    await user.click(
      screen.getByRole("button", {
        name: textos.recomendaciones.mover_a_cuarentena,
      }),
    );
    await screen.findByText(plan.elementos[0].ruta);
    await user.click(
      screen.getByRole("button", { name: textos.aprobacion.confirmar }),
    );

    expect(
      await screen.findByText("En cuarentena: 0 MB → 2 GB", { exact: false }),
    ).toBeInTheDocument();
    expect(api.obtenerSnapshot).toHaveBeenCalledTimes(2);
    expect(api.obtenerCuarentena).toHaveBeenCalledTimes(2);
  });

  it("muestra solo la pantalla de sesión caducada ante un 401", async () => {
    api.obtenerSnapshot.mockRejectedValueOnce(new ErrorApi("sesion", 401));
    render(<App />);

    expect(await screen.findByText(textos.sesion.caducada)).toBeInTheDocument();
    expect(screen.queryByText(textos.dashboard.titulo)).not.toBeInTheDocument();
    expect(
      screen.queryByText(textos.recomendaciones.titulo),
    ).not.toBeInTheDocument();
  });

  it("permite reintentar manualmente cuando falla la conexión", async () => {
    const user = userEvent.setup();
    api.obtenerSnapshot
      .mockRejectedValueOnce(new ErrorRed())
      .mockResolvedValueOnce(informe);
    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      textos.errores.red,
    );
    await user.click(
      screen.getByRole("button", { name: textos.comun.reintentar }),
    );

    expect(await screen.findByText("firefox")).toBeInTheDocument();
    expect(api.obtenerSnapshot).toHaveBeenCalledTimes(2);
  });
});
