import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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
  obtenerHarnesses: vi.fn(),
  obtenerAuditoria: vi.fn(),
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

// replaceState no dispara popstate: fija la ruta antes de montar.
function irA(ruta: string) {
  window.history.replaceState(null, "", ruta);
}

// Simula atrás/adelante del navegador.
function atras(ruta: string) {
  irA(ruta);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

beforeEach(() => {
  irA("/");
  sessionStorage.clear();
  api.obtenerHarnesses.mockResolvedValue([
    { nombre: "claude", disponible: true },
  ]);
  api.obtenerAuditoria.mockResolvedValue({ entradas: [] });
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
    irA("/liberar");
    render(<App />);
    // Disco es el recurso por defecto: sus recomendaciones están a la vista.
    await screen.findByText(informe.recomendaciones[0].beneficio_texto);
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));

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

    expect(
      screen.getByText(informe.recomendaciones[0].beneficio_texto),
    ).toBeInTheDocument();

    // El porcentaje vivo se ve en Estado.
    act(() => atras("/estado"));
    expect(screen.getByText("71%")).toBeInTheDocument();
  });

  it("tras aplicar actualiza snapshot y cuarentena y muestra el total antes y después", async () => {
    const user = userEvent.setup();
    irA("/liberar");
    api.obtenerCuarentena
      .mockResolvedValueOnce(cuarentenaVacia)
      .mockResolvedValueOnce({
        bytes_en_cuarentena: 2147483648,
        elementos: [],
      });
    render(<App />);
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

    expect(await screen.findByTestId("lectura-hora")).toBeInTheDocument();
    expect(api.obtenerSnapshot).toHaveBeenCalledTimes(2);
  });

  describe("páginas por ruta", () => {
    const enlace = (nombre: string) =>
      within(
        screen.getByRole("navigation", { name: textos.nav.aria }),
      ).getByRole("link", { name: nombre });
    const botonReconectar = () =>
      screen.queryByRole("button", { name: textos.dashboard.reconectar });
    const selectorRecurso = () =>
      screen.queryByRole("group", { name: textos.liberar.selector });
    const panelRecomendaciones = () =>
      screen.queryByText(informe.recomendaciones[0].beneficio_texto);

    it("en / abre Estado, lo normaliza a /estado y no monta las demás", async () => {
      render(<App />);
      await screen.findByTestId("lectura-hora");
      expect(window.location.pathname).toBe("/estado");
      expect(screen.queryByRole("button", { name: /Actualizar/ })).toBeNull();
      expect(selectorRecurso()).not.toBeInTheDocument();
      expect(enlace(textos.nav.estado)).toHaveAttribute("aria-current", "page");
      expect(enlace(textos.nav.liberar)).not.toHaveAttribute("aria-current");
    });

    it("la carga en /liberar abre el análisis con IA y las reglas, sin Estado", async () => {
      irA("/liberar");
      render(<App />);
      await screen.findByText(informe.recomendaciones[0].beneficio_texto);
      expect(selectorRecurso()).toBeInTheDocument();
      expect(screen.queryByTestId("lectura-hora")).not.toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: textos.analisis.analizar }),
      ).toBeInTheDocument();
      expect(enlace(textos.nav.liberar)).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    it("la carga en /analisis se normaliza a /liberar", async () => {
      irA("/analisis");
      render(<App />);
      expect(
        await screen.findByRole("button", { name: textos.analisis.analizar }),
      ).toBeInTheDocument();
      expect(window.location.pathname).toBe("/liberar");
      expect(selectorRecurso()).toBeInTheDocument();
      expect(screen.queryByTestId("lectura-hora")).not.toBeInTheDocument();
      expect(panelRecomendaciones()).toBeInTheDocument();
      expect(enlace(textos.nav.liberar)).toHaveAttribute(
        "aria-current",
        "page",
      );
    });

    it("atrás a /analisis también abre Analizar y liberar", async () => {
      render(<App />);
      await screen.findByTestId("lectura-hora");
      act(() => atras("/analisis"));
      expect(selectorRecurso()).toBeInTheDocument();
      await waitFor(() => expect(window.location.pathname).toBe("/liberar"));
    });

    it("popstate (atrás/adelante) cambia de página", async () => {
      render(<App />);
      await screen.findByTestId("lectura-hora");

      act(() => atras("/liberar"));
      expect(selectorRecurso()).toBeInTheDocument();
      expect(screen.queryByTestId("lectura-hora")).not.toBeInTheDocument();

      act(() => atras("/estado"));
      expect(await screen.findByTestId("lectura-hora")).toBeInTheDocument();
      expect(selectorRecurso()).not.toBeInTheDocument();
    });

    it("el clic en la barra lateral hace pushState sin recargar", async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByTestId("lectura-hora");

      await user.click(enlace(textos.nav.liberar));
      await screen.findByText(informe.recomendaciones[0].beneficio_texto);
      expect(
        await screen.findByRole("button", { name: textos.analisis.analizar }),
      ).toBeInTheDocument();
      expect(window.location.pathname).toBe("/liberar");
      expect(window.location.hash).toBe("");
      expect(screen.queryByTestId("lectura-hora")).not.toBeInTheDocument();

      await user.click(enlace(textos.nav.estado));
      expect(await screen.findByTestId("lectura-hora")).toBeInTheDocument();
      expect(window.location.pathname).toBe("/estado");
      expect(selectorRecurso()).not.toBeInTheDocument();
    });

    it("una ruta desconocida lleva a Estado", async () => {
      irA("/nada");
      render(<App />);
      await screen.findByTestId("lectura-hora");
      expect(window.location.pathname).toBe("/estado");
      expect(selectorRecurso()).not.toBeInTheDocument();
      expect(enlace(textos.nav.estado)).toHaveAttribute("aria-current", "page");
    });

    it("el recurso elegido se comparte entre páginas", async () => {
      const user = userEvent.setup();
      irA("/liberar");
      render(<App />);
      await screen.findByRole("button", { name: textos.analisis.analizar });
      await user.click(screen.getByRole("button", { name: "CPU" }));
      expect(sessionStorage.getItem("penguinops.recurso")).toBe("cpu");

      await user.click(enlace(textos.nav.estado));
      await screen.findByTestId("lectura-hora");
      await user.click(enlace(textos.nav.liberar));
      expect(
        await screen.findByRole("heading", {
          name: textos.liberacion.titulo_cpu,
        }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "CPU" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("Estado no tiene Actualizar lectura; Reconectar solo aparece sin stream y relee el snapshot", async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByTestId("lectura-hora");
      expect(screen.queryByRole("button", { name: /Actualizar/ })).toBeNull();

      const boton = botonReconectar();
      expect(boton).toHaveAttribute("title", textos.dashboard.reconectar_ayuda);
      await user.click(boton as HTMLElement);
      await waitFor(() => expect(api.obtenerSnapshot).toHaveBeenCalledTimes(2));
      expect(api.obtenerHarnesses).not.toHaveBeenCalled();

      // Con datos en vivo el control desaparece.
      act(() => ultimoStream().emitir(informe));
      await waitFor(() => expect(botonReconectar()).not.toBeInTheDocument());
    });
  });

  describe("navegación por recurso", () => {
    // El selector de recurso vive en Liberar (y en Análisis).
    beforeEach(() => irA("/liberar"));
    const pastilla = (nombre: string) =>
      screen.getByRole("button", { name: nombre });
    const seccionCuarentena = () =>
      screen.queryByRole("region", { name: textos.cuarentena.titulo });
    const cargada = () => screen.findByRole("button", { name: "Disco" });

    it("la barra lateral tiene Estado y Analizar y liberar con rutas reales", async () => {
      render(<App />);
      await cargada();
      const nav = screen.getByRole("navigation", { name: textos.nav.aria });
      const enlaces = within(nav).getAllByRole("link");
      expect(enlaces.map((e) => e.textContent)).toEqual([
        textos.nav.estado,
        textos.nav.liberar,
      ]);
      expect(enlaces.map((e) => e.getAttribute("href"))).toEqual([
        "/estado",
        "/liberar",
      ]);
    });

    it("el selector cambia el contenido de Liberar", async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText(informe.recomendaciones[0].beneficio_texto);
      expect(
        screen.getByRole("heading", { name: textos.liberar.titulo_disco }),
      ).toBeInTheDocument();
      expect(pastilla("Disco")).toHaveAttribute("aria-pressed", "true");

      await user.click(pastilla("Memoria"));
      expect(
        screen.getByRole("heading", { name: textos.liberacion.titulo_ram }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(informe.recomendaciones[0].beneficio_texto),
      ).not.toBeInTheDocument();
      // Memoria y CPU: el análisis con IA es el único camino, sin reglas.
      expect(screen.getByText(textos.liberacion.sin_analisis)).toBeVisible();
      expect(screen.queryByText(textos.liberar.sin_ia)).toBeNull();

      await user.click(pastilla("CPU"));
      expect(
        screen.getByRole("heading", { name: textos.liberacion.titulo_cpu }),
      ).toBeInTheDocument();
      expect(pastilla("CPU")).toHaveAttribute("aria-pressed", "true");
    });

    it("disco, memoria y CPU comparten la misma cabecera de análisis", async () => {
      const user = userEvent.setup();
      render(<App />);
      await cargada();
      for (const nombre of ["Disco", "Memoria", "CPU"]) {
        await user.click(pastilla(nombre));
        expect(
          await screen.findByRole("button", { name: textos.analisis.analizar }),
        ).toBeEnabled();
        expect(
          screen.getByRole("group", { name: textos.analisis.harness }),
        ).toBeInTheDocument();
      }
    });

    it("las recomendaciones de disco son el apoyo Sin IA (reglas), debajo del análisis", async () => {
      render(<App />);
      await screen.findByText(informe.recomendaciones[0].beneficio_texto);
      const reglas = screen.getByTestId("recomendaciones-reglas");
      expect(within(reglas).getByText(textos.liberar.sin_ia)).toBeVisible();
      const analizar = await screen.findByRole("button", {
        name: textos.analisis.analizar,
      });
      expect(
        analizar.compareDocumentPosition(reglas) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("Disco muestra la cuarentena; Memoria y CPU no", async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText(informe.recomendaciones[0].beneficio_texto);
      expect(seccionCuarentena()).toBeInTheDocument();

      await user.click(pastilla("Memoria"));
      expect(seccionCuarentena()).not.toBeInTheDocument();
      await user.click(pastilla("CPU"));
      expect(seccionCuarentena()).not.toBeInTheDocument();
      await user.click(pastilla("Disco"));
      expect(seccionCuarentena()).toBeInTheDocument();
    });

    it("recuerda el recurso elegido en sessionStorage", async () => {
      const user = userEvent.setup();
      const { unmount } = render(<App />);
      await cargada();
      expect(sessionStorage.getItem("penguinops.recurso")).toBeNull();

      await user.click(pastilla("CPU"));
      expect(sessionStorage.getItem("penguinops.recurso")).toBe("cpu");

      unmount();
      render(<App />);
      await cargada();
      expect(pastilla("CPU")).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.getByRole("heading", { name: textos.liberacion.titulo_cpu }),
      ).toBeInTheDocument();
    });

    it("un valor guardado inválido cae en disco", async () => {
      sessionStorage.setItem("penguinops.recurso", "red");
      render(<App />);
      await cargada();
      expect(pastilla("Disco")).toHaveAttribute("aria-pressed", "true");
    });
  });
});
