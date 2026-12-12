// GENERADO por ui/scripts/generar-contrato.ts desde contracts/report_v1.schema.json.
// No editar a mano: corre `bun run contrato`.

import { z } from "zod";

export const Consecuencias = z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) });
export type Consecuencias = z.infer<typeof Consecuencias>;

export const Cpu = z.object({ "nucleos": z.union([z.number().int(), z.null()]), "porcentaje": z.union([z.number().gte(0).lte(100), z.null()]) });
export type Cpu = z.infer<typeof Cpu>;

export const Cuarentena = z.object({ "bytes_en_cuarentena": z.union([z.number().int(), z.null()]), "elementos": z.union([z.number().int(), z.null()]) });
export type Cuarentena = z.infer<typeof Cuarentena>;

export const Disco = z.object({ "libre_bytes": z.union([z.number().int(), z.null()]), "punto_montaje": z.union([z.string(), z.null()]), "total_bytes": z.union([z.number().int(), z.null()]) });
export type Disco = z.infer<typeof Disco>;

export const ProcesoAbierto = z.object({ "nombre": z.string(), "pid": z.number().int() });
export type ProcesoAbierto = z.infer<typeof ProcesoAbierto>;

export const Procesos = z.object({ "top": z.union([z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() })), z.null()]), "total": z.union([z.number().int(), z.null()]) });
export type Procesos = z.infer<typeof Procesos>;

export const ProcesoTop = z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() });
export type ProcesoTop = z.infer<typeof ProcesoTop>;

export const Ram = z.object({ "total_bytes": z.union([z.number().int(), z.null()]), "usado_bytes": z.union([z.number().int(), z.null()]) });
export type Ram = z.infer<typeof Ram>;

export const Recomendacion = z.object({ "beneficio_texto": z.string(), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "ruta": z.string(), "tamano_bytes": z.number().int(), "tipo": z.enum(["cache","instalador","archivo_grande"]) });
export type Recomendacion = z.infer<typeof Recomendacion>;

export const ReportV1 = z.object({ "cpu": z.union([z.object({ "nucleos": z.union([z.number().int(), z.null()]), "porcentaje": z.union([z.number().gte(0).lte(100), z.null()]) }), z.null()]), "cuarentena": z.union([z.object({ "bytes_en_cuarentena": z.union([z.number().int(), z.null()]), "elementos": z.union([z.number().int(), z.null()]) }), z.null()]), "disco": z.union([z.object({ "libre_bytes": z.union([z.number().int(), z.null()]), "punto_montaje": z.union([z.string(), z.null()]), "total_bytes": z.union([z.number().int(), z.null()]) }), z.null()]), "generado_en": z.string().datetime({ offset: true }), "machine_id": z.string().uuid(), "no_disponible": z.record(z.string(), z.string()), "procesos": z.union([z.object({ "top": z.union([z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() })), z.null()]), "total": z.union([z.number().int(), z.null()]) }), z.null()]), "ram": z.union([z.object({ "total_bytes": z.union([z.number().int(), z.null()]), "usado_bytes": z.union([z.number().int(), z.null()]) }), z.null()]), "recomendaciones": z.union([z.array(z.object({ "beneficio_texto": z.string(), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "ruta": z.string(), "tamano_bytes": z.number().int(), "tipo": z.enum(["cache","instalador","archivo_grande"]) })), z.null()]), "report_id": z.string().uuid(), "schema": z.literal("report@1"), "so": z.enum(["linux","windows","macos"]) });
export type ReportV1 = z.infer<typeof ReportV1>;

export const Riesgo = z.enum(["bajo","medio","alto"]);
export type Riesgo = z.infer<typeof Riesgo>;

export const So = z.enum(["linux","windows","macos"]);
export type So = z.infer<typeof So>;

export const Tipo = z.enum(["cache","instalador","archivo_grande"]);
export type Tipo = z.infer<typeof Tipo>;
