// Genera ui/src/contrato/*.ts (zod) desde contracts/*.schema.json. Ver D3 del plan H7.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import $RefParser from "@apidevtools/json-schema-ref-parser";
import { jsonSchemaToZod } from "json-schema-to-zod";

const raiz = path.resolve(import.meta.dirname, "../..");
const salida = path.resolve(import.meta.dirname, "../src/contrato");

// archivo de entrada -> archivo de salida; el raíz de report_v1 se exporta como ReportV1 (su title)
const contratos = [
  ["report_v1.schema.json", "report_v1.ts"],
  ["analisis_v1.schema.json", "analisis_v1.ts"],
  ["api_v1.schema.json", "api_v1.ts"],
  ["liberacion_v1.schema.json", "liberacion_v1.ts"],
] as const;

type Esquema = { $defs?: Record<string, object>; title?: string };

async function generar(entrada: string, destino: string): Promise<void> {
  const ruta = path.join(raiz, "contracts", entrada);
  const crudo = JSON.parse(readFileSync(ruta, "utf8")) as Esquema;
  const { $defs = {}, ...resto } = (await $RefParser.dereference(
    crudo as never,
  )) as unknown as Esquema;
  const definiciones = Object.entries($defs);
  if (resto.title) definiciones.push([resto.title, resto]);

  const bloques = definiciones
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([nombre, esquema]) => {
      const expr = jsonSchemaToZod(esquema, { module: "none", noImport: true });
      return `export const ${nombre} = ${expr};\nexport type ${nombre} = z.infer<typeof ${nombre}>;`;
    });

  const cabecera = `// GENERADO por ui/scripts/generar-contrato.ts desde contracts/${entrada}.\n// No editar a mano: corre \`bun run contrato\`.\n\nimport { z } from "zod";\n\n`;
  mkdirSync(salida, { recursive: true });
  writeFileSync(
    path.join(salida, destino),
    `${cabecera}${bloques.join("\n\n")}\n`,
  );
}

for (const [entrada, destino] of contratos) await generar(entrada, destino);
