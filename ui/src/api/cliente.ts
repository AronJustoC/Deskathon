import { PropuestaAgente } from "../contrato/analisis_v1";
import {
  ApplySalida,
  ErrorBody,
  PlanSalida,
  QuarantineSalida,
  ReniceSalida,
  RestoreSalida,
} from "../contrato/api_v1";
import { ReportV1 } from "../contrato/report_v1";
import { textos } from "../textos/es";

export type CodigoError = keyof typeof textos.errores;

export class ErrorApi extends Error {
  constructor(
    public readonly codigo: CodigoError,
    public readonly status: number,
  ) {
    super(textos.errores[codigo]);
    this.name = "ErrorApi";
  }
}

export class ErrorRed extends Error {
  constructor() {
    super(textos.errores.red);
    this.name = "ErrorRed";
  }
}

export class ErrorContrato extends Error {
  constructor() {
    super(textos.errores.version_no_soportada);
    this.name = "ErrorContrato";
  }
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) return textos.errores[error.codigo];
  if (error instanceof ErrorRed) return textos.errores.red;
  if (error instanceof ErrorContrato)
    return textos.errores.version_no_soportada;
  return textos.errores.desconocido;
}

async function solicitar<T>(
  ruta: string,
  schema: { safeParse: (value: unknown) => { success: boolean; data?: T } },
  init?: RequestInit,
): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      ...init,
      credentials: "same-origin",
      headers: { "content-type": "application/json", ...init?.headers },
    });
  } catch (error) {
    if (error instanceof TypeError) throw new ErrorRed();
    throw error;
  }

  if (respuesta.status === 401) throw new ErrorApi("sesion", 401);

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    throw new ErrorContrato();
  }

  if (!respuesta.ok) {
    const error = ErrorBody.safeParse(cuerpo);
    if (error.success)
      throw new ErrorApi(error.data.error.codigo, respuesta.status);
    throw new ErrorApi("desconocido", respuesta.status);
  }

  const resultado = schema.safeParse(cuerpo);
  if (!resultado.success) throw new ErrorContrato();
  return resultado.data as T;
}

export function obtenerSnapshot() {
  return solicitar("/api/v1/snapshot", ReportV1);
}

export function obtenerCuarentena() {
  return solicitar("/api/v1/quarantine", QuarantineSalida);
}

export function crearPlan(ids: string[]) {
  return solicitar("/api/v1/plan", PlanSalida, {
    method: "POST",
    body: JSON.stringify({ recomendaciones: ids }),
  });
}

export function aplicarPlan(planId: string) {
  return solicitar("/api/v1/apply", ApplySalida, {
    method: "POST",
    body: JSON.stringify({ plan_id: planId, confirmar: true }),
  });
}

// El clic de la persona es la aprobación: confirmacion siempre true.
export function renice(idRecomendacion: string) {
  return solicitar("/api/v1/renice", ReniceSalida, {
    method: "POST",
    body: JSON.stringify({
      id_recomendacion: idRecomendacion,
      confirmacion: true,
    }),
  });
}

export interface Harness {
  nombre: string;
  disponible: boolean;
}

export class ErrorAgente extends Error {
  constructor(public readonly detalle: string) {
    super(detalle);
    this.name = "ErrorAgente";
  }
}

export async function obtenerHarnesses(): Promise<Harness[]> {
  let r: Response;
  try {
    r = await fetch("/api/v1/harnesses", { credentials: "same-origin" });
  } catch {
    throw new ErrorRed();
  }
  if (r.status === 401) throw new ErrorApi("sesion", 401);
  if (!r.ok) throw new ErrorApi("desconocido", r.status);
  const cuerpo: unknown = await r.json().catch(() => null);
  if (!Array.isArray(cuerpo)) throw new ErrorContrato();
  return cuerpo.filter(
    (h): h is Harness =>
      typeof h?.nombre === "string" && typeof h?.disponible === "boolean",
  );
}

/**
 * Pide el análisis al harness. Solo se llama tras aceptar el consentimiento.
 * Las propuestas con acción fuera del enum se descartan una a una.
 */
export async function analizarConHarness(
  harness: string,
): Promise<PropuestaAgente[]> {
  let r: Response;
  try {
    r = await fetch("/api/v1/analisis", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ harness, consentimiento: true }),
    });
  } catch {
    throw new ErrorRed();
  }
  if (r.status === 401) throw new ErrorApi("sesion", 401);
  const cuerpo: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const detalle = (cuerpo as { detalle?: unknown } | null)?.detalle;
    throw new ErrorAgente(
      typeof detalle === "string" ? detalle : textos.errores.desconocido,
    );
  }
  const datos = cuerpo as { schema?: unknown; propuestas?: unknown } | null;
  if (datos?.schema !== "analisis@1" || !Array.isArray(datos.propuestas))
    throw new ErrorContrato();
  return datos.propuestas
    .flatMap((p) => {
      const ok = PropuestaAgente.safeParse(p);
      return ok.success ? [ok.data] : [];
    })
    .sort((a, b) => a.orden - b.orden);
}

export function restaurar(id: string) {
  return solicitar("/api/v1/restore", RestoreSalida, {
    method: "POST",
    body: JSON.stringify({ id_cuarentena: id }),
  });
}
