import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RecomendacionSistema } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { Recomendaciones } from "../src/zonas/Recomendaciones";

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

function prepararFetch(analisis: () => Response) {
  fetchMock.mockImplementation(async (url, init) => {
    if (url === "/api/v1/harnesses")
      return json([
        { nombre: "claude", disponible: true },
        { nombre: "codex", disponible: false },
      ]);
    if (url === "/api/v1/analisis") return analisis();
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

function montar() {
  render(
    <Recomendaciones
      recurso="cpu"
      recomendaciones={[]}
      sistema={[cpu]}
      onMover={vi.fn()}
    />,
  );
}

async function elegirYAnalizar(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(await screen.findByLabelText(ta.harness), "claude");
  await user.click(screen.getByRole("button", { name: ta.analizar }));
}

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Análisis con harness", () => {
  it("lista solo harnesses disponibles y no ejecuta nada sin elegir", async () => {
    prepararFetch(() => json({}));
    montar();
    const select = await screen.findByLabelText(ta.harness);
    expect(screen.queryByRole("option", { name: "codex" })).toBeNull();
    expect(screen.getByRole("option", { name: "claude" })).toBeVisible();
    expect(screen.getByRole("button", { name: ta.analizar })).toBeDisabled();
    expect(select).toHaveValue("");
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(0);
  });

  it("sin aceptar el consentimiento no hay POST", async () => {
    prepararFetch(() => json({}));
    const user = userEvent.setup();
    montar();
    await elegirYAnalizar(user);
    expect(
      screen.getByText(`${ta.consentimiento_aviso} claude.`),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: ta.cancelar }));
    expect(llamadas("POST", "/api/v1/analisis")).toHaveLength(0);
  });

  it("error 502 muestra el detalle y mantiene las recomendaciones por reglas", async () => {
    prepararFetch(() =>
      json({ error: "error_agente", detalle: "cli caído" }, 502),
    );
    const user = userEvent.setup();
    montar();
    await elegirYAnalizar(user);
    await user.click(screen.getByRole("button", { name: ta.aceptar }));
    expect(await screen.findByText(/cli caído/)).toBeVisible();
    expect(
      screen.getByText(
        textos.recomendaciones.sistema.tipo.cpu_sostenida.titulo,
      ),
    ).toBeVisible();
    const [, init] = llamadas("POST", "/api/v1/analisis")[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      harness: "claude",
      consentimiento: true,
    });
    expect(sessionStorage.getItem("analisis.consentimiento.claude")).toBe("1");
  });

  it("propuestas en orden, descarta acciones fuera del enum y aprobar dispara renice", async () => {
    prepararFetch(() =>
      json({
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
    const user = userEvent.setup();
    montar();
    await elegirYAnalizar(user);
    const primera = await screen.findByText("primera");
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
});
