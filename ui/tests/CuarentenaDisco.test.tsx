import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { QuarantineSalida } from "../src/contrato/api_v1";
import { textos } from "../src/textos/es";
import { CuarentenaDisco } from "../src/zonas/CuarentenaDisco";

vi.mock("../src/api/cliente", () => ({
  restaurar: vi.fn().mockResolvedValue({ ruta_restaurada: "/tmp/x" }),
  eliminarDeCuarentena: vi.fn(),
  vaciarCuarentena: vi.fn(),
  mensajeDeError: (e: unknown) => String(e),
}));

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

describe("CuarentenaDisco", () => {
  it("se renderiza aislado con solo sus props", () => {
    render(
      <CuarentenaDisco datos={datos} cambio="0 MB → 2 GB" onCambio={vi.fn()} />,
    );
    expect(
      screen.getByRole("region", { name: textos.cuarentena.titulo }),
    ).toBeInTheDocument();
    expect(screen.getByText("/home/aron/.cache/pip")).toBeInTheDocument();
    expect(
      screen.getByText(`${textos.aprobacion.antes_despues}: 0 MB → 2 GB`),
    ).toBeInTheDocument();
  });

  it("sin cambio no muestra el antes → después", () => {
    render(<CuarentenaDisco datos={null} cambio={null} onCambio={vi.fn()} />);
    expect(
      screen.queryByText(new RegExp(`^${textos.aprobacion.antes_despues}:`)),
    ).not.toBeInTheDocument();
  });

  it("avisa con onCambio al restaurar", async () => {
    const onCambio = vi.fn();
    render(<CuarentenaDisco datos={datos} cambio={null} onCambio={onCambio} />);
    await userEvent.click(
      screen.getByRole("button", { name: textos.cuarentena.restaurar }),
    );
    expect(onCambio).toHaveBeenCalledTimes(1);
  });
});
