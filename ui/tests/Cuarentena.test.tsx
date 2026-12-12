import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { restaurar } from "../src/api/cliente";
import type { QuarantineSalida } from "../src/contrato/api_v1";
import { textos } from "../src/textos/es";
import { Cuarentena } from "../src/zonas/Cuarentena";

vi.mock("../src/api/cliente", () => ({
  restaurar: vi.fn(),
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
    render(<Cuarentena datos={datos} onRestaurado={vi.fn()} />);
    expect(screen.getByText("/home/aron/.cache/pip")).toBeInTheDocument();
    expect(screen.getByText("2 GB")).toBeInTheDocument();
    expect(
      screen.getByText(`${t.bytes_en_cuarentena}: 2 GB`),
    ).toBeInTheDocument();
    expect(screen.getByText(t.movido_en)).toBeInTheDocument();
  });

  it("restaura el elemento, muestra su ruta y notifica después", async () => {
    const user = userEvent.setup();
    const onRestaurado = vi.fn();
    const orden: string[] = [];
    vi.mocked(restaurar).mockImplementation(async (id) => {
      orden.push(`restaurar:${id}`);
      return { id_cuarentena: id, ruta_restaurada: "/home/aron/.cache/pip" };
    });
    onRestaurado.mockImplementation(() => orden.push("callback"));
    render(<Cuarentena datos={datos} onRestaurado={onRestaurado} />);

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
    render(<Cuarentena datos={datos} onRestaurado={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: t.restaurar }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      textos.errores.elemento_no_encontrado,
    );
  });

  it("muestra el texto de vacía", () => {
    render(
      <Cuarentena
        datos={{ elementos: [], bytes_en_cuarentena: 0 }}
        onRestaurado={vi.fn()}
      />,
    );
    expect(screen.getByText(t.vacia)).toBeInTheDocument();
  });
});
