/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Sistema de diseño
 * Archivo: escalaDiseno.spec.ts
 * Responsabilidad: Fallar si reaparece un tamaño de letra, un radio o una sombra fuera de la escala.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * La escala vive en `src/index.css` (`@theme`): letra 11 · 12 · 13 · 14 · 16 · 20 · 30; radios
 * 6 · 10 · 24 · 999; sombras sm y lg. Las clases de Tailwind se redefinen para caer en ella, así que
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

/** Tamaños de letra de la escala, en rem. */
const LETRA = [0.6875, 0.75, 0.8125, 0.875, 1, 1.25, 1.875];
/** Radios de la escala, en rem (más los círculos de 999 px / 9999 px). */
const RADIOS = [0.375, 0.625, 1.5];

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
