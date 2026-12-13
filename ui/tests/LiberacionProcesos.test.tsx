import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as cliente from "../src/api/cliente";
import type { AnalisisProceso } from "../src/contrato/liberacion_v1";
import { textos } from "../src/textos/es";
import { LiberacionProcesos } from "../src/zonas/LiberacionProcesos";

const t = textos.liberacion;

const proceso: AnalisisProceso = {
  pid: 4321,
  nombre: "chrome",
  cpu_porcentaje: 35,
  memoria_bytes: 900_000_000,
  create_time: "2026-12-12T10:00:00+00:00",
  que_es: "Navegador con muchas pestañas abiertas.",
  si_se_baja: "La página responde más lento en segundo plano.",
  si_se_cierra: "Se pierden las pestañas sin guardar.",
  riesgo: "medio",
  dependientes: [{ nombre: "chrome-renderer", pid: 4400, relacion: "hijo" }],
};

const analisis = (recurso: "cpu" | "ram", procesos = [proceso]) => ({
  id: "job-1",
  analisis: {
    schema: "liberacion@1" as const,
    recurso,
    harness: "claude",
    procesos,
  },
});

async function analizar(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.click(await screen.findByRole("button", { name: t.analizar }));
  await usuario.click(
    await screen.findByRole("button", { name: textos.analisis.aceptar }),
  );
}

describe("LiberacionProcesos", () => {
  beforeEach(() => {
    // El consentimiento se recuerda por sesión: cada prueba empieza sin él.
    sessionStorage.clear();
    vi.spyOn(cliente, "obtenerHarnesses").mockResolvedValue([
      { nombre: "claude", disponible: true },
    ]);
    vi.spyOn(cliente, "obtenerAuditoria").mockResolvedValue({ entradas: [] });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("sin análisis no muestra procesos", async () => {
    render(<LiberacionProcesos recurso="ram" />);
    expect(await screen.findByText(t.sin_analisis)).toBeTruthy();
    expect(screen.queryByText("chrome")).toBeNull();
  });

  it("en CPU, bajar prioridad está habilitado", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("cpu"));
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="cpu" />);
    await analizar(usuario);
    const bajar = await screen.findByRole("button", { name: t.liberar_cpu });
    expect((bajar as HTMLButtonElement).disabled).toBe(false);
  });

  it("confirmar bajar prioridad llama a renice con (id, pid) y muestra el resultado", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("cpu"));
    const renice = vi.spyOn(cliente, "reniceLiberacion").mockResolvedValue({
      pid: 4321,
      nombre: "chrome",
      nice_anterior: 0,
      nice_nuevo: 10,
    });
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="cpu" />);
    await analizar(usuario);
    await usuario.click(
      await screen.findByRole("button", { name: t.liberar_cpu }),
    );
    expect(await screen.findByText(t.bajar_aviso)).toBeTruthy();
    expect(renice).not.toHaveBeenCalled();
    await usuario.click(
      screen.getByRole("button", { name: t.confirmar_bajar }),
    );
    await waitFor(() => expect(renice).toHaveBeenCalledWith("job-1", 4321));
    expect(
      await screen.findByText(`${t.prioridad_ajustada} (nice 0 → 10)`),
    ).toBeTruthy();
  });

  it("cancelar bajar prioridad no llama a la API", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("cpu"));
    const renice = vi.spyOn(cliente, "reniceLiberacion");
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="cpu" />);
    await analizar(usuario);
    await usuario.click(
      await screen.findByRole("button", { name: t.liberar_cpu }),
    );
    await usuario.click(screen.getByRole("button", { name: t.cancelar }));
    expect(renice).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: t.liberar_cpu })).toBeTruthy();
  });

  it("proceso_cambiado limpia el análisis y pide volver a analizar", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("cpu"));
    vi.spyOn(cliente, "reniceLiberacion").mockRejectedValue(
      new cliente.ErrorApi("proceso_cambiado", 409),
    );
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="cpu" />);
    await analizar(usuario);
    await usuario.click(
      await screen.findByRole("button", { name: t.liberar_cpu }),
    );
    await usuario.click(
      screen.getByRole("button", { name: t.confirmar_bajar }),
    );
    expect(
      await screen.findByText(new RegExp(textos.errores.proceso_cambiado)),
    ).toBeTruthy();
    expect(screen.queryByText("chrome")).toBeNull();
  });

  it("en RAM no aparece bajar prioridad", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("ram"));
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    await screen.findByRole("button", { name: t.liberar_ram });
    expect(screen.queryByRole("button", { name: t.liberar_cpu })).toBeNull();
  });

  it("cerrar exige dos pasos y casilla antes de llamar a la API", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("ram"));
    const cerrar = vi.spyOn(cliente, "cerrarProceso").mockResolvedValue({
      nombre: "chrome",
      pid: 4321,
      senal: "SIGTERM",
      terminado: true,
    });
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    await usuario.click(
      await screen.findByRole("button", { name: t.liberar_ram }),
    );

    // Paso 1: aviso y continuar; todavía no se llama a la API.
    expect(await screen.findByText(t.paso1_aviso)).toBeTruthy();
    expect(cerrar).not.toHaveBeenCalled();
    await usuario.click(screen.getByRole("button", { name: t.continuar }));

    // Paso 2: Cerrar exige la casilla.
    const botonCerrar = screen.getByRole("button", { name: t.cerrar });
    expect((botonCerrar as HTMLButtonElement).disabled).toBe(true);
    await usuario.click(screen.getByRole("checkbox"));
    expect((botonCerrar as HTMLButtonElement).disabled).toBe(false);
    await usuario.click(botonCerrar);

    await waitFor(() => expect(cerrar).toHaveBeenCalledWith("job-1", 4321));
    expect(await screen.findByText(t.aplicado)).toBeTruthy();
  });

  it("analizando: el botón dice Analizando… y queda ocupado", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockReturnValue(
      new Promise(() => undefined),
    );
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    const boton = await screen.findByRole("button", { name: t.analizando });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute("aria-busy", "true");
  });

  it("acceso denegado muestra un texto legible, no el error inesperado", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockRejectedValue(
      new cliente.ErrorApi("acceso_denegado", 403),
    );
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent(textos.errores.acceso_denegado);
    expect(alerta).not.toHaveTextContent(textos.errores.desconocido);
  });

  it("el mensaje real del asistente se muestra tal cual", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockRejectedValue(
      new cliente.ErrorAgente("El asistente no respondió a tiempo"),
    );
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="cpu" />);
    await analizar(usuario);
    const alerta = await screen.findByRole("alert");
    expect(alerta).toHaveTextContent("El asistente no respondió a tiempo");
    expect(alerta).not.toHaveTextContent(textos.errores.desconocido);
  });

  it("sin aceptar el consentimiento no se analiza; aceptar lo recuerda en la sesión", async () => {
    const analizarMock = vi
      .spyOn(cliente, "analizarLiberacion")
      .mockResolvedValue(analisis("ram"));
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await usuario.click(
      await screen.findByRole("button", { name: t.analizar }),
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    await usuario.click(screen.getByRole("button", { name: t.cancelar }));
    expect(analizarMock).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: t.analizar }));
    await usuario.click(
      screen.getByRole("button", { name: textos.analisis.aceptar }),
    );
    await screen.findByText("chrome");
    expect(analizarMock).toHaveBeenCalledTimes(1);

    // Ya aceptado: el siguiente análisis arranca sin volver a preguntar.
    await usuario.click(screen.getByRole("button", { name: t.analizar }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(analizarMock).toHaveBeenCalledTimes(2));
  });

  it("las propuestas usan la misma tarjeta que disco y muestran el consumo", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(analisis("ram"));
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    const titulo = await screen.findByRole("heading", { level: 5 });
    expect(titulo).toHaveTextContent("chrome");
    expect(titulo).toHaveTextContent("PID 4321");
    expect(titulo).toHaveTextContent("858");
    expect(screen.getByText(textos.recomendaciones.riesgo.medio)).toBeTruthy();
    // En memoria no se ofrece bajar prioridad, así que no se explica.
    expect(screen.queryByText(t.si_se_baja)).toBeNull();
    expect(screen.getByText(t.si_se_cierra)).toBeTruthy();
  });

  it("muestra dependientes no verificables cuando la lista es null", async () => {
    vi.spyOn(cliente, "analizarLiberacion").mockResolvedValue(
      analisis("ram", [{ ...proceso, dependientes: null }]),
    );
    const usuario = userEvent.setup();
    render(<LiberacionProcesos recurso="ram" />);
    await analizar(usuario);
    expect(await screen.findByText(t.dependientes_no_verificable)).toBeTruthy();
  });
});
