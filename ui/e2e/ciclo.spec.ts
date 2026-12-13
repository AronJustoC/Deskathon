import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { textos } from "../src/textos/es";

test("ciclo completo de MVP: analizar, mover a cuarentena y restaurar", async ({
  page,
}) => {
  const home = readFileSync(
    join(import.meta.dirname, ".home-e2e"),
    "utf8",
  ).trim();
  const instalador = join(home, "Downloads", "instalador-demo.deb");
  expect(existsSync(instalador)).toBe(true);

  await page.goto("/");

  // El dashboard recibe al menos 2 eventos SSE (lectura-hora con dos valores distintos).
  const hora = page.getByTestId("lectura-hora");
  await expect(hora).toBeVisible();
  // El texto visible solo llega al minuto: se compara el atributo `datetime`.
  const primera = (await hora.getAttribute("datetime")) ?? "";
  await expect(hora).not.toHaveAttribute("datetime", primera, {
    timeout: 15_000,
  });

  // Las recomendaciones de disco solo se muestran con el recurso Disco elegido.
  // El input es sr-only: se fuerza el check porque Playwright lo ve como oculto.
  await page.getByRole("radio", { name: /^Disco:/ }).check({ force: true });
  await page
    .locator("#estado")
    .getByRole("button", { name: textos.dashboard.analizar })
    .click();
  await expect(
    page.getByRole("heading", { name: textos.recomendaciones.titulo }),
  ).toBeVisible();

  // Recomendación del instalador: ver detalle y aviso de consecuencias.
  await page
    .getByRole("button", { name: textos.recomendaciones.ver_detalle })
    .first()
    .click();
  await expect(page.getByText(instalador)).toBeVisible();
  await page
    .getByRole("button", { name: textos.recomendaciones.consecuencias })
    .first()
    .click();
  // Sin permiso para inspeccionar procesos ajenos el aviso es "desconocidas"; ambos valen.
  await expect(
    page
      .getByText(textos.recomendaciones.sin_consecuencias)
      .or(page.getByText(textos.recomendaciones.consecuencias_desconocidas))
      .first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("checkbox").first().check();
  await page
    .getByRole("button", { name: textos.recomendaciones.mover_a_cuarentena })
    .click();

  // Diálogo con la lista exacta y foco en Cancelar.
  const dialogo = page.getByRole("dialog", { name: textos.aprobacion.titulo });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByText(instalador)).toBeVisible();
  await expect(
    dialogo.getByRole("button", { name: textos.aprobacion.cancelar }),
  ).toBeFocused();

  await dialogo
    .getByRole("button", { name: textos.aprobacion.confirmar })
    .click();
  await expect(dialogo.getByText(textos.aprobacion.ok)).toBeVisible();
  expect(existsSync(instalador)).toBe(false);

  // Tras aplicar, el botón del diálogo pasa de "Cancelar" a "Cerrar".
  await dialogo
    .getByRole("button", { name: textos.aprobacion.cerrar })
    .click();

  // Zona Cuarentena lo lista y Restaurar lo devuelve.
  const cuarentena = page.locator("section").filter({
    has: page.getByRole("heading", { name: textos.cuarentena.titulo }),
  });
  await expect(cuarentena.getByText(instalador)).toBeVisible();
  await cuarentena
    .getByRole("button", { name: textos.cuarentena.restaurar })
    .click();
  await expect(
    page.getByText(textos.cuarentena.restaurado, { exact: false }),
  ).toBeVisible();
  expect(existsSync(instalador)).toBe(true);
});
