/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Transversal
 * Archivo: texto.spec.ts
 * Responsabilidad: Verificar la fecha en palabras de las cabeceras y la comparación sin tildes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-07
 *
 * SE PRUEBA LA DECISIÓN, NO EL FORMATO: que la fecha del cuadro se lea igual en todas las
 * pantallas —día con mayúscula, mes en minúscula, sin correrse de día por el huso—.
 *
 * PLANTILLA VISUAL (2026-10-24): `conDiaYMesEnMayuscula` se retiró con sus pruebas; las de
 * `fechaEnPalabras` ocupan su lugar. Las de `horarioLegible` se retiraron el 2026-11-26.
 */
import { describe, expect, it } from "vitest";

import { fechaEnPalabras, normalizar } from "./texto.util.ts";

describe("fechaEnPalabras", () => {
  it("dice el día de la semana con mayúscula y el mes en minúscula", () => {
    expect(fechaEnPalabras("2026-10-24")).toBe("Sábado 24 de octubre de 2026");
  });

  it("no se corre de día: el 1 de enero sigue siendo el 1 de enero", () => {
    expect(fechaEnPalabras("2027-01-01")).toBe("Viernes 1 de enero de 2027");
  });

  it("una fecha que no es AAAA-MM-DD se devuelve tal cual", () => {
    expect(fechaEnPalabras("")).toBe("");
    expect(fechaEnPalabras("mañana")).toBe("mañana");
  });
});

describe("normalizar", () => {
  it("compara sin tildes ni mayúsculas", () => {
    expect(normalizar("  REDROVÁN ")).toBe("redrovan");
  });
});
