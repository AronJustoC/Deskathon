import { useEffect, useRef, useState } from "react";
import { ReportV1 } from "../contrato/report_v1";

type Opciones = { alVolver: () => Promise<void> | void };

// D4: con la pestaña visible, primero alVolver (snapshot), luego EventSource.
export function useStream({ alVolver }: Opciones) {
  const [vivo, setVivo] = useState<ReportV1 | null>(null);
  const [conectado, setConectado] = useState(false);
  const alVolverRef = useRef(alVolver);
  alVolverRef.current = alVolver;

  useEffect(() => {
    let es: EventSource | null = null;
    let turno = 0; // invalida alVolver pendientes si cambia la visibilidad

    const alSnapshot = (ev: Event) => {
      try {
        const r = ReportV1.safeParse(JSON.parse((ev as MessageEvent).data));
        if (r.success) setVivo(r.data);
      } catch {
        // JSON inválido: se descarta
      }
    };

    const cerrar = () => {
      es?.removeEventListener("snapshot", alSnapshot);
      es?.close();
      es = null;
      setConectado(false);
    };

    const abrir = async () => {
      const mio = ++turno;
      cerrar();
      try {
        await alVolverRef.current();
      } catch {
        // el stream sigue aunque falle la recarga
      }
      if (mio !== turno) return;
      const nuevo = new EventSource("/api/v1/stream");
      nuevo.addEventListener("snapshot", alSnapshot);
      nuevo.onopen = () => setConectado(true);
      nuevo.onerror = () => setConectado(false);
      es = nuevo;
    };

    const alCambiarVisibilidad = () => {
      if (document.visibilityState === "visible") void abrir();
      else {
        turno++;
        cerrar();
      }
    };

    alCambiarVisibilidad();
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      turno++;
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      cerrar();
    };
  }, []);

  return { vivo, conectado };
}
