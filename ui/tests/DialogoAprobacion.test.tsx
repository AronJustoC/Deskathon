import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ErrorApi } from "../src/api/cliente";
import { textos } from "../src/textos/es";
import { DialogoAprobacion } from "../src/zonas/DialogoAprobacion";

const api = vi.hoisted(() => ({ crearPlan: vi.fn(), aplicarPlan: vi.fn() }));
vi.mock("../src/api/cliente", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/api/cliente")>();
  return { ...original, ...api };
});

const plan = {
  plan_id: "plan-123",
  elementos: [
    {
      id: "rec-001",
      ruta: "/home/demo/.cache/demo",
      tamano_bytes: 2147483648,
      accion: "mover_a_cuarentena" as const,
      destino: "<cuarentena>/rec-001",
      riesgo: "bajo" as const,
      consecuencias: { procesos_abiertos: [], programas: [] },
    },
  ],
};

beforeEach(() => {
  api.crearPlan.mockResolvedValue(plan);
  api.aplicarPlan.mockResolvedValue({ plan_id: "plan-123", resultados: [] });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function abrir(onAplicado = vi.fn()) {
  render(
    <DialogoAprobacion
      ids={["rec-001"]}
      abierto
      onCerrar={vi.fn()}
      onAplicado={onAplicado}
    />,
  );
  return onAplicado;
}

describe("DialogoAprobacion", () => {
  it("al abrir crea el plan, enfoca Cancelar y muestra ruta y destino", async () => {
    abrir();
    const cancelar = screen.getByRole("button", {
      name: textos.aprobacion.cancelar,
    });
    await waitFor(() => expect(cancelar).toHaveFocus());
    expect(api.crearPlan).toHaveBeenCalledWith(["rec-001"]);
    expect(screen.getByText(plan.elementos[0].ruta)).toBeInTheDocument();
    expect(screen.getByText(plan.elementos[0].destino)).toBeInTheDocument();
  });

  it("Cancelar cierra sin aplicar el plan", async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();
    render(
      <DialogoAprobacion
        ids={["rec-001"]}
        abierto
        onCerrar={onCerrar}
        onAplicado={vi.fn()}
      />,
    );
    await screen.findByText(plan.elementos[0].ruta);
    await user.click(
      screen.getByRole("button", { name: textos.aprobacion.cancelar }),
    );
    expect(onCerrar).toHaveBeenCalledOnce();
    expect(api.aplicarPlan).not.toHaveBeenCalled();
  });

  it("Confirmar aplica una vez usando el plan_id recibido", async () => {
    const user = userEvent.setup();
    const onAplicado = abrir();
    await screen.findByText(plan.elementos[0].ruta);
    await user.click(
      screen.getByRole("button", { name: textos.aprobacion.confirmar }),
    );
    await waitFor(() => expect(api.aplicarPlan).toHaveBeenCalledOnce());
    expect(api.aplicarPlan).toHaveBeenCalledWith("plan-123");
    expect(onAplicado).toHaveBeenCalledOnce();
  });

  it("muestra todos los resultados, incluso si uno falla", async () => {
    const user = userEvent.setup();
    api.aplicarPlan.mockResolvedValue({
      plan_id: "plan-123",
      resultados: [
        { id: "rec-001", estado: "ok", error: null, id_cuarentena: "q-1" },
        {
          id: "rec-002",
          estado: "error",
          error: "No se pudo acceder al archivo",
          id_cuarentena: null,
        },
      ],
    });
    abrir();
    await screen.findByText(plan.elementos[0].ruta);
    await user.click(
      screen.getByRole("button", { name: textos.aprobacion.confirmar }),
    );
    expect(await screen.findByText(textos.aprobacion.ok)).toBeInTheDocument();
    expect(
      screen.getByText(/No se pudo acceder al archivo/),
    ).toBeInTheDocument();
  });

  it("muestra el texto local de un error plan_no_encontrado", async () => {
    api.crearPlan.mockRejectedValue(new ErrorApi("plan_no_encontrado", 404));
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      textos.errores.plan_no_encontrado,
    );
  });
});
