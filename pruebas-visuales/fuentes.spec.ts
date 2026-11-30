/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · test visual
 * Archivo: fuentes.spec.ts
 * Responsabilidad: Comprobar en el navegador que ningún texto visible de cada ruta mide menos de
 *   12 px (notas al pie, «Uso», leyendas, ayudas de campos).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-ajustes-design-system.md`, punto 10. Mide el `font-size` calculado del elemento que
 * contiene cada texto visible (con caja de tamaño mayor que cero), no las clases: así también
 * atrapa un tamaño heredado o relativo.
 */
import { expect, test } from "@playwright/test";

import { CASOS } from "./casos.ts";
import { firmarSesionDePrueba } from "./sesion.ts";

const MINIMO_PX = 12;

test.beforeEach(async ({ context, baseURL }) => {
  const { nombre, valor } = firmarSesionDePrueba();
  const { hostname } = new URL(baseURL ?? "http://localhost:5180");
  await context.addCookies([{ name: nombre, value: valor, domain: hostname, path: "/" }]);
});

// Una vez por ruta: los casos que abren una capa repiten la ruta de otro.
const RUTAS = [...new Set(CASOS.map((caso) => caso.ruta))];

for (const ruta of RUTAS) {
  test(`ningún texto bajo ${MINIMO_PX} px · ${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    const chicos = await page.evaluate((minimo) => {
      const encontrados: string[] = [];
      const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (recorrido.nextNode()) {
        const nodo = recorrido.currentNode as Text;
        const texto = nodo.textContent?.trim();
        const elemento = nodo.parentElement;
        if (!texto || !elemento) continue;
        const caja = elemento.getBoundingClientRect();
        if (caja.width === 0 || caja.height === 0) continue;
        const tamano = parseFloat(getComputedStyle(elemento).fontSize);
        if (tamano < minimo) encontrados.push(`${tamano}px «${texto.slice(0, 40)}»`);
      }
      return [...new Set(encontrados)];
    }, MINIMO_PX);
    expect(chicos).toEqual([]);
  });
}
