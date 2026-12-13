// GENERADO por ui/scripts/generar-contrato.ts desde contracts/liberacion_v1.schema.json.
// No editar a mano: corre `bun run contrato`.

import { z } from "zod";

export const AnalisisLiberacionEntrada = z.object({ "consentimiento": z.any().default(null), "harness": z.string(), "recurso": z.enum(["cpu","ram"]) }).strict();
export type AnalisisLiberacionEntrada = z.infer<typeof AnalisisLiberacionEntrada>;

export const AnalisisLiberacionV1 = z.object({ "harness": z.string(), "procesos": z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.string().datetime({ offset: true }), "dependientes": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict()), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int(), "que_es": z.string().max(400), "riesgo": z.enum(["bajo","medio","alto"]), "si_se_baja": z.string().max(400), "si_se_cierra": z.string().max(400) }).strict()).max(5), "recurso": z.enum(["cpu","ram"]), "schema": z.literal("liberacion@1") }).strict();
export type AnalisisLiberacionV1 = z.infer<typeof AnalisisLiberacionV1>;

export const AnalisisProceso = z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.string().datetime({ offset: true }), "dependientes": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict()), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int(), "que_es": z.string().max(400), "riesgo": z.enum(["bajo","medio","alto"]), "si_se_baja": z.string().max(400), "si_se_cierra": z.string().max(400) }).strict();
export type AnalisisProceso = z.infer<typeof AnalisisProceso>;

export const AuditoriaSalida = z.object({ "entradas": z.array(z.object({ "accion": z.enum(["renice","cerrar_proceso"]), "dependientes": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict()), z.null()]), "fecha": z.string().datetime({ offset: true }), "nombre": z.string(), "pid": z.number().int(), "prioridad_anterior": z.union([z.number().int(), z.null()]), "prioridad_nueva": z.union([z.number().int(), z.null()]), "recurso": z.enum(["cpu","ram"]), "resultado": z.string(), "riesgo": z.union([z.enum(["bajo","medio","alto"]), z.null()]) }).strict()) }).strict();
export type AuditoriaSalida = z.infer<typeof AuditoriaSalida>;

export const CerrarEntrada = z.object({ "confirmacion": z.literal(true), "id_analisis": z.string(), "pid": z.number().int() }).strict();
export type CerrarEntrada = z.infer<typeof CerrarEntrada>;

export const CerrarSalida = z.object({ "nombre": z.string(), "pid": z.number().int(), "senal": z.literal("SIGTERM"), "terminado": z.boolean() }).strict();
export type CerrarSalida = z.infer<typeof CerrarSalida>;

export const Dependiente = z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict();
export type Dependiente = z.infer<typeof Dependiente>;

export const EntradaAuditoria = z.object({ "accion": z.enum(["renice","cerrar_proceso"]), "dependientes": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict()), z.null()]), "fecha": z.string().datetime({ offset: true }), "nombre": z.string(), "pid": z.number().int(), "prioridad_anterior": z.union([z.number().int(), z.null()]), "prioridad_nueva": z.union([z.number().int(), z.null()]), "recurso": z.enum(["cpu","ram"]), "resultado": z.string(), "riesgo": z.union([z.enum(["bajo","medio","alto"]), z.null()]) }).strict();
export type EntradaAuditoria = z.infer<typeof EntradaAuditoria>;

export const JobLiberacionSalida = z.object({ "analisis": z.union([z.object({ "harness": z.string(), "procesos": z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.string().datetime({ offset: true }), "dependientes": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int(), "relacion": z.enum(["padre","hijo"]) }).strict()), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int(), "que_es": z.string().max(400), "riesgo": z.enum(["bajo","medio","alto"]), "si_se_baja": z.string().max(400), "si_se_cierra": z.string().max(400) }).strict()).max(5), "recurso": z.enum(["cpu","ram"]), "schema": z.literal("liberacion@1") }).strict(), z.null()]).default(null), "detalle": z.union([z.string(), z.null()]).default(null), "estado": z.enum(["pendiente","listo","error","cancelado"]), "id": z.string() }).strict();
export type JobLiberacionSalida = z.infer<typeof JobLiberacionSalida>;

export const ReniceLiberacionEntrada = z.object({ "confirmacion": z.literal(true), "id_analisis": z.string(), "pid": z.number().int() }).strict();
export type ReniceLiberacionEntrada = z.infer<typeof ReniceLiberacionEntrada>;

export const ReniceLiberacionSalida = z.object({ "nice_anterior": z.number().int(), "nice_nuevo": z.number().int(), "nombre": z.string(), "pid": z.number().int() }).strict();
export type ReniceLiberacionSalida = z.infer<typeof ReniceLiberacionSalida>;

export const Riesgo = z.enum(["bajo","medio","alto"]);
export type Riesgo = z.infer<typeof Riesgo>;
