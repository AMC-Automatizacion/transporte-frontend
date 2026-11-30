/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capturas y test visual
 * Archivo: playwright.config.ts
 * Responsabilidad: Configurar Playwright para las capturas por fase y el test visual de cada ruta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Plan `transporte-backend/docs/PLAN-design-system-ejecucion.md`, D6 y fase 4. Corre contra el
 * contenedor local del frontend (http://localhost:5180), con el Chrome instalado en la máquina
 * (`channel: "chrome"`): no descarga navegadores. La sesión la firma el contenedor del backend con
 * su propio secreto (`pruebas-visuales/sesion.ts`); nada sensible queda en el repositorio.
 *
 *   npx playwright test                    compara cada ruta con la captura aprobada
 *   npx playwright test --update-snapshots aprueba las capturas actuales
 */
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./pruebas-visuales",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  snapshotPathTemplate: "{testDir}/aprobadas/{arg}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" },
  },
  use: {
    baseURL: process.env.SIGOC_URL ?? "http://localhost:5180",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    locale: "es-EC",
    timezoneId: "America/Guayaquil",
  },
});
