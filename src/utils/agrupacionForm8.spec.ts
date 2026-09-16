/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Listados y matriz
 * Archivo: agrupacionForm8.spec.ts
 * Responsabilidad: Verificar el agrupado de copias consecutivas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-14
 */

import { describe, expect, it } from "vitest";

import { agruparConsecutivos } from "./agrupacionForm8.util";

describe("agruparConsecutivos", () => {
  it("junta los consecutivos con la misma clave y respeta el orden", () => {
    const grupos = agruparConsecutivos(
      [
        { id: 1, k: "a" },
        { id: 2, k: "a" },
        { id: 3, k: "a" },
        { id: 4, k: "b" },
      ],
      (x) => x.k,
    );

    expect(grupos.map((g) => g.map((x) => x.id))).toEqual([[1, 2, 3], [4]]);
  });

  it("no junta claves iguales NO consecutivas", () => {
    const grupos = agruparConsecutivos(
      [
        { id: 1, k: "a" },
        { id: 2, k: "b" },
        { id: 3, k: "a" },
      ],
      (x) => x.k,
    );

    expect(grupos.map((g) => g.map((x) => x.id))).toEqual([[1], [2], [3]]);
  });

  it("un elemento con clave `null` queda en su propio grupo y no arrastra vecinos", () => {
    // Dos `null` seguidos NO se agrupan entre sí: cada uno es un grupo.
    const grupos = agruparConsecutivos(
      [
        { id: 1, k: null },
        { id: 2, k: null },
        { id: 3, k: "a" },
        { id: 4, k: "a" },
      ],
      (x) => x.k,
    );

    expect(grupos.map((g) => g.map((x) => x.id))).toEqual([[1], [2], [3, 4]]);
  });

  it("lista vacía devuelve ningún grupo", () => {
    expect(agruparConsecutivos([], () => "a")).toEqual([]);
  });
});
