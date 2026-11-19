/**
 * App: Cuadro de Colores
 * Módulo: Cuadro
 * Feature: Transporte requerido
 * Archivo: tipoTransporte.util.spec.ts
 * Responsabilidad: Fijar qué tipos piden vehículo a la DAF, incluido «Vehículo de otra institución».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-23
 */

import { describe, expect, it } from "vitest";

import {
  OPCIONES_TRANSPORTE,
  admiteMacrooperativo,
  descripcionTipoTransporte,
  esExclusivoPorTipo,
  macroSegunTipo,
  nombreTipoTransporte,
  pideVehiculo,
} from "./tipoTransporte.util.ts";

describe("tipo de transporte · vehículo de otra institución", () => {
  it("ni propios medios ni otra institución piden vehículo a la DAF (espejo del servidor)", () => {
    expect(pideVehiculo("COMPLETO")).toBe(true);
    expect(pideVehiculo("INICIO_Y_FIN")).toBe(true);
    expect(pideVehiculo("PROPIOS_MEDIOS")).toBe(false);
    expect(pideVehiculo("OTRA_INSTITUCION")).toBe(false);
  });

  it("las siete opciones, con Solo movilización junto a Completo (2026-11-18)", () => {
    expect(OPCIONES_TRANSPORTE.map((opcion) => opcion.valor)).toEqual([
      "COMPLETO",
      "SOLO_MOVILIZACION",
      "SOLO_INICIO",
      "SOLO_FIN",
      "INICIO_Y_FIN",
      "PROPIOS_MEDIOS",
      "OTRA_INSTITUCION",
    ]);
  });
});

describe("tipo de transporte · solo movilización (2026-11-18)", () => {
  it("se nombra y explica, y pide vehículo a la DAF", () => {
    expect(nombreTipoTransporte("SOLO_MOVILIZACION")).toBe("Solo movilización");
    expect(descripcionTipoTransporte("SOLO_MOVILIZACION")).toContain(
      "no dejan ni retiran personal",
    );
    expect(pideVehiculo("SOLO_MOVILIZACION")).toBe(true);
  });

  it("es siempre exclusivo; Completo según la marca; el resto nunca (espejo del servidor)", () => {
    expect(esExclusivoPorTipo("SOLO_MOVILIZACION")).toBe(true);
    expect(esExclusivoPorTipo("COMPLETO")).toBe(false);
    expect(admiteMacrooperativo("SOLO_MOVILIZACION")).toBe(false);
    expect(macroSegunTipo("SOLO_MOVILIZACION", false)).toBe(true);
    expect(macroSegunTipo("SOLO_MOVILIZACION", undefined)).toBe(true);
    expect(macroSegunTipo("COMPLETO", true)).toBe(true);
    expect(macroSegunTipo("COMPLETO", false)).toBe(false);
    expect(macroSegunTipo("INICIO_Y_FIN", true)).toBe(false);
  });
});
