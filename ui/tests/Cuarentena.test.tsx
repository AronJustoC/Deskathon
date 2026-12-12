import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  eliminarDeCuarentena,
  restaurar,
  vaciarCuarentena,
} from "../src/api/cliente";
import type { QuarantineSalida } from "../src/contrato/api_v1";
import { textos } from "../src/textos/es";
import { Cuarentena } from "../src/zonas/Cuarentena";

vi.mock("../src/api/cliente", () => ({
  restaurar: vi.fn(),
  eliminarDeCuarentena: vi.fn(),
  vaciarCuarentena: vi.fn(),
  mensajeDeError: (error: unknown) =>
    error instanceof Error ? error.message : "Ocurrió un error inesperado.",
}));

const t = textos.cuarentena;
const datos: QuarantineSalida = {
  elementos: [
    {
      id_cuarentena: "q-001",
      ruta_original: "/home/aron/.cache/pip",
      tamano_bytes: 2147483648,
      movido_en: "2026-12-11T15:10:00Z",
    },
  ],
  bytes_en_cuarentena: 2147483648,
};

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("Cuarentena", () => {
  it("muestra la ruta y el total del ejemplo del contrato", () => {
    render(<Cuarentena datos={datos} onCambio={vi.fn()} />);
    expect(screen.getByText("/home/aron/.cache/pip")).toBeInTheDocument();
    expect(screen.getByText("2 GB")).toBeInTheDocument();
    expect(
      screen.getByText(`${t.bytes_en_cuarentena}: 2 GB`),
    ).toBeInTheDocument();
    expect(screen.getByText(t.movido_en)).toBeInTheDocument();
  });

  it("restaura el elemento, muestra su ruta y notifica después", async () => {
    const user = userEvent.setup();
    const onCambio = vi.fn();
    const orden: string[] = [];
    vi.mocked(restaurar).mockImplementation(async (id) => {
      orden.push(`restaurar:${id}`);
      return { id_cuarentena: id, ruta_restaurada: "/home/aron/.cache/pip" };
    });
    onCambio.mockImplementation(() => orden.push("callback"));
    render(<Cuarentena datos={datos} onCambio={onCambio} />);

    await user.click(screen.getByRole("button", { name: t.restaurar }));

    expect(restaurar).toHaveBeenCalledWith("q-001");
    expect(
      await screen.findByText(`${t.restaurado}: /home/aron/.cache/pip`),
    ).toBeInTheDocument();
    expect(orden).toEqual(["restaurar:q-001", "callback"]);
  });

  it("muestra el texto del error al recibir 404 elemento_no_encontrado", async () => {
    const user = userEvent.setup();
    vi.mocked(restaurar).mockRejectedValue(
      new Error(textos.errores.elemento_no_encontrado),
    );
    render(<Cuarentena datos={datos} onCambio={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: t.restaurar }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      textos.errores.elemento_no_encontrado,
    );
  });

  it("muestra el texto de vacía y deshabilita vaciar", () => {
    render(
      <Cuarentena
        datos={{ elementos: [], bytes_en_cuarentena: 0 }}
        onCambio={vi.fn()}
      />,
    );
    expect(screen.getByText(t.vacia)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: t.vaciar })).toBeDisabled();
  });

  it("eliminar abre confirmación con la ruta; cancelar no llama a la API", async () => {
    const user = userEvent.setup();
    render(<Cuarentena datos={datos} onCambio={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: t.eliminar }));
    const dialogo = await screen.findByRole("dialog");
    expect(
      within(dialogo).getByText("/home/aron/.cache/pip"),
    ).toBeInTheDocument();

    await user.click(within(dialogo).getByRole("button", { name: t.cancelar }));

    expect(eliminarDeCuarentena).not.toHaveBeenCalled();
  });

  it("confirmar eliminar llama a la API, muestra el espacio liberado y notifica", async () => {
    const user = userEvent.setup();
    const onCambio = vi.fn();
    vi.mocked(eliminarDeCuarentena).mockResolvedValue({
      id_cuarentena: "q-001",
      bytes_liberados: 2147483648,
    });
    render(<Cuarentena datos={datos} onCambio={onCambio} />);

    await user.click(screen.getByRole("button", { name: t.eliminar }));
    const dialogo = await screen.findByRole("dialog");
    await user.click(
      within(dialogo).getByRole("button", { name: t.confirmar }),
    );

    expect(eliminarDeCuarentena).toHaveBeenCalledWith("q-001");
    expect(await screen.findByText(`${t.eliminado}: 2 GB`)).toBeInTheDocument();
    expect(onCambio).toHaveBeenCalledTimes(1);
  });

  it("muestra el error si eliminar falla", async () => {
    const user = userEvent.setup();
    vi.mocked(eliminarDeCuarentena).mockRejectedValue(
      new Error(textos.errores.elemento_no_encontrado),
    );
    render(<Cuarentena datos={datos} onCambio={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: t.eliminar }));
    const dialogo = await screen.findByRole("dialog");
    await user.click(
      within(dialogo).getByRole("button", { name: t.confirmar }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      textos.errores.elemento_no_encontrado,
    );
  });

  it("vaciar pide confirmación y, al confirmar, llama a la API", async () => {
    const user = userEvent.setup();
    const onCambio = vi.fn();
    vi.mocked(vaciarCuarentena).mockResolvedValue({
      eliminados: 1,
      bytes_liberados: 2147483648,
    });
    render(<Cuarentena datos={datos} onCambio={onCambio} />);

    await user.click(screen.getByRole("button", { name: t.vaciar }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByText(/1 · 2 GB/)).toBeInTheDocument();
    await user.click(
      within(dialogo).getByRole("button", { name: t.confirmar }),
    );

    expect(vaciarCuarentena).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByText(`${t.vaciada}: 1 · 2 GB`),
    ).toBeInTheDocument();
    expect(onCambio).toHaveBeenCalledTimes(1);
  });

  it("vaciar cancelado no llama a la API", async () => {
    const user = userEvent.setup();
    render(<Cuarentena datos={datos} onCambio={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: t.vaciar }));
    const dialogo = await screen.findByRole("dialog");
    await user.click(within(dialogo).getByRole("button", { name: t.cancelar }));

    expect(vaciarCuarentena).not.toHaveBeenCalled();
  });
});
