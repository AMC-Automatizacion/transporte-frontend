/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día y Matriz Consolidada · Design System v4
 * Archivo: paginarSecciones.util.spec.ts
 * Responsabilidad: La paginación por secciones: repite la franja, no parte un registro agrupado y
 *   cuenta el aviso de una sección vacía.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 */

import { describe, expect, it } from "vitest";

import { filasPaginables, paginasDeSecciones } from "./paginarSecciones.util.ts";

type Fila = { id: number; grupoRegistro?: string; esLote?: boolean };
const filas = (desde: number, cuantas: number): Fila[] =>
  Array.from({ length: cuantas }, (_, i) => ({ id: desde + i }));

describe("paginasDeSecciones (DS v4, D1)", () => {
  it("una sección que no cabe sigue en la página siguiente con su franja", () => {
    const paginas = paginasDeSecciones([{ codigo: "PMO", filas: filas(1, 30) }], 25);
    expect(paginas).toHaveLength(2);
    expect(paginas[0][0].filas).toHaveLength(25);
    expect(paginas[1][0]).toMatchObject({ codigo: "PMO" });
    expect(paginas[1][0].filas.map((f) => f.id)).toEqual([26, 27, 28, 29, 30]);
  });

  it("un registro agrupado no se parte: va entero a la página siguiente", () => {
    const lote = [1, 2, 3].map((n) => ({ id: 100 + n, grupoRegistro: "g", esLote: true }));
    const paginas = paginasDeSecciones([{ codigo: "IG", filas: [...filas(1, 24), ...lote] }], 25);
    expect(paginas[0][0].filas).toHaveLength(24);
    expect(paginas[1][0].filas.map((f) => f.id)).toEqual([101, 102, 103]);
  });

  it("una sección sin filas ocupa una fila (su aviso) y cuenta en el total", () => {
    const secciones = [
      { codigo: "A", filas: [] as Fila[] },
      { codigo: "B", filas: filas(1, 2) },
    ];
    expect(paginasDeSecciones(secciones, 25)).toEqual([secciones]);
    expect(filasPaginables(secciones)).toBe(3);
  });
});
