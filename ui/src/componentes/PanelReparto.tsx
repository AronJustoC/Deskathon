import { Dona } from "@/componentes/graficos/Dona";
import { COLOR, PISTA } from "@/componentes/graficos/paleta";
import { Panel } from "@/componentes/Panel";
import type { ReportV1 } from "@/contrato/report_v1";
import { type Recurso, repartoRecurso } from "@/lib/recursos";
import { textos } from "@/textos/es";

const t = textos.dashboard;

/** Dona usado/libre del recurso, con su leyenda. */
export function PanelReparto({
  informe,
  recurso,
}: {
  informe: ReportV1;
  recurso: Recurso;
}) {
  const reparto = repartoRecurso(informe, recurso);
  return (
    <Panel
      className="space-y-4"
      titulo={t.reparto[recurso]}
      estado={reparto == null ? { tipo: "no_disponible" } : undefined}
    >
      {reparto && (
        <>
          <div className="flex justify-center">
            <Dona
              etiqueta={`${t.reparto[recurso]}: ${t.usado} ${reparto.textoUsado}, ${t.libre} ${reparto.textoLibre}`}
              sectores={[
                {
                  nombre: t.usado,
                  valor: reparto.usado,
                  color: COLOR[recurso],
                },
                { nombre: t.libre, valor: reparto.libre, color: PISTA },
              ]}
            >
              <span className="text-[20px] font-semibold">
                {reparto.textoLibre}
              </span>
              <span className="text-[14px] text-[#6B6B80]">{t.libre}</span>
            </Dona>
          </div>
          <ul className="space-y-1 text-[15px]">
            <li className="flex justify-between">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ background: COLOR[recurso] }}
                />
                {t.usado}
              </span>
              <span>{reparto.textoUsado}</span>
            </li>
            <li className="flex justify-between">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full bg-[#9A9AAE]/40"
                />
                {t.libre}
              </span>
              <span>{reparto.textoLibre}</span>
            </li>
          </ul>
        </>
      )}
    </Panel>
  );
}
