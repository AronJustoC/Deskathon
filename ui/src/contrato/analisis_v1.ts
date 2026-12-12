// GENERADO por ui/scripts/generar-contrato.ts desde contracts/analisis_v1.schema.json.
// No editar a mano: corre `bun run contrato`.

import { z } from "zod";

export const Accion = z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]);
export type Accion = z.infer<typeof Accion>;

export const AnalisisV1 = z.object({ "harness": z.string(), "propuestas": z.array(z.object({ "accion": z.union([z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), z.literal("mover_a_cuarentena")]), "justificacion": z.string().max(400), "orden": z.number().int().gte(1), "recomendacion_id": z.string() }).strict()), "schema": z.literal("analisis@1") }).strict();
export type AnalisisV1 = z.infer<typeof AnalisisV1>;

export const PropuestaAgente = z.object({ "accion": z.union([z.enum(["renice","cerrar_proceso","reiniciar_padre","activar_zram","solo_informar"]), z.literal("mover_a_cuarentena")]), "justificacion": z.string().max(400), "orden": z.number().int().gte(1), "recomendacion_id": z.string() }).strict();
export type PropuestaAgente = z.infer<typeof PropuestaAgente>;
