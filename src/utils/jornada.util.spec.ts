/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: jornada.util.spec.ts
 * Responsabilidad: Fijar las reglas puras de la franja de la jornada: días desde hoy, el tono y el
 *   distintivo, la fecha corta, «2 de diciembre» y la fecha resaltada del Id.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-registro-franja-jornada.md`.
 */

import { describe, expect, it } from "vitest";

import {
  diaYMes,
  diasDesdeHoy,
  estadoDeJornada,
  fechaNumerica,
  partesDelIdentificador,
} from "./jornada.util.ts";

const HOY = "2026-12-01";

describe("la franja de la jornada (2026-12-01)", () => {
  it("cuenta los días desde hoy, también al cambiar de mes y de año", () => {
    expect(diasDesdeHoy("2026-12-02", HOY)).toBe(1);
    expect(diasDesdeHoy("2026-11-30", HOY)).toBe(-1);
    expect(diasDesdeHoy("2027-01-01", "2026-12-31")).toBe(1);
  });

  it("mañana es lo normal; después, «En N días»; hoy o antes, en rojo", () => {
    expect(estadoDeJornada("2026-12-02", HOY)).toEqual({ tono: "manana", dias: 1, distintivo: "Mañana" });
    expect(estadoDeJornada("2026-12-05", HOY)).toEqual({ tono: "posterior", dias: 4, distintivo: "En 4 días" });
    expect(estadoDeJornada("2026-12-01", HOY).distintivo).toBe("Hoy");
    expect(estadoDeJornada("2026-11-30", HOY).distintivo).toBe("Ayer");
    expect(estadoDeJornada("2026-11-27", HOY)).toEqual({ tono: "pasada", dias: -4, distintivo: "Hace 4 días" });
  });

  it("la fecha corta y «2 de diciembre»", () => {
    expect(fechaNumerica("2026-12-02")).toBe("02/12/2026");
    expect(diaYMes("2026-12-02")).toBe("2 de diciembre");
    expect(diaYMes("2027-01-15")).toBe("15 de enero");
  });

  it("parte el Id para resaltar su fecha; sin fecha, todo queda antes", () => {
    expect(partesDelIdentificador("OCF-001-02-DIC-2026")).toEqual({
      antes: "OCF-001-",
      fecha: "02-DIC-2026",
      despues: "",
    });
    expect(partesDelIdentificador("Se asignará al registrar")).toEqual({
      antes: "Se asignará al registrar",
      fecha: "",
      despues: "",
    });
  });
});
