import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportV1 } from "../src/contrato/report_v1";
import { textos } from "../src/textos/es";
import { Recomendaciones } from "../src/zonas/Recomendaciones";
import fixture from "./fixtures/report.json";

const t = textos.recomendaciones;
const recs = ReportV1.parse(fixture).recomendaciones ?? [];
const rec = recs[0];

afterEach(cleanup);

describe("Recomendaciones", () => {
  it("muestra el beneficio_texto", () => {
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={recs}
        onMover={vi.fn()}
      />,
    );
    expect(screen.getByText(rec.beneficio_texto)).toBeInTheDocument();
  });

  it("Ver detalle muestra la ruta y la oculta al segundo clic", async () => {
    const user = userEvent.setup();
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={recs}
        onMover={vi.fn()}
      />,
    );
    expect(screen.queryByText(rec.ruta)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.ver_detalle }));
    expect(screen.getByText(rec.ruta)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.ocultar_detalle }));
    expect(screen.queryByText(rec.ruta)).not.toBeInTheDocument();
  });

  it("el aviso lista pid y nombre del proceso", async () => {
    const user = userEvent.setup();
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={recs}
        onMover={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: t.consecuencias }));
    expect(await screen.findByText("pip (5310)")).toBeInTheDocument();
  });

  it("lista vacía de procesos muestra sin_consecuencias", async () => {
    const user = userEvent.setup();
    const vacia = [
      { ...rec, consecuencias: { procesos_abiertos: [], programas: [] } },
    ];
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={vacia}
        onMover={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: t.consecuencias }));
    expect(await screen.findByText(t.sin_consecuencias)).toBeInTheDocument();
  });

  it("con consecuencias null muestra el texto de desconocidas y la razón", async () => {
    const user = userEvent.setup();
    const nula = [{ ...rec, consecuencias: null }];
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={nula}
        noDisponible={{
          [`recomendaciones[${rec.id}].consecuencias`]: "acceso_denegado",
        }}
        onMover={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: t.consecuencias }));
    expect(
      await screen.findByText(
        `${t.consecuencias_desconocidas} (acceso_denegado)`,
      ),
    ).toBeInTheDocument();
  });

  it("sin selección el botón está deshabilitado", () => {
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={recs}
        onMover={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: t.mover_a_cuarentena }),
    ).toBeDisabled();
  });

  it("con una casilla llama onMover con el id", async () => {
    const user = userEvent.setup();
    const onMover = vi.fn();
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={recs}
        onMover={onMover}
      />,
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(
      screen.getByRole("button", { name: t.mover_a_cuarentena }),
    );
    expect(onMover).toHaveBeenCalledWith(["rec-001"]);
  });

  it("lista vacía muestra el texto vacio", () => {
    render(
      <Recomendaciones
        recurso="disco"
        recomendaciones={[]}
        onMover={vi.fn()}
      />,
    );
    expect(screen.getByText(t.vacio)).toBeInTheDocument();
  });
});
