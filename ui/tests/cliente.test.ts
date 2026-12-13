import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analizarConHarness,
  aplicarPlan,
  ErrorAgente,
  ErrorApi,
  ErrorContrato,
  ErrorRed,
  mensajeDeError,
  obtenerSnapshot,
} from "../src/api/cliente";
import { ReportV1 } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import report from "./fixtures/report.json";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("cliente API", () => {
  it("devuelve la respuesta válida y usa credenciales same-origin", async () => {
    fetchMock.mockResolvedValue(jsonResponse(report));
    vi.stubGlobal("fetch", fetchMock);

    await expect(obtenerSnapshot()).resolves.toEqual(ReportV1.parse(report));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/snapshot",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("convierte ErrorBody a ErrorApi y usa el texto local", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            codigo: "plan_no_encontrado",
            mensaje: "texto del servidor que no se debe mostrar",
            detalle: {},
          },
        },
        404,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    let error: unknown;
    try {
      await aplicarPlan("p-1");
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(ErrorApi);
    expect(error).toMatchObject({ codigo: "plan_no_encontrado", status: 404 });
    expect(mensajeDeError(error)).toBe(textos.errores.plan_no_encontrado);
    expect(mensajeDeError(error)).not.toContain("servidor");
  });

  it("un análisis con código del contrato usa el texto local, no el inesperado", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: {
            codigo: "acceso_denegado",
            mensaje: "denied",
            detalle: {},
          },
        },
        403,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const error = await analizarConHarness(
      "claude",
      new AbortController().signal,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorApi);
    expect(mensajeDeError(error)).toBe(textos.errores.acceso_denegado);
  });

  it("mensajeDeError devuelve el detalle de un ErrorAgente", () => {
    expect(mensajeDeError(new ErrorAgente("cli caído"))).toBe("cli caído");
  });

  it("mapea 401 a sesion y no reintenta", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 401));
    vi.stubGlobal("fetch", fetchMock);

    await expect(obtenerSnapshot()).rejects.toMatchObject({
      codigo: "sesion",
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("mapea fallo de red a ErrorRed", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(obtenerSnapshot()).rejects.toBeInstanceOf(ErrorRed);
  });

  it("rechaza report@2 como ErrorContrato", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...report, schema: "report@2" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(obtenerSnapshot()).rejects.toBeInstanceOf(ErrorContrato);
    try {
      await obtenerSnapshot();
    } catch (error) {
      expect(mensajeDeError(error)).toBe(textos.errores.version_no_soportada);
    }
  });

  it("mapea 422 sin ErrorBody a desconocido", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ detail: [] }, 422));
    vi.stubGlobal("fetch", fetchMock);

    await expect(aplicarPlan("p-1")).rejects.toMatchObject({
      codigo: "desconocido",
      status: 422,
    });
  });

  it("envía aplicarPlan con el body requerido", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ plan_id: "p-1", resultados: [] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await aplicarPlan("p-1");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/apply",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ plan_id: "p-1", confirmar: true }),
      }),
    );
  });
});
