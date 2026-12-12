import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sparkline } from "../src/componentes/Sparkline";
import { ReportV1 } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { Dashboard } from "../src/zonas/Dashboard";
import fixture from "./fixtures/report.json";

const informe = ReportV1.parse(fixture);
afterEach(cleanup);

const puntos = (el: Element) =>
  (el.getAttribute("points") ?? "").split(" ").filter(Boolean).length;

describe("Dashboard", () => {
  it("muestra el % de CPU, un proceso y la hora de la lectura", () => {
    render(<Dashboard informe={informe} onAnalizar={() => {}} />);
    expect(screen.getByText("23.5%")).toBeInTheDocument();
    expect(screen.getByText("firefox")).toBeInTheDocument();
    expect(screen.getByTestId("lectura-hora")).toHaveTextContent(/2026/);
  });

  it("con ram null muestra no disponible con su razón", () => {
    const sinRam = {
      ...informe,
      ram: null,
      no_disponible: { ram: "sensor_ausente" },
    };
    render(<Dashboard informe={sinRam} onAnalizar={() => {}} />);
    expect(
      screen.getByText(`${textos.dashboard.no_disponible}: sensor_ausente`),
    ).toBeInTheDocument();
  });

  it("clic en Analizar llama a onAnalizar una vez", async () => {
    const onAnalizar = vi.fn();
    render(<Dashboard informe={informe} onAnalizar={onAnalizar} />);
    await userEvent.click(
      screen.getByRole("button", { name: textos.dashboard.analizar }),
    );
    expect(onAnalizar).toHaveBeenCalledTimes(1);
  });

  it("con analizando el botón está deshabilitado", () => {
    render(<Dashboard informe={informe} onAnalizar={() => {}} analizando />);
    expect(
      screen.getByRole("button", { name: textos.dashboard.analizando }),
    ).toBeDisabled();
  });

  it("dibuja un sparkline de CPU con una lectura por informe del historial", () => {
    render(
      <Dashboard
        informe={informe}
        historial={[informe, informe, informe, informe]}
        onAnalizar={() => {}}
      />,
    );
    const svg = screen.getByRole("img", { name: textos.dashboard.cpu });
    const polyline = svg.querySelector("polyline");
    expect(polyline && puntos(polyline)).toBe(4);
  });
});

describe("Sparkline", () => {
  it("dibuja un polyline con N puntos para N lecturas", () => {
    const { container } = render(<Sparkline valores={[10, 20, 30, 40, 50]} />);
    const polyline = container.querySelector("polyline");
    expect(polyline && puntos(polyline)).toBe(5);
  });

  it("recorta a las últimas 60 lecturas", () => {
    const { container } = render(
      <Sparkline valores={Array.from({ length: 100 }, (_, i) => i)} />,
    );
    const polyline = container.querySelector("polyline");
    expect(polyline && puntos(polyline)).toBe(60);
  });
});
