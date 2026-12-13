import type { ReportV1 } from "@/contrato/report_v1";
import type { Recurso } from "@/lib/recursos";
import { Dashboard } from "@/zonas/Dashboard";

/** /estado: lectura del equipo, en vivo, sin IA. */
export function PaginaEstado(props: {
  informe: ReportV1;
  historial: ReportV1[];
  onReconectar: () => void;
  reconectando: boolean;
  enVivo: boolean;
  recurso: Recurso;
  onElegirRecurso: (r: Recurso) => void;
}) {
  return <Dashboard {...props} />;
}
