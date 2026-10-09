/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Componentes comunes
 * Archivo: avisoEfimero.spec.tsx
 * Responsabilidad: Verificar que el aviso breve se anuncia y que su región va abajo a la derecha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * La POSICIÓN es una decisión, no maquetado: arriba a la derecha el aviso tapaba el selector
 * «Fecha de la jornada» de las pantallas DAF. jsdom no aplica hojas de estilo, así que se lee la
 * regla en la hoja misma, como `styles/tipografia.spec.tsx`.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import AvisoEfimero from "./AvisoEfimero.tsx";

// Se lee del disco: con `css: false` (vitest.config.ts) un import `?raw` llega vacío.
const hoja = readFileSync(
  resolve(process.cwd(), "src/styles/administration/administration-feedback.css"),
  "utf8",
);

/** Cuerpo de la PRIMERA regla de la región (la base, sin media query). */
const reglaBase = (): string => {
  const inicio = hoja.indexOf(".app-modules-feedback-region {");
  return hoja.slice(inicio, hoja.indexOf("}", inicio));
};

describe("AvisoEfimero", () => {
  it("se anuncia con su texto completo en una región cortés", () => {
    render(<AvisoEfimero mensaje="Garajes confirmados: 1 vehículo" onTerminar={vi.fn()} />);

    const region = screen.getByRole("status");
    expect(region).toHaveClass("app-modules-feedback-region");
    expect(region).toHaveTextContent("Garajes confirmados: 1 vehículo");
  });

  it("la región va abajo a la derecha: no tapa el selector de fecha de la cabecera", () => {
    const base = reglaBase();
    expect(base).toMatch(/position:\s*fixed/);
    expect(base).toMatch(/bottom:\s*1rem/);
    expect(base).toMatch(/right:\s*1rem/);
    expect(base).not.toMatch(/\btop:/);
    expect(hoja).not.toMatch(/\.app-modules-feedback-region\s*\{[^}]*\btop:/);
  });
});
