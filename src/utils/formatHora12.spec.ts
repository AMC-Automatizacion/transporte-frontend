/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventana de carga
 * Archivo: formatHora12.spec.ts
 * Responsabilidad: Fijar el formato de 12 horas de la hora de cierre de la ventana.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan `transporte-backend/docs/PLAN-registro-ajustes-prototipo.md` F9.
 */

import { describe, expect, it } from "vitest";

import { formatHora12 } from "./horario.util.ts";

describe("formatHora12", () => {
  it.each([
    ["08:30", "8:30 AM"],
    ["12:00", "12:00 PM"],
    ["13:49", "1:49 PM"],
    ["00:15", "12:15 AM"],
    ["23:59", "11:59 PM"],
  ])("%s → %s", (hora, esperado) => {
    expect(formatHora12(hora)).toBe(esperado);
  });

  it("también lee la hora institucional (13H49)", () => {
    expect(formatHora12("13H49")).toBe("1:49 PM");
    expect(formatHora12("08H05")).toBe("8:05 AM");
  });

  it("un Date se lee en America/Guayaquil", () => {
    // 18:49 UTC son las 13:49 en Quito (UTC−5).
    expect(formatHora12(new Date("2026-11-25T18:49:00Z"))).toBe("1:49 PM");
  });

  it("lo que no es una hora vuelve tal cual", () => {
    expect(formatHora12("sin hora")).toBe("sin hora");
  });
});
