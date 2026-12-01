/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Sistema de diseño
 * Archivo: escalaDiseno.spec.ts
 * Responsabilidad: Fallar si reaparece un tamaño de letra, un radio o una sombra fuera de la escala.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * La escala vive en `src/index.css` (`@theme`) y sigue al Design System de Ejecución desde el
 * 2026-11-26 (listas de abajo); sombras sm y lg. Las clases de Tailwind se redefinen para caer en ella, así que
 * lo único que puede escaparse es un valor ESCRITO A MANO: `text-[15px]`, `rounded-[1.1rem]`,
 * `shadow-[…]` en un componente, o un `font-size`/`border-radius`/`box-shadow` suelto en una hoja.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const archivos = (carpeta: string, extension: RegExp): string[] =>
  readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta, extension);
    return extension.test(nombre) && !/\.spec\./.test(nombre) ? [ruta] : [];
  });

/**
 * Tamaños de letra del Design System de Ejecución (2026-11-26, secciones 03 a 15 de
 * `docs/SIGOC_Design_System_Ejecucion.html`), en rem. Ninguno baja de 12 px: la etiqueta del campo
 * (.72rem en el DS) sube a .75rem. Además de la escala de Tailwind (12 · 13 · 14 · 16 · 20 · 30),
 * las medidas propias de los componentes: badge .78, chip y KPI 12,5 px, botón de modal .93, celda
 * .95, valor del contador y título del vacío 15 px, popover 1.05, «−/+» del contador 18 px, icono
 * del vacío 22 px, título de modal 1.4, valor del KPI 24 px y la fecha de la franja de la jornada
 * del registro 1.6 (2026-12-01, `Prototipo_Registro_Franja_Jornada.html`).
 */
const LETRA = [
  0.75, 0.78, 0.78125, 0.8125, 0.875, 0.93, 0.9375, 0.95, 1, 1.05, 1.125, 1.25, 1.375, 1.4, 1.5,
  1.6, 1.875,
];
/**
 * Radios del DS (sección 04), en rem (más los círculos de 999 px / 9999 px): menú lateral .14,
 * tooltip y barra de carga 6 px, opción del segmentado .6, alerta .75, aspa del modal .8, icono
 * del KPI 12 px, icono del vacío 16 px, y los de la escala: campo .5, control .85, tarjeta 1,
 * modal 1.05, KPI 1.25 y panel 1.5.
 */
const RADIOS = [0.14, 0.375, 0.5, 0.6, 0.75, 0.8, 0.85, 1, 1.05, 1.25, 1.5];

describe("la escala del sistema de diseño", () => {
  it("ningún componente escribe a mano un tamaño de letra, un radio o una sombra", () => {
    const fuera = archivos("src", /\.tsx?$/).flatMap((ruta) =>
      (readFileSync(ruta, "utf8").match(
        /\b(?:text-\[[0-9.]+(?:px|rem)\]|rounded-\[[^\]]+\]|shadow-\[[^\]]+\])/g,
      ) ?? []).map((valor) => `${ruta}: ${valor}`),
    );
    expect(fuera).toEqual([]);
  });

  it("las hojas de estilo usan los tamaños de letra de la escala", () => {
    const fuera = archivos("src/styles", /\.css$/).flatMap((ruta) =>
      [...readFileSync(ruta, "utf8").matchAll(/font-size:\s*([0-9.]+)(rem|px)/g)]
        .map(([, valor, unidad]) => ({
          rem: unidad === "px" ? Number(valor) / 16 : Number(valor),
          texto: `${valor}${unidad}`,
        }))
        .filter(({ rem }) => !LETRA.some((paso) => Math.abs(paso - rem) < 1e-6))
        .map(({ texto }) => `${ruta}: font-size ${texto}`),
    );
    expect(fuera).toEqual([]);
  });

  it("las hojas de estilo usan los radios de la escala", () => {
    const fuera = archivos("src/styles", /\.css$/).flatMap((ruta) =>
      [...readFileSync(ruta, "utf8").matchAll(/border-radius:\s*([0-9.]+)(rem|px)/g)]
        .map(([, valor, unidad]) => ({
          rem: unidad === "px" ? Number(valor) / 16 : Number(valor),
          texto: `${valor}${unidad}`,
        }))
        .filter(({ rem }) => rem < 10 && !RADIOS.some((paso) => Math.abs(paso - rem) < 1e-6))
        .map(({ texto }) => `${ruta}: border-radius ${texto}`),
    );
    expect(fuera).toEqual([]);
  });

  it("las sombras de elevación son las dos de la escala (sm y lg)", () => {
    const fuera = archivos("src/styles", /\.css$/).flatMap((ruta) =>
      [...readFileSync(ruta, "utf8").matchAll(/box-shadow:\s*([^;{}]+);/g)]
        .map(([, valor]) => valor.trim())
        // Las inset (acentos), los anillos de foco (sin desenfoque) y los tokens no son elevación.
        .filter((valor) => !/inset|var\(|none|^0\s+0\s+0/.test(valor))
        .map((valor) => `${ruta}: box-shadow ${valor}`),
    );
    expect(fuera).toEqual([]);
  });
});
