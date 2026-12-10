/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: capas.spec.ts
 * Responsabilidad: Que la pila de z-index viva en un solo lugar y en el orden correcto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-03
 *
 * El popover de «Taller» de «Vehículos de hoy» se abría detrás del modal: los paneles flotantes iban
 * con 9999 y el modal con 10003. Los tokens `--z-*` de `ds-capas.css` fijan el orden; aquí se
 * comprueba ese orden y que ninguna regla vuelva a escribir un z-index de capa a mano.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const leer = (ruta: string) => readFileSync(resolve(__dirname, ruta), "utf8").replace(/\r\n/g, "\n");
const CAPAS = leer("ui/ds-capas.css");
const CONTROLES = leer("ui/ds-controles.css");

const token = (nombre: string): number => {
  const encontrado = new RegExp(`--z-${nombre}:\\s*(\\d+);`).exec(CAPAS);
  if (!encontrado) throw new Error(`Falta el token --z-${nombre}`);
  return Number(encontrado[1]);
};

describe("pila de capas (2026-12-03)", () => {
  it("cajón < menú < aviso < modal < popover < tooltip", () => {
    const orden = ["cajon", "menu", "aviso", "modal", "popover", "tooltip"].map(token);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    expect(new Set(orden).size).toBe(orden.length);
  });

  it("el modal, el cajón, los avisos y el tooltip usan los tokens, no números", () => {
    expect(CAPAS).toMatch(/\.ds-capa-raiz \{[^}]*z-index: var\(--z-modal\)/);
    expect(CAPAS).toMatch(/\.ds-capa-raiz-cajon \{[^}]*z-index: var\(--z-cajon\)/);
    // Abierto desde un modal (2026-12-03): en la capa del modal, encima por orden de montaje.
    expect(CAPAS).toMatch(/\.ds-capa-raiz-cajon\[data-sobre-modal\] \{[^}]*z-index: var\(--z-modal\)/);
    expect(CAPAS).toMatch(/\.ds-toasts \{[^}]*z-index: var\(--z-aviso\)/);
    expect(CONTROLES).toMatch(/\.ds-tooltip \{[^}]*z-index: var\(--z-tooltip\)/);
    expect(`${CAPAS}\n${CONTROLES}`).not.toMatch(/z-index:\s*\d{3,}/);
  });
});
