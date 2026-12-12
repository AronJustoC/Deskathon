// GENERADO por ui/scripts/generar-contrato.ts desde contracts/report_v1.schema.json.
// No editar a mano: corre `bun run contrato`.

import { z } from "zod";

export const Accion = z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]);
export type Accion = z.infer<typeof Accion>;

export const Consecuencias = z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) });
export type Consecuencias = z.infer<typeof Consecuencias>;

export const Cpu = z.object({ "nucleos": z.union([z.number().int(), z.null()]), "porcentaje": z.union([z.number().gte(0).lte(100), z.null()]) });
export type Cpu = z.infer<typeof Cpu>;

export const Cuarentena = z.object({ "bytes_en_cuarentena": z.union([z.number().int(), z.null()]), "elementos": z.union([z.number().int(), z.null()]) });
export type Cuarentena = z.infer<typeof Cuarentena>;

export const Disco = z.object({ "libre_bytes": z.union([z.number().int(), z.null()]), "punto_montaje": z.union([z.string(), z.null()]), "total_bytes": z.union([z.number().int(), z.null()]) });
export type Disco = z.infer<typeof Disco>;

export const Metrica = z.enum(["uss_bytes","cpu_porcentaje_nucleo","swap_porcentaje","ram_porcentaje","psi_some_avg10","psi_some_avg60","psi_full_avg60","procesos_zombi"]);
export type Metrica = z.infer<typeof Metrica>;

export const OcupacionCarpeta = z.object({ "bytes": z.number().int().gte(0), "nombre": z.string() });
export type OcupacionCarpeta = z.infer<typeof OcupacionCarpeta>;

export const ProcesoAbierto = z.object({ "nombre": z.string(), "pid": z.number().int() });
export type ProcesoAbierto = z.infer<typeof ProcesoAbierto>;

export const Procesos = z.object({ "top": z.union([z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() })), z.null()]), "total": z.union([z.number().int(), z.null()]) });
export type Procesos = z.infer<typeof Procesos>;

export const ProcesoSistema = z.object({ "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "nombre": z.string(), "pid": z.number().int() });
export type ProcesoSistema = z.infer<typeof ProcesoSistema>;

export const ProcesoTop = z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() });
export type ProcesoTop = z.infer<typeof ProcesoTop>;

export const Ram = z.object({ "total_bytes": z.union([z.number().int(), z.null()]), "usado_bytes": z.union([z.number().int(), z.null()]) });
export type Ram = z.infer<typeof Ram>;

export const Recomendacion = z.object({ "beneficio_texto": z.string(), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "ruta": z.string(), "tamano_bytes": z.number().int(), "tipo": z.enum(["cache","instalador","archivo_grande"]) });
export type Recomendacion = z.infer<typeof Recomendacion>;

export const RecomendacionSistema = z.object({ "accion": z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), "beneficio_texto": z.string(), "id": z.string(), "metrica": z.enum(["uss_bytes","cpu_porcentaje_nucleo","swap_porcentaje","ram_porcentaje","psi_some_avg10","psi_some_avg60","psi_full_avg60","procesos_zombi"]), "pid_padre": z.union([z.number().int(), z.null()]), "proceso": z.union([z.object({ "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "nombre": z.string(), "pid": z.number().int() }), z.null()]), "reversible": z.boolean(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "tipo": z.enum(["memoria_proceso","cpu_sostenida","segundo_plano","proceso_zombi","swap_alto","riesgo_oom","presion_memoria","presion_cpu"]), "umbral": z.number(), "valor": z.number(), "ventana_s": z.union([z.number().int(), z.null()]) });
export type RecomendacionSistema = z.infer<typeof RecomendacionSistema>;

export const ReportV1 = z.object({ "cpu": z.union([z.object({ "nucleos": z.union([z.number().int(), z.null()]), "porcentaje": z.union([z.number().gte(0).lte(100), z.null()]) }), z.null()]), "cuarentena": z.union([z.object({ "bytes_en_cuarentena": z.union([z.number().int(), z.null()]), "elementos": z.union([z.number().int(), z.null()]) }), z.null()]), "disco": z.union([z.object({ "libre_bytes": z.union([z.number().int(), z.null()]), "punto_montaje": z.union([z.string(), z.null()]), "total_bytes": z.union([z.number().int(), z.null()]) }), z.null()]), "generado_en": z.string().datetime({ offset: true }), "incompleto": z.boolean().default(false), "machine_id": z.string().uuid(), "no_disponible": z.record(z.string(), z.string()), "ocupacion_disco": z.union([z.array(z.object({ "bytes": z.number().int().gte(0), "nombre": z.string() })).max(6), z.null()]).default(null), "procesos": z.union([z.object({ "top": z.union([z.array(z.object({ "cpu_porcentaje": z.union([z.number(), z.null()]), "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "memoria_bytes": z.union([z.number().int(), z.null()]), "nombre": z.string(), "pid": z.number().int() })), z.null()]), "total": z.union([z.number().int(), z.null()]) }), z.null()]), "ram": z.union([z.object({ "total_bytes": z.union([z.number().int(), z.null()]), "usado_bytes": z.union([z.number().int(), z.null()]) }), z.null()]), "recomendaciones": z.union([z.array(z.object({ "beneficio_texto": z.string(), "consecuencias": z.union([z.object({ "procesos_abiertos": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]), "programas": z.union([z.array(z.object({ "nombre": z.string(), "pid": z.number().int() })), z.null()]) }), z.null()]), "id": z.string(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "ruta": z.string(), "tamano_bytes": z.number().int(), "tipo": z.enum(["cache","instalador","archivo_grande"]) })), z.null()]), "recomendaciones_sistema": z.union([z.array(z.object({ "accion": z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), "beneficio_texto": z.string(), "id": z.string(), "metrica": z.enum(["uss_bytes","cpu_porcentaje_nucleo","swap_porcentaje","ram_porcentaje","psi_some_avg10","psi_some_avg60","psi_full_avg60","procesos_zombi"]), "pid_padre": z.union([z.number().int(), z.null()]), "proceso": z.union([z.object({ "create_time": z.union([z.string().datetime({ offset: true }), z.null()]), "nombre": z.string(), "pid": z.number().int() }), z.null()]), "reversible": z.boolean(), "riesgo": z.enum(["bajo","medio","alto"]), "riesgo_texto": z.string(), "tipo": z.enum(["memoria_proceso","cpu_sostenida","segundo_plano","proceso_zombi","swap_alto","riesgo_oom","presion_memoria","presion_cpu"]), "umbral": z.number(), "valor": z.number(), "ventana_s": z.union([z.number().int(), z.null()]) })), z.null()]).default(null), "report_id": z.string().uuid(), "schema": z.literal("report@1"), "so": z.enum(["linux","windows","macos"]) });
export type ReportV1 = z.infer<typeof ReportV1>;

export const Riesgo = z.enum(["bajo","medio","alto"]);
export type Riesgo = z.infer<typeof Riesgo>;

export const So = z.enum(["linux","windows","macos"]);
export type So = z.infer<typeof So>;

export const Tipo = z.enum(["cache","instalador","archivo_grande"]);
export type Tipo = z.infer<typeof Tipo>;

export const TipoSistema = z.enum(["memoria_proceso","cpu_sostenida","segundo_plano","proceso_zombi","swap_alto","riesgo_oom","presion_memoria","presion_cpu"]);
export type TipoSistema = z.infer<typeof TipoSistema>;
