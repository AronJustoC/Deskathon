import { BarraProgreso } from "@/components/ui/barra-progreso";

interface BarraUsoProps {
  etiqueta: string;
  valor: number;
  color: string;
  cifra: string;
}

export function BarraUso({ etiqueta, valor, color, cifra }: BarraUsoProps) {
  const porcentaje = Math.min(100, Math.max(0, valor));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 text-sm">
      <span className="truncate text-[#111827]">{etiqueta}</span>
      <span className="text-right text-[#4B5563]">{cifra}</span>
      <BarraProgreso aria-label={`${etiqueta}: ${porcentaje}%`} className="col-span-2" color={color} valor={porcentaje} />
    </div>
  );
}
