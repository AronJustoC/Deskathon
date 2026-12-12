import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStream } from "../src/api/useStream";
import report from "./fixtures/report.json";

class FakeEventSource {
  static instancias: FakeEventSource[] = [];
  oyentes = new Map<string, Set<(e: Event) => void>>();
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
  constructor(public url: string) {
    FakeEventSource.instancias.push(this);
    orden.push("open");
  }
  addEventListener(t: string, f: (e: Event) => void) {
    if (!this.oyentes.has(t)) this.oyentes.set(t, new Set());
    this.oyentes.get(t)?.add(f);
  }
  removeEventListener(t: string, f: (e: Event) => void) {
    this.oyentes.get(t)?.delete(f);
  }
  emitir(data: string) {
    for (const f of this.oyentes.get("snapshot") ?? [])
      f(new MessageEvent("snapshot", { data }));
  }
}

let orden: string[] = [];
const visibilidad = (v: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", {
    value: v,
    configurable: true,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  orden = [];
  FakeEventSource.instancias = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  Object.defineProperty(document, "visibilityState", {
    value: "visible",
    configurable: true,
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const alVolver = () => {
  orden.push("alVolver");
  return Promise.resolve();
};
const ultimo = () => FakeEventSource.instancias.at(-1) as FakeEventSource;

describe("useStream", () => {
  it("visible: alVolver antes de abrir EventSource", async () => {
    renderHook(() => useStream({ alVolver }));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    expect(orden).toEqual(["alVolver", "open"]);
    expect(ultimo().url).toBe("/api/v1/stream");
  });

  it("hidden al montar: no abre", async () => {
    visibilidad("hidden");
    renderHook(() => useStream({ alVolver }));
    await act(async () => {});
    expect(FakeEventSource.instancias).toHaveLength(0);
    expect(orden).toEqual([]);
  });

  it("al ocultar cierra; al volver llama alVolver antes de reabrir", async () => {
    renderHook(() => useStream({ alVolver }));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    const primero = ultimo();
    act(() => visibilidad("hidden"));
    expect(primero.close).toHaveBeenCalledTimes(1);
    orden.length = 0;
    act(() => visibilidad("visible"));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(2));
    expect(orden).toEqual(["alVolver", "open"]);
  });

  it("evento válido actualiza vivo; inválido no lo cambia", async () => {
    const { result } = renderHook(() => useStream({ alVolver }));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    act(() => ultimo().emitir(JSON.stringify(report)));
    expect(result.current.vivo?.report_id).toBe(report.report_id);
    const antes = result.current.vivo;
    act(() => ultimo().emitir(JSON.stringify({ ...report, schema: "x" })));
    act(() => ultimo().emitir("no es json"));
    expect(result.current.vivo).toBe(antes);
  });

  it("conectado sigue a open y error", async () => {
    const { result } = renderHook(() => useStream({ alVolver }));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    act(() => ultimo().onopen?.());
    expect(result.current.conectado).toBe(true);
    act(() => ultimo().onerror?.());
    expect(result.current.conectado).toBe(false);
  });

  it("ocultar mientras alVolver está pendiente no abre", async () => {
    let soltar = () => {};
    const lento = () => new Promise<void>((r) => (soltar = r));
    renderHook(() => useStream({ alVolver: lento }));
    act(() => visibilidad("hidden"));
    await act(async () => soltar());
    expect(FakeEventSource.instancias).toHaveLength(0);
  });

  it("al desmontar cierra y quita listener", async () => {
    const { unmount } = renderHook(() => useStream({ alVolver }));
    await waitFor(() => expect(FakeEventSource.instancias).toHaveLength(1));
    const es = ultimo();
    unmount();
    expect(es.close).toHaveBeenCalledTimes(1);
    expect(es.oyentes.get("snapshot")?.size).toBe(0);
    visibilidad("hidden");
    visibilidad("visible");
    await act(async () => {});
    expect(FakeEventSource.instancias).toHaveLength(1);
  });
});
