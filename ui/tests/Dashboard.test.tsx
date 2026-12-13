import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportV1 } from "../src/contrato/report_v1";
import type { Recurso } from "../src/lib/recursos";
import { textos } from "../src/textos/es";
import { Dashboard } from "../src/zonas/Dashboard";
import fixture from "./fixtures/report.json";

const informe = ReportV1.parse(fixture);
afterEach(cleanup);

function Envoltorio() {
  const [recurso, setRecurso] = useState<Recurso>("ram");
  return (
    <Dashboard
      informe={informe}
      recurso={recurso}
      onElegirRecurso={setRecurso}
    />
  );
}

describe("Dashboard", () => {
  it("muestra el % de CPU, un proceso y la hora de la lectura", () => {
    render(
      <Dashboard informe={informe} recurso="ram" onElegirRecurso={() => {}} />,
    );
    expect(screen.getByText("24%")).toBeInTheDocument();
    expect(screen.getByText("firefox")).toBeInTheDocument();
    expect(screen.getByTestId("lectura-hora")).toHaveTextContent(/2026/);
  });

  it("con ram null muestra no disponible con su razón", () => {
    const sinRam = {
      ...informe,
      ram: null,
      no_disponible: { ram: "sensor_ausente" },
    };
    render(
      <Dashboard informe={sinRam} recurso="ram" onElegirRecurso={() => {}} />,
    );
    expect(
      screen.getByText(`${textos.dashboard.no_disponible}: sensor_ausente`),
    ).toBeInTheDocument();
  });

  it("no ofrece Actualizar lectura: el estado llega en vivo", () => {
    render(
      <Dashboard
        informe={informe}
        enVivo
        onReconectar={() => {}}
        recurso="ram"
        onElegirRecurso={() => {}}
      />,
    );
    expect(screen.queryByRole("button", { name: /Actualizar/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: textos.dashboard.reconectar }),
    ).toBeNull();
  });

  it("sin datos en vivo, Reconectar llama a onReconectar una vez", async () => {
    const onReconectar = vi.fn();
    render(
      <Dashboard
        informe={informe}
        onReconectar={onReconectar}
        recurso="ram"
        onElegirRecurso={() => {}}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: textos.dashboard.reconectar }),
    );
    expect(onReconectar).toHaveBeenCalledTimes(1);
  });

  it("con reconectando el botón está deshabilitado", () => {
    render(
      <Dashboard
        informe={informe}
        onReconectar={() => {}}
        reconectando
        recurso="ram"
        onElegirRecurso={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: textos.dashboard.reconectando }),
    ).toBeDisabled();
  });

  it("dibuja el histograma con una lectura por informe del historial", () => {
    render(
      <Dashboard
        informe={informe}
        historial={[informe, informe, informe, informe]}
      />,
    );
    expect(
      screen.getByRole("img", {
        name: new RegExp(`4 ${textos.dashboard.lecturas}`),
      }),
    ).toBeInTheDocument();
  });

  it("clicar la tarjeta visible (no la radio oculta) cambia el recurso", async () => {
    render(<Envoltorio />);
    const tarjeta = screen
      .getByRole("radio", { name: /^Disco:/ })
      .closest("label");
    expect(tarjeta).not.toBeNull();
    await userEvent.click(tarjeta as HTMLElement);
    expect(screen.getByRole("radio", { name: /^Disco:/ })).toBeChecked();
  });

  it("cambiar de recurso con los radios actualiza la lista de procesos", async () => {
    render(<Envoltorio />);
    await userEvent.click(screen.getByRole("radio", { name: /Procesador/ }));
    expect(screen.getByText(textos.dashboard.usando.cpu)).toBeInTheDocument();
    expect(screen.getByText("12.4%")).toBeInTheDocument();
  });
});
