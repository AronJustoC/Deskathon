import { PropuestaAgente } from "../contrato/analisis_v1";
import {
  ApplySalida,
  EliminarSalida,
  ErrorBody,
  PlanSalida,
  QuarantineSalida,
  ReniceSalida,
  RestoreSalida,
  VaciarSalida,
} from "../contrato/api_v1";
import {
  type AnalisisLiberacionV1,
  AuditoriaSalida,
  CerrarSalida,
  JobLiberacionSalida,
  ReniceLiberacionSalida,
} from "../contrato/liberacion_v1";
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

/** Error de un análisis con asistente: lleva el mensaje legible del servidor. */
export class ErrorAgente extends Error {
  constructor(public readonly detalle: string) {
    super(detalle);
    this.name = "ErrorAgente";
  }
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) return textos.errores[error.codigo];
  if (error instanceof ErrorAgente) return error.detalle;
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

export const INTERVALO_ANALISIS_MS = 2000;

function esperar(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abortar = () => {
      clearTimeout(id);
      reject(new DOMException("abortado", "AbortError"));
    };
    const id = setTimeout(() => {
      signal.removeEventListener("abort", abortar);
      resolve();
    }, ms);
    if (signal.aborted) abortar();
    else signal.addEventListener("abort", abortar, { once: true });
  });
}

async function pedir(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch(url, { ...init, credentials: "same-origin", signal });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new ErrorRed();
  }
  if (r.status === 401) throw new ErrorApi("sesion", 401);
  if (!r.ok) {
    // La API responde {error:{codigo,mensaje,detalle}}. Un código del contrato
    // (acceso_denegado, limite_alcanzado…) usa el texto local; si no, el mensaje real.
    const cuerpo = (await r.json().catch(() => null)) as {
      error?: { mensaje?: unknown };
    } | null;
    const conocido = ErrorBody.safeParse(cuerpo);
    if (conocido.success)
      throw new ErrorApi(conocido.data.error.codigo, r.status);
    const mensaje = cuerpo?.error?.mensaje;
    if (typeof mensaje === "string" && mensaje) throw new ErrorAgente(mensaje);
    throw new ErrorApi("desconocido", r.status);
  }
  return r.json().catch(() => null);
}

/**
 * Pide el análisis al harness (POST -> id) y consulta cada 2 s hasta listo o error.
 * Solo se llama tras aceptar el consentimiento. Abortar `signal` corta el polling.
 * Las propuestas con acción fuera del enum se descartan una a una.
 * Devuelve null si el job fue cancelado. `alCrear` recibe el id del job.
 */
export async function analizarConHarness(
  harness: string,
  signal: AbortSignal,
  alCrear?: (id: string) => void,
): Promise<PropuestaAgente[] | null> {
  const creado = (await pedir(
    "/api/v1/analisis",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ harness, consentimiento: true }),
    },
    signal,
  )) as { id?: unknown } | null;
  if (typeof creado?.id !== "string") throw new ErrorContrato();
  alCrear?.(creado.id);
  for (;;) {
    await esperar(INTERVALO_ANALISIS_MS, signal);
    const job = (await pedir(
      `/api/v1/analisis/${encodeURIComponent(creado.id)}`,
      {},
      signal,
    )) as {
      estado?: unknown;
      analisis?: { schema?: unknown; propuestas?: unknown } | null;
      detalle?: unknown;
    } | null;
    if (job?.estado === "pendiente") continue;
    if (job?.estado === "cancelado") return null;
    if (job?.estado === "error")
      throw new ErrorAgente(
        typeof job.detalle === "string"
          ? job.detalle
          : textos.errores.desconocido,
      );
    const datos = job?.analisis;
    if (
      job?.estado !== "listo" ||
      datos?.schema !== "analisis@1" ||
      !Array.isArray(datos.propuestas)
    )
      throw new ErrorContrato();
    return datos.propuestas
      .flatMap((p) => {
        const ok = PropuestaAgente.safeParse(p);
        return ok.success ? [ok.data] : [];
      })
      .sort((a, b) => a.orden - b.orden);
  }
}

/** Cancela un análisis; de mejor esfuerzo: ignora errores de red y 404. */
export async function cancelarAnalisis(id: string): Promise<void> {
  try {
    await fetch(`/api/v1/analisis/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin",
      keepalive: true,
    });
  } catch {
    // mejor esfuerzo
  }
}

/**
 * Análisis de liberación de un recurso (cpu o ram) con el harness elegido.
 * Solo tras consentimiento. Devuelve null si el job fue cancelado.
 */
export async function analizarLiberacion(
  recurso: "cpu" | "ram",
  harness: string,
  signal: AbortSignal,
  alCrear?: (id: string) => void,
): Promise<{ id: string; analisis: AnalisisLiberacionV1 } | null> {
  const creado = (await pedir(
    "/api/v1/liberacion/analisis",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ consentimiento: true, harness, recurso }),
    },
    signal,
  )) as { id?: unknown } | null;
  if (typeof creado?.id !== "string") throw new ErrorContrato();
  alCrear?.(creado.id);
  for (;;) {
    await esperar(INTERVALO_ANALISIS_MS, signal);
    const cuerpo = await pedir(
      `/api/v1/liberacion/analisis/${encodeURIComponent(creado.id)}`,
      {},
      signal,
    );
    const job = JobLiberacionSalida.safeParse(cuerpo);
    if (!job.success) throw new ErrorContrato();
    const j = job.data;
    if (j.estado === "pendiente") continue;
    if (j.estado === "cancelado") return null;
    if (j.estado === "error")
      throw new ErrorAgente(j.detalle ?? textos.errores.desconocido);
    if (!j.analisis) throw new ErrorContrato();
    return { id: creado.id, analisis: j.analisis };
  }
}

/** Cierra un proceso validado por el análisis indicado; exige confirmación de la persona. */
export function cerrarProceso(idAnalisis: string, pid: number) {
  return solicitar("/api/v1/liberacion/cerrar", CerrarSalida, {
    method: "POST",
    body: JSON.stringify({
      confirmacion: true,
      id_analisis: idAnalisis,
      pid,
    }),
  });
}

/** Baja la prioridad (nice) de un proceso validado por el análisis; no lo cierra. */
export function reniceLiberacion(idAnalisis: string, pid: number) {
  return solicitar("/api/v1/liberacion/renice", ReniceLiberacionSalida, {
    method: "POST",
    body: JSON.stringify({
      id_analisis: idAnalisis,
      pid,
      confirmacion: true,
    }),
  });
}

export function obtenerAuditoria() {
  return solicitar("/api/v1/liberacion/auditoria", AuditoriaSalida);
}

export function restaurar(id: string) {
  return solicitar("/api/v1/restore", RestoreSalida, {
    method: "POST",
    body: JSON.stringify({ id_cuarentena: id }),
  });
}

/** Borrado definitivo de un elemento de cuarentena; solo tras confirmación de la persona. */
export function eliminarDeCuarentena(id: string) {
  return solicitar(
    `/api/v1/quarantine/${encodeURIComponent(id)}`,
    EliminarSalida,
    { method: "DELETE" },
  );
}

/** Borrado definitivo de toda la cuarentena; el body confirmar=true es obligatorio. */
export function vaciarCuarentena() {
  return solicitar("/api/v1/quarantine", VaciarSalida, {
    method: "DELETE",
    body: JSON.stringify({ confirmar: true }),
  });
}
