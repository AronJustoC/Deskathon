import { useState } from "react";
import { mensajeDeError, restaurar } from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import type { QuarantineSalida } from "@/contrato/api_v1";
import { formatoBytes, formatoFecha } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.cuarentena;

interface Props {
  datos: QuarantineSalida | null;
  onRestaurado: () => void;
}

export function Cuarentena({ datos, onRestaurado }: Props) {
  const [restaurando, setRestaurando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    id: string;
    texto: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function alRestaurar(id: string) {
    setRestaurando(id);
    setResultado(null);
    setError(null);
    try {
      const salida = await restaurar(id);
      setResultado({ id, texto: salida.ruta_restaurada });
      onRestaurado();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setRestaurando(null);
    }
  }

  return (
    <section>
      <h3 className="font-semibold text-[17px]">{t.titulo}</h3>
      <p>{`${t.bytes_en_cuarentena}: ${formatoBytes(datos?.bytes_en_cuarentena ?? null)}`}</p>
      {error && <p role="alert">{error}</p>}
      {!datos || datos.elementos.length === 0 ? (
        <p>{t.vacia}</p>
      ) : (
        <ul className="space-y-2">
          {datos.elementos.map((elemento) => (
            <li
              key={elemento.id_cuarentena}
              className="space-y-2 rounded-2xl bg-[#F5F0E8] p-4"
            >
              <dl className="text-sm">
                <dt>{t.ruta_original}</dt>
                <dd>{elemento.ruta_original}</dd>
                <dt>{t.tamano}</dt>
                <dd>{formatoBytes(elemento.tamano_bytes)}</dd>
                <dt>{t.movido_en}</dt>
                <dd>{formatoFecha(elemento.movido_en)}</dd>
              </dl>
              <Button
                disabled={restaurando !== null}
                onClick={() => void alRestaurar(elemento.id_cuarentena)}
              >
                {restaurando === elemento.id_cuarentena
                  ? t.restaurando
                  : t.restaurar}
              </Button>
              {resultado?.id === elemento.id_cuarentena && (
                <p role="status">{`${t.restaurado}: ${resultado.texto}`}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
