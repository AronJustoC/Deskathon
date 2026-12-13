import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Panel } from "../src/componentes/Panel";
import { textos } from "../src/textos/es";

afterEach(cleanup);

describe("Panel: estados", () => {
  it("con contenido, lo pinta y se nombra por su título", () => {
    render(<Panel titulo="Uso">hola</Panel>);
    expect(screen.getByRole("region", { name: "Uso" })).toHaveTextContent(
      "hola",
    );
  });

  it("cargando: anuncia estado ocupado y oculta el contenido", () => {
    render(
      <Panel titulo="Uso" estado={{ tipo: "cargando" }}>
        hola
      </Panel>,
    );
    const estado = screen.getByRole("status");
    expect(estado).toHaveTextContent(textos.dashboard.cargando);
    expect(estado).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("hola")).not.toBeInTheDocument();
  });

  it("vacío: muestra el mensaje dado", () => {
    render(
      <Panel titulo="Uso" estado={{ tipo: "vacio", mensaje: "Sin datos." }} />,
    );
    expect(screen.getByText("Sin datos.")).toBeInTheDocument();
  });

  it("no disponible: añade la razón solo si existe", () => {
    const { rerender } = render(
      <Panel estado={{ tipo: "no_disponible", razon: "sensor_ausente" }} />,
    );
    expect(
      screen.getByText(`${textos.dashboard.no_disponible}: sensor_ausente`),
    ).toBeInTheDocument();
    rerender(<Panel estado={{ tipo: "no_disponible" }} />);
    expect(
      screen.getByText(textos.dashboard.no_disponible),
    ).toBeInTheDocument();
  });

  it("error: usa role alert con la razón", () => {
    render(<Panel estado={{ tipo: "error", razon: "timeout" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      `${textos.dashboard.error}: timeout`,
    );
  });
});
