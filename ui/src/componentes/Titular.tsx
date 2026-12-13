import { RECURSOS, type Recurso, UMBRAL_ATENCION } from "@/lib/recursos";
import { textos } from "@/textos/es";

const t = textos.dashboard;

export function Titular({
  porcentajes,
}: {
  porcentajes: Record<Recurso, number | null>;
}) {
  const critico = RECURSOS.filter(
    (r) => (porcentajes[r] ?? 0) >= UMBRAL_ATENCION,
  ).sort((a, b) => (porcentajes[b] ?? 0) - (porcentajes[a] ?? 0))[0];
  return (
    <h2 className="text-[40px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#8A8A9E] max-sm:text-[32px]">
      {critico ? (
        <>
          {t.titular_pero}
          <strong className="font-semibold text-[#1F1F2E]">
            {t.atencion_frase[critico]}
          </strong>
        </>
      ) : (
        <>
          {t.titular_bien}
          <strong className="font-semibold text-[#1F1F2E]">
            {t.titular_bien_fuerte}
          </strong>
        </>
      )}
    </h2>
  );
}
