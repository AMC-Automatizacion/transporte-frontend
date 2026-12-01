/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capturas y test visual
 * Archivo: rutas.spec.ts
 * Responsabilidad: Capturar cada ruta (y sus modales principales) a 1440×900 y compararla con la
 *   aprobada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Con `CAPTURAS_DIR=<carpeta>` no compara: guarda la captura de cada ruta en esa carpeta (las
 * capturas que se muestran al cerrar cada fase del plan).
 *
 * Ajustes del 2026-11-27 (plan `PLAN-ajustes-design-system.md`): casos 21–27 (garajes, cajones con
 * la cabecera nueva y páginas completas con la barra de filtros, el paginador y las acciones).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { CASOS } from "./casos.ts";
import { firmarSesionDePrueba } from "./sesion.ts";

const DIRECTORIO = process.env.CAPTURAS_DIR;

test.beforeEach(async ({ context, baseURL }) => {
  const { nombre, valor } = firmarSesionDePrueba();
  const { hostname } = new URL(baseURL ?? "http://localhost:5180");
  await context.addCookies([{ name: nombre, value: valor, domain: hostname, path: "/" }]);
});

for (const caso of CASOS) {
  test(caso.nombre, async ({ page }) => {
    await page.goto(caso.ruta);
    await page.waitForLoadState("networkidle");
    if (caso.abrir) {
      await caso.abrir(page);
      await page.waitForTimeout(400);
    }
    if (DIRECTORIO) {
      mkdirSync(DIRECTORIO, { recursive: true });
      await page.screenshot({ path: join(DIRECTORIO, `${caso.nombre}.png`), fullPage: caso.completa });
      return;
    }
    await expect(page).toHaveScreenshot(`${caso.nombre}.png`, { fullPage: caso.completa });
  });
}
