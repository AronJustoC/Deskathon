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
    <section className="space-y-5">
      <p className="text-[#6B6B80] text-sm">{`${t.bytes_en_cuarentena}: ${formatoBytes(datos?.bytes_en_cuarentena ?? null)}`}</p>
      <Button
        variant="destructive"
        className="rounded-full px-6"
        disabled={!hayElementos || procesando}
        onClick={() => setVaciarAbierto(true)}
      >
        {t.vaciar}
      </Button>
      {aviso && (
        <p role="status" className="text-[#6B6B80] text-sm">
          {aviso}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[#C2410C] text-sm">
          {error}
        </p>
      )}
      {!datos || datos.elementos.length === 0 ? (
        <p className="text-[#6B6B80] text-sm">{t.vacia}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {datos.elementos.map((elemento) => (
            <li
              key={elemento.id_cuarentena}
              className="space-y-2 rounded-[22px] bg-white/70 p-5 ring-1 ring-white/80 shadow-[0_6px_20px_rgb(15_15_40/0.05)]"
            >
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl bg-[#F4F3F8] p-3 text-sm">
                <dt className="text-[#6B6B80]">{t.ruta_original}</dt>
                <dd className="break-all">{elemento.ruta_original}</dd>
                <dt className="text-[#6B6B80]">{t.tamano}</dt>
                <dd>{formatoBytes(elemento.tamano_bytes)}</dd>
                <dt className="text-[#6B6B80]">{t.movido_en}</dt>
                <dd>{formatoFecha(elemento.movido_en)}</dd>
              </dl>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  className="h-11 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DA] text-[15px] font-medium"
                  disabled={restaurando !== null || procesando}
                  onClick={() => void alRestaurar(elemento.id_cuarentena)}
                >
                  {restaurando === elemento.id_cuarentena
                    ? t.restaurando
                    : t.restaurar}
                </Button>
                <Button
                  variant="ghost"
                  className="h-11 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DA] text-[15px] font-medium"
                  disabled={restaurando !== null || procesando}
                  onClick={() => setAEliminar(elemento)}
                >
                  {t.eliminar}
                </Button>
              </div>
              {resultado?.id === elemento.id_cuarentena && (
                <p
                  role="status"
                  className="text-[#6B6B80] text-sm"
                >{`${t.restaurado}: ${resultado.texto}`}</p>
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
              variant="ghost"
              className="h-11 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DA] text-[15px] font-medium"
              disabled={procesando}
              onClick={() => setAEliminar(null)}
            >
              {t.cancelar}
            </Button>
            <Button
              variant="destructive"
              disabled={procesando}
              onClick={() => void alEliminar()}
            >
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
              variant="ghost"
              className="h-11 rounded-full bg-[#F5F0E8] hover:bg-[#EDE6DA] text-[15px] font-medium"
              disabled={procesando}
              onClick={() => setVaciarAbierto(false)}
            >
              {t.cancelar}
            </Button>
            <Button
              variant="destructive"
              disabled={procesando}
              onClick={() => void alVaciar()}
            >
              {t.confirmar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
