// GENERADO por ui/scripts/generar-contrato.ts desde contracts/api_v1.schema.json.
// No editar a mano: corre `bun run contrato`.

import { z } from "zod";

export const Accion = z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]);
export type Accion = z.infer<typeof Accion>;

export const AnalisisV1 = z.object({ "harness": z.string(), "propuestas": z.array(z.object({ "accion": z.union([z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), z.literal("mover_a_cuarentena")]), "justificacion": z.string().max(400), "orden": z.number().int().gte(1), "recomendacion_id": z.string() }).strict()), "schema": z.literal("analisis@1") }).strict();
export type AnalisisV1 = z.infer<typeof AnalisisV1>;

export const ApplyEntrada = z.object({ "confirmar": z.literal(true), "plan_id": z.string() }).strict();
export type ApplyEntrada = z.infer<typeof ApplyEntrada>;

export const ApplySalida = z.object({ "plan_id": z.string(), "resultados": z.array(z.object({ "error": z.union([z.string(), z.null()]), "estado": z.enum(["ok","error"]), "id": z.string(), "id_cuarentena": z.union([z.string(), z.null()]) }).strict()) }).strict();
export type ApplySalida = z.infer<typeof ApplySalida>;

export const CodigoError = z.enum(["proceso_no_encontrado","proceso_cambiado","plan_no_encontrado","elemento_no_encontrado","ruta_protegida","accion_no_confirmada","acceso_denegado","fuera_de_disco","no_implementado","limite_alcanzado"]);
export type CodigoError = z.infer<typeof CodigoError>;

export const Consecuencias = z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) });
export type Consecuencias = z.infer<typeof Consecuencias>;

export const DetalleError = z.object({ "codigo": z.enum(["proceso_no_encontrado","proceso_cambiado","plan_no_encontrado","elemento_no_encontrado","ruta_protegida","accion_no_confirmada","acceso_denegado","fuera_de_disco","no_implementado","limite_alcanzado"]), "detalle": z.record(z.string(), z.any()), "mensaje": z.string() }).strict();
export type DetalleError = z.infer<typeof DetalleError>;

export const ElementoCuarentena = z.object({ "id_cuarentena": z.string(), "movido_en": z.string().datetime({ offset: true }), "ruta_original": z.string(), "tamano_bytes": z.number().int() }).strict();
export type ElementoCuarentena = z.infer<typeof ElementoCuarentena>;

export const ElementoPlan = z.object({ "accion": z.literal("mover_a_cuarentena"), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "destino": z.string(), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "ruta": z.string(), "tamano_bytes": z.number().int() }).strict();
export type ElementoPlan = z.infer<typeof ElementoPlan>;

export const EliminarSalida = z.object({ "bytes_liberados": z.number().int(), "id_cuarentena": z.string() }).strict();
export type EliminarSalida = z.infer<typeof EliminarSalida>;

export const ErrorBody = z.object({ "error": z.object({ "codigo": z.enum(["proceso_no_encontrado","proceso_cambiado","plan_no_encontrado","elemento_no_encontrado","ruta_protegida","accion_no_confirmada","acceso_denegado","fuera_de_disco","no_implementado","limite_alcanzado"]), "detalle": z.record(z.string(), z.any()), "mensaje": z.string() }).strict() }).strict();
export type ErrorBody = z.infer<typeof ErrorBody>;

export const JobCreado = z.object({ "estado": z.enum(["pendiente","listo","error","cancelado"]), "id": z.string() }).strict().describe("Respuesta 202 de POST /api/v1/analisis.");
export type JobCreado = z.infer<typeof JobCreado>;

export const JobSalida = z.object({ "analisis": z.union([z.object({ "harness": z.string(), "propuestas": z.array(z.object({ "accion": z.union([z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), z.literal("mover_a_cuarentena")]), "justificacion": z.string().max(400), "orden": z.number().int().gte(1), "recomendacion_id": z.string() }).strict()), "schema": z.literal("analisis@1") }).strict(), z.null()]).default(null), "detalle": z.union([z.string(), z.null()]).default(null), "estado": z.enum(["pendiente","listo","error","cancelado"]), "id": z.string() }).strict().describe("Respuesta 200 de GET y DELETE /api/v1/analisis/{id}.");
export type JobSalida = z.infer<typeof JobSalida>;

export const PlanEntrada = z.object({ "recomendaciones": z.array(z.string()) }).strict();
export type PlanEntrada = z.infer<typeof PlanEntrada>;

export const PlanSalida = z.object({ "elementos": z.array(z.object({ "accion": z.literal("mover_a_cuarentena"), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "destino": z.string(), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "ruta": z.string(), "tamano_bytes": z.number().int() }).strict()), "plan_id": z.string() }).strict();
export type PlanSalida = z.infer<typeof PlanSalida>;

export const ProcesoAbierto = z.object({ "nombre": z.string(), "pid": z.number().int() });
export type ProcesoAbierto = z.infer<typeof ProcesoAbierto>;

export const PropuestaAgente = z.object({ "accion": z.union([z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), z.literal("mover_a_cuarentena")]), "justificacion": z.string().max(400), "orden": z.number().int().gte(1), "recomendacion_id": z.string() }).strict();
export type PropuestaAgente = z.infer<typeof PropuestaAgente>;

export const QuarantineSalida = z.object({ "bytes_en_cuarentena": z.number().int(), "elementos": z.array(z.object({ "id_cuarentena": z.string(), "movido_en": z.string().datetime({ offset: true }), "ruta_original": z.string(), "tamano_bytes": z.number().int() }).strict()) }).strict();
export type QuarantineSalida = z.infer<typeof QuarantineSalida>;

export const ReniceEntrada = z.object({ "confirmacion": z.literal(true), "id_recomendacion": z.string() }).strict();
export type ReniceEntrada = z.infer<typeof ReniceEntrada>;

export const ReniceSalida = z.object({ "id_recomendacion": z.string(), "nice_anterior": z.number().int(), "nice_nuevo": z.number().int(), "pid": z.number().int() }).strict();
export type ReniceSalida = z.infer<typeof ReniceSalida>;

export const RestoreEntrada = z.object({ "id_cuarentena": z.string() }).strict();
export type RestoreEntrada = z.infer<typeof RestoreEntrada>;

export const RestoreSalida = z.object({ "id_cuarentena": z.string(), "ruta_restaurada": z.string() }).strict();
export type RestoreSalida = z.infer<typeof RestoreSalida>;

export const ResultadoApply = z.object({ "error": z.union([z.string(), z.null()]), "estado": z.enum(["ok","error"]), "id": z.string(), "id_cuarentena": z.union([z.string(), z.null()]) }).strict();
export type ResultadoApply = z.infer<typeof ResultadoApply>;

export const Riesgo = z.enum(["bajo","medio","alto"]);
export type Riesgo = z.infer<typeof Riesgo>;

export const VaciarEntrada = z.object({ "confirmar": z.literal(true) }).strict();
export type VaciarEntrada = z.infer<typeof VaciarEntrada>;

export const VaciarSalida = z.object({ "bytes_liberados": z.number().int(), "eliminados": z.number().int() }).strict();
export type VaciarSalida = z.infer<typeof VaciarSalida>;
