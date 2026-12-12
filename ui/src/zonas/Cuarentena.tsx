import { useState } from "react";
import {
  eliminarDeCuarentena,
  mensajeDeError,
  restaurar,
  vaciarCuarentena,
} from "@/api/cliente";
import { Button } from "@/componentes/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/componentes/ui/dialog";
import type { ElementoCuarentena, QuarantineSalida } from "@/contrato/api_v1";
import { formatoBytes, formatoFecha } from "@/formato";
import { textos } from "@/textos/es";

const t = textos.cuarentena;

interface Props {
  datos: QuarantineSalida | null;
  onCambio: () => void;
}

export function Cuarentena({ datos, onCambio }: Props) {
  const [restaurando, setRestaurando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    id: string;
    texto: string;
  } | null>(null);
  const [aEliminar, setAEliminar] = useState<ElementoCuarentena | null>(null);
  const [vaciarAbierto, setVaciarAbierto] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hayElementos = (datos?.elementos.length ?? 0) > 0;

  async function alRestaurar(id: string) {
    setRestaurando(id);
    setResultado(null);
    setAviso(null);
    setError(null);
    try {
      const salida = await restaurar(id);
      setResultado({ id, texto: salida.ruta_restaurada });
      onCambio();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setRestaurando(null);
    }
  }

  async function alEliminar() {
    if (!aEliminar) return;
    setProcesando(true);
    setResultado(null);
    setAviso(null);
    setError(null);
    try {
      const salida = await eliminarDeCuarentena(aEliminar.id_cuarentena);
      setAviso(`${t.eliminado}: ${formatoBytes(salida.bytes_liberados)}`);
      onCambio();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setProcesando(false);
      setAEliminar(null);
    }
  }

  async function alVaciar() {
    setProcesando(true);
    setResultado(null);
    setAviso(null);
    setError(null);
    try {
      const salida = await vaciarCuarentena();
      setAviso(
        `${t.vaciada}: ${salida.eliminados} · ${formatoBytes(salida.bytes_liberados)}`,
      );
      onCambio();
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setProcesando(false);
      setVaciarAbierto(false);
    }
  }

  return (
    <section>
      <h3 className="font-semibold text-[17px]">{t.titulo}</h3>
      <p>{`${t.bytes_en_cuarentena}: ${formatoBytes(datos?.bytes_en_cuarentena ?? null)}`}</p>
      <Button
        disabled={!hayElementos || procesando}
        onClick={() => setVaciarAbierto(true)}
      >
        {t.vaciar}
      </Button>
      {aviso && <p role="status">{aviso}</p>}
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
              <div className="flex gap-2">
                <Button
                  disabled={restaurando !== null || procesando}
                  onClick={() => void alRestaurar(elemento.id_cuarentena)}
                >
                  {restaurando === elemento.id_cuarentena
                    ? t.restaurando
                    : t.restaurar}
                </Button>
                <Button
                  disabled={restaurando !== null || procesando}
                  onClick={() => setAEliminar(elemento)}
                >
                  {t.eliminar}
                </Button>
              </div>
              {resultado?.id === elemento.id_cuarentena && (
                <p role="status">{`${t.restaurado}: ${resultado.texto}`}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={aEliminar !== null}
        onOpenChange={(open) => !open && setAEliminar(null)}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document
              .querySelector<HTMLButtonElement>("[data-cancelar]")
              ?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.confirmar_eliminar_titulo}</DialogTitle>
            <DialogDescription>{t.confirmar_eliminar_desc}</DialogDescription>
          </DialogHeader>
          {aEliminar && (
            <dl className="space-y-1 text-sm">
              <dt>{t.ruta_original}</dt>
              <dd>{aEliminar.ruta_original}</dd>
              <dt>{t.tamano}</dt>
              <dd>{formatoBytes(aEliminar.tamano_bytes)}</dd>
            </dl>
          )}
          <DialogFooter>
            <Button
              data-cancelar
              disabled={procesando}
              onClick={() => setAEliminar(null)}
            >
              {t.cancelar}
            </Button>
            <Button disabled={procesando} onClick={() => void alEliminar()}>
              {t.confirmar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={vaciarAbierto}
        onOpenChange={(open) => !open && setVaciarAbierto(false)}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document
              .querySelector<HTMLButtonElement>("[data-cancelar]")
              ?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.confirmar_vaciar_titulo}</DialogTitle>
            <DialogDescription>{t.confirmar_vaciar_desc}</DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            {`${datos?.elementos.length ?? 0} · ${formatoBytes(datos?.bytes_en_cuarentena ?? null)}`}
          </p>
          <DialogFooter>
            <Button
              data-cancelar
              disabled={procesando}
              onClick={() => setVaciarAbierto(false)}
            >
              {t.cancelar}
            </Button>
            <Button disabled={procesando} onClick={() => void alVaciar()}>
              {t.confirmar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
