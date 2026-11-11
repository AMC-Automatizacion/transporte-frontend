/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica del Director
 * Archivo: useFirmaOrdenes.spec.ts
 * Responsabilidad: Fijar que un lote grande se parte en pedidos del tamaño que acepta el servidor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 */

import { describe, expect, it } from "vitest";

import { MAXIMO_POR_PEDIDO, enLotes } from "./useFirmaOrdenes.ts";

describe("enLotes", () => {
  it("parte en trozos del tope del servidor, sin perder ni repetir", () => {
    const codigos = Array.from({ length: 125 }, (_, i) => `OS-${i}`);
    const lotes = enLotes(codigos, MAXIMO_POR_PEDIDO);
    expect(lotes.map((l) => l.length)).toEqual([60, 60, 5]);
    expect(lotes.flat()).toEqual(codigos);
  });

  it("una lista vacía no genera pedidos", () => {
    expect(enLotes([], MAXIMO_POR_PEDIDO)).toEqual([]);
  });
});
