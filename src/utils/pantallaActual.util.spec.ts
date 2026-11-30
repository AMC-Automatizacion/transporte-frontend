/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: pantallaActual.util.spec.ts
 * Responsabilidad: Fijar el nombre de pantalla que toma el antetítulo de los cajones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 */

import { describe, expect, it } from "vitest";

import { nombreDePantalla } from "./pantallaActual.util.ts";

describe("nombreDePantalla", () => {
  it("devuelve el nombre del menú de la ruta abierta", () => {
    expect(nombreDePantalla("/home/administracion/flota")).toBe("Flota y garajes");
    expect(nombreDePantalla("/home/cuadro/registro")).toBe("Registro de operativo");
    expect(nombreDePantalla("/home/administracion/personal/")).toBe("Personal y disponibilidad");
  });

  it("fuera de una pantalla del menú no hay nombre", () => {
    expect(nombreDePantalla("/")).toBeNull();
    expect(nombreDePantalla("/home/esta-ruta-no-existe")).toBeNull();
  });
});
