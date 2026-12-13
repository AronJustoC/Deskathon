import { useCallback, useEffect, useRef, useState } from "react";
import { type Harness, mensajeDeError, obtenerHarnesses } from "@/api/cliente";

const claveConsentimiento = (harness: string) =>
  `analisis.consentimiento.${harness}`;
const yaAceptado = (harness: string) =>
  sessionStorage.getItem(claveConsentimiento(harness)) === "1";

/** Fases de un análisis con asistente, iguales para disco, memoria y CPU. */
export type EstadoAnalisis<T> =
  | { fase: "libre" }
  | { fase: "consentir" }
  | { fase: "analizando" }
  | { fase: "listo"; resultado: T }
  | { fase: "cancelado" }
  | { fase: "error"; mensaje: string }
  /** El resultado dejó de valer (proceso cambiado, análisis vencido): hay que repetirlo. */
  | { fase: "vencido"; mensaje: string };

/** Validez del análisis en el core (600 s): pasado eso no se reutiliza. */
const VIGENCIA_MS = 600_000;

interface Guardado {
  estado: EstadoAnalisis<unknown>;
  elegido: string;
  t: number;
}

/**
 * Caché de módulo por clave (recurso): sobrevive al desmontar al cambiar de
 * página, así el análisis (y uno en curso) no se repite ni se paga dos veces.
 * ponytail: solo memoria, se pierde al recargar; pasar a sessionStorage si hace falta.
 */
const cache = new Map<string, Guardado>();
/** Avisa a la instancia montada cuando un análisis lanzado por otra (ya desmontada) termina. */
const oyentes = new Set<(clave: string) => void>();

function leer(clave: string): Guardado | undefined {
  const g = cache.get(clave);
  if (g?.estado.fase === "listo" && Date.now() - g.t > VIGENCIA_MS) {
    cache.delete(clave);
    return undefined;
  }
  return g;
}

/** Solo para tests. */
export function limpiarCacheAnalisis() {
  for (const c of enCurso) c.abort();
  enCurso.clear();
  cache.clear();
}
/** Análisis vivos aunque su página esté desmontada. */
const enCurso = new Set<AbortController>();

interface Opciones<T> {
  /** Identifica el análisis guardado (p. ej. el recurso). */
  clave: string;
  /** Lanza el análisis; devuelve null si el job fue cancelado. `alCrear` recibe el id del job. */
  ejecutar: (
    harness: string,
    signal: AbortSignal,
    alCrear: (id: string) => void,
  ) => Promise<T | null>;
  /** Cancela en el servidor un job pendiente (mejor esfuerzo), si la API lo permite. */
  cancelar?: (id: string) => unknown;
  /** Se llama al llegar un resultado nuevo, antes de mostrarlo. */
  alListo?: (resultado: T) => void;
}

/**
 * Ciclo común del análisis con asistente: asistentes disponibles, consentimiento
 * (recordado por sesión y asistente), polling cancelable y estado de la fase.
 */
export function useAnalisis<T>(opciones: Opciones<T>) {
  const { clave } = opciones;
  const inicial = leer(clave);
  const [harnesses, setHarnesses] = useState<Harness[] | null>(null);
  const [elegido, setElegidoLocal] = useState(inicial?.elegido ?? "");
  const [estado, setEstadoLocal] = useState<EstadoAnalisis<T>>(
    (inicial?.estado as EstadoAnalisis<T>) ?? { fase: "libre" },
  );
  const abortar = useRef<AbortController | null>(null);
  const jobId = useRef<string | null>(null);
  const ultimas = useRef(opciones);
  useEffect(() => {
    ultimas.current = opciones;
  });

  // Escribe en la caché además del estado: un análisis que termina con la
  // página desmontada queda guardado para cuando el usuario vuelva.
  const setEstado = useCallback(
    (e: EstadoAnalisis<T>) => {
      const previo = cache.get(clave);
      cache.set(clave, {
        estado: e,
        elegido: previo?.elegido ?? "",
        t: Date.now(),
      });
      for (const avisar of oyentes) avisar(clave);
    },
    [clave],
  );
  useEffect(() => {
    const avisar = (c: string) => {
      const g = cache.get(c);
      if (c === clave && g) setEstadoLocal(g.estado as EstadoAnalisis<T>);
    };
    oyentes.add(avisar);
    return () => {
      oyentes.delete(avisar);
    };
  }, [clave]);
  const setElegido = useCallback(
    (nombre: string) => {
      const previo = cache.get(clave);
      cache.set(clave, {
        estado: previo?.estado ?? { fase: "libre" },
        elegido: nombre,
        t: previo?.t ?? Date.now(),
      });
      setElegidoLocal(nombre);
    },
    [clave],
  );

  /** Corta el polling y cancela en el servidor el job pendiente, si hay. */
  const soltar = useCallback(() => {
    abortar.current?.abort();
    if (jobId.current) void ultimas.current.cancelar?.(jobId.current);
    jobId.current = null;
  }, []);

  useEffect(() => {
    obtenerHarnesses()
      .then((hs) => {
        const disponibles = hs.filter((h) => h.disponible);
        setHarnesses(disponibles);
        // Conserva el asistente guardado si sigue disponible; si no, el primero.
        const guardado = cache.get(clave)?.elegido;
        if (!guardado || !disponibles.some((h) => h.nombre === guardado))
          setElegido(disponibles[0]?.nombre ?? "");
      })
      .catch(() => setHarnesses([]));
  }, [clave, setElegido]);

  // Al desmontar NO se cancela: el análisis en curso sigue y su resultado
  // queda en la caché. Solo se cancela al relanzar o cambiar de asistente.

  const correr = useCallback(
    async (harness: string) => {
      soltar();
      const control = new AbortController();
      abortar.current = control;
      enCurso.add(control);
      setEstado({ fase: "analizando" });
      try {
        const resultado = await ultimas.current.ejecutar(
          harness,
          control.signal,
          (id) => {
            jobId.current = id;
          },
        );
        if (control.signal.aborted) return;
        jobId.current = null;
        if (resultado === null) {
          setEstado({ fase: "cancelado" });
          return;
        }
        ultimas.current.alListo?.(resultado);
        setEstado({ fase: "listo", resultado });
      } catch (e) {
        if (control.signal.aborted) return;
        jobId.current = null;
        setEstado({ fase: "error", mensaje: mensajeDeError(e) });
      } finally {
        enCurso.delete(control);
      }
    },
    [soltar, setEstado],
  );

  return {
    harnesses,
    elegido,
    estado,
    /** Cambiar de asistente descarta el análisis en curso. */
    elegir(nombre: string) {
      soltar();
      setElegido(nombre);
      setEstado({ fase: "libre" });
    },
    pedir() {
      if (!elegido) return;
      if (yaAceptado(elegido)) void correr(elegido);
      else setEstado({ fase: "consentir" });
    },
    aceptar() {
      sessionStorage.setItem(claveConsentimiento(elegido), "1");
      void correr(elegido);
    },
    cancelarConsentimiento() {
      setEstado({ fase: "libre" });
    },
    /** Descarta el resultado: ya no vale y hay que volver a analizar. */
    invalidar(mensaje: string) {
      soltar();
      setEstado({ fase: "vencido", mensaje });
    },
  };
}

export type ControlAnalisis<T = unknown> = ReturnType<typeof useAnalisis<T>>;
