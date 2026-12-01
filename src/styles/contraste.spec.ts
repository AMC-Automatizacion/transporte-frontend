/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Sistema de diseño
 * Archivo: contraste.spec.ts
 * Responsabilidad: Comprobar que cada par texto/fondo del sistema de diseño llega a AA (4,5:1).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 * Modificado: 2026-11-26 — Design System de Ejecución: solo tema claro (D1), badges y alertas sólidos.
 *
 * POR QUÉ SOBRE LOS TOKENS Y NO CON AXE. jsdom no pinta: axe no puede medir el color de un
 * elemento y deja la regla `color-contrast` como «incompleta». Así que el contraste se calcula aquí,
 * con la fórmula de WCAG 2.1, sobre los valores que declara `src/index.css` (`@theme`). Si alguien
 * cambia un color y el par baja de 4,5:1, esta prueba lo dice antes de que se vea.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const CSS = readFileSync(resolve(__dirname, "../index.css"), "utf8").replace(/\r\n/g, "\n");

type Rgb = [number, number, number];

const hex = (valor: string): Rgb => {
  const limpio = valor.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(limpio.slice(i, i + 2), 16)) as Rgb;
};

/** Las variables del bloque `@theme { … }`. */
const variablesDe = (inicio: string): Record<string, string> => {
  const desde = CSS.indexOf(inicio);
  if (desde < 0) throw new Error(`No está el bloque ${inicio}`);
  const cuerpo = CSS.slice(desde, CSS.indexOf("\n}", desde));
  return Object.fromEntries(
    [...cuerpo.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor.trim()]),
  );
};

const TEMA: Record<string, string> = {
  ...variablesDe("@theme {"),
  "--color-base-100": "#ffffff",
  "--color-base-content": "#26365f",
};

/** Resuelve un hexadecimal o un `color-mix(in srgb, #x N%, #y)`. */
const color = (valor: string): Rgb => {
  if (valor.startsWith("#")) return hex(valor);
  if (valor.startsWith("var(")) return color(TEMA[valor.slice(4, -1)]);
  const mezcla = /color-mix\(in srgb, (#[0-9a-f]{6}) (\d+)%, (.+)\)$/i.exec(valor);
  if (mezcla) {
    const [, a, p, b] = mezcla;
    const [ca, cb, peso] = [hex(a), color(b.trim()), Number(p) / 100];
    return ca.map((canal, i) => canal * peso + cb[i] * (1 - peso)) as Rgb;
  }
  throw new Error(`Color sin resolver: ${valor}`);
};

const luminancia = ([r, g, b]: Rgb): number => {
  const lineal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b);
};

const contraste = (texto: Rgb, fondo: Rgb): number => {
  const [l1, l2] = [luminancia(texto), luminancia(fondo)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const FAMILIAS = ["exito", "aviso", "error", "info", "neutro"];
const v = (nombre: string) => color(TEMA[nombre]);

describe("contraste AA en el tema claro", () => {
  it.each(FAMILIAS)("el texto de la familia %s sobre su fondo tenue llega a 4,5:1", (familia) => {
    expect(contraste(v(`--color-${familia}-texto`), v(`--color-${familia}-fondo`))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(FAMILIAS)("el texto general sobre el fondo tenue %s llega a 4,5:1", (familia) => {
    expect(contraste(v("--color-base-content"), v(`--color-${familia}-fondo`))).toBeGreaterThanOrEqual(4.5);
  });

  it("la ayuda (muted del DS) llega a 4,5:1 sobre blanco y sobre base-200", () => {
    expect(contraste(v("--color-ayuda"), v("--color-base-100"))).toBeGreaterThanOrEqual(4.5);
    expect(contraste(v("--color-ayuda"), hex("#f1f3f6"))).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto de la celda «Sin asignar» sobre el amarillo llega a 4,5:1", () => {
    expect(contraste(v("--color-base-content"), v("--color-alerta-fondo"))).toBeGreaterThanOrEqual(4.5);
  });
});

describe("contraste AA de los componentes del DS", () => {
  const blanco = hex("#ffffff");

  it.each([
    ["success", "#143a34", "#6ed0bd"],
    ["warning", "#2d1605", "#f48a42"],
    ["info", "#1f2b63", "#8fa1ff"],
    ["error", "#ffffff", "#cb1f03"],
  ])("el badge y la alerta sólidos %s llevan su texto a 4,5:1 (§12 y §15)", (_variante, texto, fondo) => {
    expect(contraste(hex(texto), hex(fondo))).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto blanco del menú y la barra superior sobre el navy llega a 4,5:1", () => {
    expect(contraste(blanco, hex("#20347d"))).toBeGreaterThanOrEqual(4.5);
  });

  it("el plazo (#a8510d) llega a 4,5:1 sobre su fondo tenue", () => {
    const fondo = hex("#f48a42").map((canal) => canal * 0.12 + 255 * 0.88) as Rgb;
    expect(contraste(hex("#a8510d"), fondo)).toBeGreaterThanOrEqual(4.5);
  });

  it("el rojo de error llega a 4,5:1 sobre blanco", () => {
    expect(contraste(hex("#cb1f03"), blanco)).toBeGreaterThanOrEqual(4.5);
  });
});
