/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capturas
 * Archivo: catalogo.spec.ts
 * Responsabilidad: Capturar el catálogo vivo (`/dev/design-system`), que solo existe en desarrollo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Corre solo con `SIGOC_CATALOGO_URL` (el servidor de desarrollo, p. ej. `npx vite --port 5181`): el
 * contenedor sirve el paquete de producción, que no lleva el catálogo. Con `CAPTURAS_DIR` guarda la
 * página entera en esa carpeta.
 */
import { join } from "node:path";

import { test } from "@playwright/test";

const URL_CATALOGO = process.env.SIGOC_CATALOGO_URL;
const DIRECTORIO = process.env.CAPTURAS_DIR;

test.skip(!URL_CATALOGO || !DIRECTORIO, "Solo con SIGOC_CATALOGO_URL y CAPTURAS_DIR");

test("catálogo del Design System", async ({ page }) => {
  await page.goto(`${URL_CATALOGO}/dev/design-system`);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: join(DIRECTORIO ?? ".", "00-catalogo-design-system.png"), fullPage: true });
});
