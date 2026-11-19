/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Sistema de diseño
 * Archivo: contraste.spec.ts
 * Responsabilidad: Comprobar que cada par texto/fondo del sistema de diseño llega a AA (4,5:1).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * POR QUÉ SOBRE LOS TOKENS Y NO CON AXE. jsdom no pinta: axe no puede medir el color de un
 * elemento y deja la regla `color-contrast` como «incompleta». Así que el contraste se calcula aquí,
 * con la fórmula de WCAG 2.1, sobre los valores que declara `src/index.css` en claro (`@theme`) y en
 * oscuro (`[data-theme="dark"]`). Si alguien cambia un color y el par baja de 4,5:1, esta prueba lo
 * dice antes de que se vea. La estructura accesible de las piezas la revisa axe en
 * `pruebas/accesibilidad.spec.tsx`.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const CSS = readFileSync(resolve(__dirname, "../index.css"), "utf8").replace(
  /\r\n/g,
  "\n",
);

type Rgb = [number, number, number];

const hex = (valor: string): Rgb => {
  const limpio = valor.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(limpio.slice(i, i + 2), 16)) as Rgb;
};

/** Las variables de un bloque (`@theme { … }` o `[data-theme="dark"] { … }`). */
const variablesDe = (inicio: string): Record<string, string> => {
  const desde = CSS.indexOf(inicio);
  if (desde < 0) throw new Error(`No está el bloque ${inicio}`);
  const cuerpo = CSS.slice(desde, CSS.indexOf("}", desde));
  return Object.fromEntries(
    [...cuerpo.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [
      nombre,
      valor.trim(),
    ]),
  );
};

const CLARO: Record<string, string> = {
  ...variablesDe("@theme {"),
  "--color-base-100": "#ffffff",
  "--color-base-content": "#26365f",
};
const OSCURO: Record<string, string> = {
  ...CLARO,
  ...variablesDe(`[data-theme="dark"] {\n  --color-exito-fondo`),
  "--color-base-100": "#0d1630",
  "--color-base-content": "#edf4ff",
};

/** Resuelve un hexadecimal o un `color-mix(in srgb, #x N%, var(--y))`. */
const color = (valor: string, tema: Record<string, string>): Rgb => {
  if (valor.startsWith("#")) return hex(valor);
  if (valor.startsWith("var(")) return color(tema[valor.slice(4, -1)], tema);
  const mezcla = /color-mix\(in srgb, (#[0-9a-f]{6}) (\d+)%, (.+)\)$/i.exec(
    valor,
  );
  if (mezcla) {
    const [, a, p, b] = mezcla;
    const [ca, cb, peso] = [hex(a), color(b.trim(), tema), Number(p) / 100];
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

describe.each([
  ["claro", CLARO],
  ["oscuro", OSCURO],
])("contraste AA en tema %s", (_nombre, tema) => {
  const v = (nombre: string) => color(tema[nombre], tema);

  it.each(FAMILIAS)(
    "el texto de la familia %s sobre su fondo llega a 4,5:1",
    (familia) => {
      expect(
        contraste(v(`--color-${familia}-texto`), v(`--color-${familia}-fondo`)),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(FAMILIAS)(
    "el texto general sobre el fondo de la familia %s llega a 4,5:1",
    (familia) => {
      // El aviso en línea pinta su texto en el color fuerte de siempre, no en el de la familia.
      expect(
        contraste(v("--color-base-content"), v(`--color-${familia}-fondo`)),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("la ayuda en gris sobre el fondo de la página llega a 4,5:1", () => {
    expect(
      contraste(v("--color-ayuda"), v("--color-base-100")),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("el texto de la celda «Sin asignar» sobre el amarillo llega a 4,5:1", () => {
    expect(
      contraste(v("--color-base-content"), v("--color-alerta-fondo")),
    ).toBeGreaterThanOrEqual(4.5);
  });
});

describe("contraste AA del armazón", () => {
  const azul = hex("#20347d");
  const blanco = hex("#ffffff");

  it("el texto blanco del menú sobre el azul llega a 4,5:1", () => {
    expect(contraste(blanco, azul)).toBeGreaterThanOrEqual(4.5);
  });

  it("el activo del menú (blanco al 15 % sobre el azul) mantiene el texto blanco en 4,5:1", () => {
    const activo = azul.map((canal) => canal * 0.85 + 255 * 0.15) as Rgb;
    expect(contraste(blanco, activo)).toBeGreaterThanOrEqual(4.5);
  });

  it("el rojo de la acción destructiva al pasar el ratón llega a 4,5:1 sobre blanco", () => {
    expect(contraste(hex("#cb1f03"), blanco)).toBeGreaterThanOrEqual(4.5);
  });
});
