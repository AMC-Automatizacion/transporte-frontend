/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: estados.spec.ts
 * Responsabilidad: Fijar el diccionario único estado → variante del DS (sección 12).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { describe, expect, it } from "vitest";

import { estadoVisual } from "./estados.ts";

describe("estados · diccionario único", () => {
  it.each([
    ["Aprobado", "success"],
    ["Firmado", "success"],
    ["Disponible", "success"],
    ["Al día", "success"],
    ["Pendiente", "warning"],
    ["Por vencer", "warning"],
    ["Taller", "warning"],
    ["Carga alta", "error"],
    ["Carga media", "warning"],
    ["Carga baja", "success"],
    ["En revisión", "info"],
    ["Asignado hoy", "info"],
    ["Nueva", "info"],
    ["Rechazado", "error"],
    ["Vencida", "error"],
    ["Falló", "error"],
    ["Fuera de plazo", "error"],
    ["Borrador", "ghost"],
    ["Inactivo", "ghost"],
    ["De baja", "ghost"],
  ] as const)("«%s» es %s", (estado, variante) => {
    expect(estadoVisual(estado).variante).toBe(variante);
  });

  it("compara sin tildes ni mayúsculas, y lo desconocido sale neutro", () => {
    expect(estadoVisual("EN REVISION").variante).toBe("info");
    expect(estadoVisual("Otro estado cualquiera")).toEqual({ variante: "ghost", icono: "·" });
    expect(estadoVisual(null).variante).toBe("ghost");
  });
});
