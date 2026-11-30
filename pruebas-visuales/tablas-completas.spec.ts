/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Tablas completas · test visual
 * Archivo: tablas-completas.spec.ts
 * Responsabilidad: Con textos muy largos en los datos, comprobar en cada tabla de SIGOC que se ve
 *   toda la información sin efectos: sin scroll horizontal, ninguna celda desbordada y ningún texto
 *   con «…» ni con límite de líneas; captura en 1366×768 y 1920×1080.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-tablas-completas.md`, fase 3. Los textos los alarga `textosLargos.ts` (nombres de 60
 * caracteres, observaciones de 200). Las matrices (`ds-tabla-matriz`: Turnos, Traslados, calendario
 * de taller) son la excepción D6: conservan su scroll y no se miden.
 *
 * Con `CAPTURAS_DIR=<carpeta>` no compara: guarda las capturas en esa carpeta.
 */
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { FECHA } from "./casos.ts";
import { firmarSesionDePrueba } from "./sesion.ts";
import { conTextosLargos } from "./textosLargos.ts";

const DIRECTORIO = process.env.CAPTURAS_DIR;

/** Las tablas: una ruta por pantalla (las pestañas de Flota, cada una). */
const TABLAS: { nombre: string; ruta: string }[] = [
  { nombre: "registro", ruta: "/home/cuadro/registro" },
  { nombre: "mis-operativos", ruta: "/home/cuadro/mis-operativos" },
  { nombre: "jornada", ruta: `/home/cuadro/jornada?fecha=${FECHA}` },
  { nombre: "matriz", ruta: `/home/cuadro/matriz?fecha=${FECHA}` },
  { nombre: "ordenes", ruta: `/home/cuadro/ordenes?fecha=${FECHA}` },
  { nombre: "flota-vehiculos", ruta: "/home/administracion/flota?tab=vehiculos" },
  { nombre: "flota-conductores", ruta: "/home/administracion/flota?tab=conductores" },
  { nombre: "flota-garajes", ruta: "/home/administracion/flota?tab=garajes" },
  { nombre: "personal", ruta: "/home/administracion/personal" },
  { nombre: "catalogos", ruta: "/home/administracion/catalogos-cuadro" },
  { nombre: "formularios", ruta: "/home/administracion/formularios-cuadro" },
  { nombre: "ventanas", ruta: "/home/administracion/ventanas" },
  { nombre: "roles-auth", ruta: "/home/administracion/roles-auth" },
  { nombre: "usuarios", ruta: "/home/administracion/usuarios" },
  { nombre: "permisos", ruta: "/home/administracion/permisos" },
  { nombre: "reportes", ruta: "/home/reportes" },
];

const TAMANOS = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

test.beforeEach(async ({ context, baseURL, page }) => {
  const { nombre, valor } = firmarSesionDePrueba();
  const { hostname } = new URL(baseURL ?? "http://localhost:5180");
  await context.addCookies([{ name: nombre, value: valor, domain: hostname, path: "/" }]);
  await conTextosLargos(page);
});

/** Lo que incumple el criterio en las tablas de la página (salvo las matrices). */
async function hallazgos(pagina: Page): Promise<string[]> {
  return pagina.evaluate(() => {
    const encontrados: string[] = [];
    const describir = (elemento: Element): string => {
      const texto = (elemento as HTMLElement).innerText?.trim() || elemento.getAttribute("aria-label") || "";
      return `${elemento.tagName.toLowerCase()} «${texto.replace(/\s+/g, " ").slice(0, 40)}»`;
    };
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      encontrados.push(`la página se desplaza en horizontal (${document.documentElement.scrollWidth} px)`);
    }
    document.querySelectorAll(".app-data-table").forEach((tabla, indice) => {
      if (tabla.classList.contains("ds-tabla-matriz")) return;
      const caja = tabla.closest(".app-data-table-shell") as HTMLElement | null;
      if (caja && caja.scrollWidth > caja.clientWidth + 1) {
        encontrados.push(`tabla ${indice}: scroll horizontal (${caja.scrollWidth} > ${caja.clientWidth})`);
      }
      tabla.querySelectorAll<HTMLElement>("td, th").forEach((celda) => {
        if (celda.getBoundingClientRect().width <= 1) return;
        if (celda.scrollWidth > celda.clientWidth + 1) {
          encontrados.push(`tabla ${indice}: ${describir(celda)} mide ${celda.scrollWidth} > ${celda.clientWidth}`);
        }
      });
      tabla.querySelectorAll("*").forEach((elemento) => {
        const estilo = getComputedStyle(elemento);
        const clamp = estilo.getPropertyValue("-webkit-line-clamp");
        if (estilo.textOverflow === "ellipsis" || (clamp && clamp !== "none")) {
          encontrados.push(`tabla ${indice}: ${describir(elemento)} con «…» o límite de líneas`);
        }
      });
    });
    return [...new Set(encontrados)];
  });
}

for (const tamano of TAMANOS) {
  for (const tabla of TABLAS) {
    test(`tabla completa · ${tabla.nombre} · ${tamano.width}`, async ({ page }) => {
      await page.setViewportSize(tamano);
      await page.goto(tabla.ruta);
      await page.waitForLoadState("networkidle");

      expect(await hallazgos(page)).toEqual([]);

      // La captura muestra la primera tabla desde su cabecera.
      await page.evaluate(() => document.querySelector(".app-data-table-shell")?.scrollIntoView({ block: "start" }));
      const archivo = `tabla-completa-${tabla.nombre}-${tamano.width}.png`;
      if (DIRECTORIO) {
        await page.screenshot({ path: join(DIRECTORIO, archivo) });
        return;
      }
      await expect(page).toHaveScreenshot(archivo);
    });
  }
}
