import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTERVALO_ANALISIS_MS } from "../src/api/cliente";
import type { RecomendacionSistema } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { AnalisisAgente } from "../src/zonas/AnalisisAgente";

const ta = textos.analisis;

const cpu: RecomendacionSistema = {
  id: "cpu1",
  tipo: "cpu_sostenida",
  accion: "renice",
  metrica: "cpu_porcentaje_nucleo",
  proceso: { nombre: "ffmpeg", pid: 4242, create_time: null },
  pid_padre: null,
  ventana_s: null,
  beneficio_texto: "b",
  riesgo: "bajo",
  riesgo_texto: "r",
  reversible: true,
  umbral: 80,
  valor: 95,
};

const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json" },
  });

const fetchMock = vi.fn<typeof fetch>();
const llamadas = (metodo: string, ruta: string) =>
  fetchMock.mock.calls.filter(
    ([url, init]) => url === ruta && (init?.method ?? "GET") === metodo,
  );

/** POST -> 202 con id; cada GET devuelve el siguiente cuerpo (el último se repite). */
function prepararFetch(...consultas: unknown[]) {
  let n = 0;
  fetchMock.mockImplementation(async (url, init) => {
    if (url === "/api/v1/harnesses")
      return json([
        { nombre: "claude", disponible: true },
        { nombre: "codex", disponible: false },
      ]);
    if (url === "/api/v1/analisis" && init?.method === "POST")
      return json({ id: "j1", estado: "pendiente" }, 202);
    if (url === "/api/v1/analisis/j1" && init?.method === "DELETE")
      return json({
        id: "j1",
        estado: "cancelado",
        analisis: null,
        detalle: null,
      });
    if (url === "/api/v1/analisis/j1")
      return json(consultas[Math.min(n++, consultas.length - 1)]);
    if (url === "/api/v1/renice" && init?.method === "POST")
      return json({
        id_recomendacion: "cpu1",
        nice_anterior: 0,
        nice_nuevo: 10,
        pid: 4242,
      });
    throw new Error(`fetch inesperado: ${String(url)}`);
  });
}

function montar(props: Partial<ComponentProps<typeof AnalisisAgente>> = {}) {
  const onEjecutarPlan = vi.fn();
  render(
    <AnalisisAgente
      sistema={[cpu]}
      onEjecutarPlan={onEjecutarPlan}
      {...props}
    />,
  );
  return { onEjecutarPlan };
}

// El primer asistente disponible viene elegido: basta con pulsar Analizar.
async function elegirYAnalizar(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: ta.analizar }));
}

const avanzar = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(INTERVALO_ANALISIS_MS);
  });

beforeEach(() => {
  // shouldAdvanceTime: los findBy* de testing-library siguen avanzando.
  vi.useFakeTimers({ shouldAdvanceTime: true });
  sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Análisis con harness", () => {
  it("lista solo harnesses disponibles como pastillas y no ejecuta nada al cargar", async () => {
    prepararFetch({});
    montar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const claude = await screen.findByRole("button", { name: "claude" });
    expect(screen.queryByRole("button", { name: "codex" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(claude).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: ta.analizar })).toBeEnabled();
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(0);
  });

  it("mientras analiza el botón dice Analizando… y queda ocupado", async () => {
    prepararFetch({
      id: "j1",
      estado: "pendiente",
      analisis: null,
      detalle: null,
    });
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    const boton = await screen.findByRole("button", { name: ta.analizando });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute("aria-busy", "true");
  });

  it("sin aceptar el consentimiento no hay POST", async () => {
    prepararFetch({});
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    expect(
      screen.getByText(`${ta.consentimiento_aviso} claude.`),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: ta.cancelar }));
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(0);
  });

  it("estado error muestra el detalle y mantiene las recomendaciones por reglas", async () => {
    prepararFetch({
      id: "j1",
      estado: "error",
      analisis: null,
      detalle: "cli caído",
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await user.click(screen.getByRole("button", { name: ta.aceptar }));
    await avanzar();
    expect(screen.getByText(/cli caído/)).toBeVisible();
    expect(screen.getByText(new RegExp(ta.error_fallback))).toBeVisible();
    const [, init] = llamadas("POST", "/api/v1/analisis")[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      harness: "claude",
      consentimiento: true,
    });
    expect(sessionStorage.getItem("analisis.consentimiento.claude")).toBe("1");
  });

  it.each([
    [404, "harness_desconocido", "Harness desconocido: claude"],
    [400, "consentimiento_ausente", "Falta el consentimiento del usuario"],
  ])(
    "POST %i muestra el mensaje real del servidor",
    async (status, codigo, mensaje) => {
      fetchMock.mockImplementation(async (url, init) => {
        if (url === "/api/v1/harnesses")
          return json([{ nombre: "claude", disponible: true }]);
        if (url === "/api/v1/analisis" && init?.method === "POST")
          return json({ error: { codigo, mensaje, detalle: {} } }, status);
        throw new Error(`fetch inesperado: ${String(url)}`);
      });
      sessionStorage.setItem("analisis.consentimiento.claude", "1");
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      montar();
      await elegirYAnalizar(user);
      expect(await screen.findByText(new RegExp(mensaje))).toBeVisible();
      expect(
        screen.queryByText(new RegExp(textos.errores.desconocido)),
      ).toBeNull();
    },
  );

  it("propuestas en orden, descarta acciones fuera del enum y aprobar dispara renice", async () => {
    const listo = (analisis: unknown) => ({
      id: "j1",
      estado: "listo",
      analisis,
      detalle: null,
    });
    prepararFetch(
      { id: "j1", estado: "pendiente", analisis: null, detalle: null },
      listo({
        schema: "analisis@1",
        harness: "claude",
        propuestas: [
          {
            recomendacion_id: "x",
            accion: "solo_informar",
            justificacion: "segunda",
            orden: 2,
          },
          {
            recomendacion_id: "cpu1",
            accion: "renice",
            justificacion: "primera",
            orden: 1,
          },
          {
            recomendacion_id: "y",
            accion: "formatear_disco",
            justificacion: "inventada",
            orden: 3,
          },
        ],
      }),
    );
    // Consentimiento previo: no vuelve a preguntar.
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    // Primer GET: pendiente -> sigue "Analizando…"; segundo GET: listo.
    await avanzar();
    expect(screen.getByRole("button", { name: ta.analizando })).toBeVisible();
    expect(screen.queryByText("primera")).toBeNull();
    await avanzar();
    const primera = screen.getByText("primera");
    const segunda = screen.getByText("segunda");
    expect(
      primera.compareDocumentPosition(segunda) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByText("inventada")).toBeNull();
    expect(screen.getByText(ta.listo)).toBeVisible();
    await user.click(screen.getByRole("button", { name: ta.aprobar_renice }));
    expect(await screen.findByText(/nice 0 → 10/)).toBeVisible();
    expect(llamadas("POST", "/api/v1/renice")).toHaveLength(1);
  });

  it("cada propuesta es una tarjeta con riesgo, explicación y su acción", async () => {
    const listo = (propuestas: unknown[]) => ({
      id: "j1",
      estado: "listo",
      analisis: { schema: "analisis@1", harness: "claude", propuestas },
      detalle: null,
    });
    prepararFetch(
      listo([
        {
          recomendacion_id: "rec-1",
          accion: "mover_a_cuarentena",
          justificacion: "caché vieja",
          orden: 1,
        },
        {
          recomendacion_id: "rec-2",
          accion: "mover_a_cuarentena",
          justificacion: "instalador",
          orden: 2,
        },
      ]),
    );
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { onEjecutarPlan } = montar({
      recomendaciones: [
        {
          id: "rec-1",
          ruta: "/home/demo/.cache/x",
          tamano_bytes: 2147483648,
          tipo: "cache",
          riesgo: "medio",
          beneficio_texto: "b",
          riesgo_texto: "r",
          consecuencias: null,
        },
      ],
    });
    await elegirYAnalizar(user);
    await avanzar();
    const tarjetas = await screen.findAllByRole("heading", { level: 5 });
    const accion = textos.recomendaciones.sistema.acciones.mover_a_cuarentena;
    expect(tarjetas).toHaveLength(2);
    expect(tarjetas[0]).toHaveTextContent(`1. ${accion}`);
    expect(tarjetas[0]).toHaveTextContent("2 GB");
    expect(tarjetas[1]).toHaveTextContent(`2. ${accion}`);
    expect(screen.getByText("caché vieja")).toBeVisible();
    expect(screen.getByText("/home/demo/.cache/x")).toBeVisible();
    expect(screen.getByText(textos.recomendaciones.riesgo.medio)).toBeVisible();

    // Acción por tarjeta: solo ese elemento va a la aprobación.
    const botones = screen.getAllByRole("button", {
      name: textos.recomendaciones.mover_a_cuarentena,
    });
    expect(botones).toHaveLength(2);
    await user.click(botones[1]);
    expect(onEjecutarPlan).toHaveBeenCalledWith(["rec-2"]);
    // Con varios elementos también hay acción sobre toda la lista.
    await user.click(
      screen.getByRole("button", { name: `${ta.ejecutar_plan} (2)` }),
    );
    expect(onEjecutarPlan).toHaveBeenLastCalledWith(["rec-1", "rec-2"]);
  });

  it("sin propuestas muestra el estado vacío", async () => {
    prepararFetch({
      id: "j1",
      estado: "listo",
      analisis: { schema: "analisis@1", harness: "claude", propuestas: [] },
      detalle: null,
    });
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await avanzar();
    expect(screen.getByText(ta.sin_propuestas)).toBeVisible();
  });

  const pendiente = {
    id: "j1",
    estado: "pendiente",
    analisis: null,
    detalle: null,
  };

  it("cambiar de página no cancela ni repite el análisis", async () => {
    prepararFetch(pendiente);
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await avanzar();
    cleanup();
    // Sin DELETE: el job sigue vivo y su polling continúa.
    expect(llamadas("DELETE", "/api/v1/analisis/j1")).toHaveLength(0);
    await avanzar();
    expect(
      llamadas("GET", "/api/v1/analisis/j1").length,
    ).toBeGreaterThanOrEqual(2);
    // Al volver se recupera el mismo análisis: no hay un segundo POST.
    montar();
    await avanzar();
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(1);
  });

  it("relanzar cancela el job anterior antes de crear el nuevo", async () => {
    prepararFetch(pendiente);
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await avanzar();
    // Elegir un asistente corta el análisis en curso y permite relanzar.
    await user.click(screen.getByRole("button", { name: "claude" }));
    await elegirYAnalizar(user);
    expect(llamadas("DELETE", "/api/v1/analisis/j1")).toHaveLength(1);
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(2);
    const orden = fetchMock.mock.calls.map(([, i]) => i?.method);
    expect(orden.lastIndexOf("DELETE")).toBeLessThan(orden.lastIndexOf("POST"));
  });

  it("DELETE con error de red no rompe el desmontaje", async () => {
    prepararFetch(pendiente);
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await avanzar();
    fetchMock.mockImplementation(async () => {
      throw new TypeError("red");
    });
    expect(() => cleanup()).not.toThrow();
  });

  it("POST 429 muestra el mensaje del servidor", async () => {
    const mensaje = "Ya hay 2 análisis en curso";
    fetchMock.mockImplementation(async (url, init) => {
      if (url === "/api/v1/harnesses")
        return json([{ nombre: "claude", disponible: true }]);
      if (url === "/api/v1/analisis" && init?.method === "POST")
        return json(
          { error: { codigo: "limite_analisis", mensaje, detalle: {} } },
          429,
        );
      throw new Error(`fetch inesperado: ${String(url)}`);
    });
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    expect(await screen.findByText(new RegExp(mensaje))).toBeVisible();
  });

  it("estado cancelado no muestra error", async () => {
    prepararFetch({
      id: "j1",
      estado: "cancelado",
      analisis: null,
      detalle: null,
    });
    sessionStorage.setItem("analisis.consentimiento.claude", "1");
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    montar();
    await elegirYAnalizar(user);
    await avanzar();
    expect(screen.getByText(ta.cancelado)).toBeVisible();
    expect(screen.queryByText(new RegExp(ta.error))).toBeNull();
    expect(llamadas("DELETE", "/api/v1/analisis/j1")).toHaveLength(0);
  });
});
