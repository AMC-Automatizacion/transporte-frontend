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
  diaDeSemanaYNumero,
  diaYMes,
  diasDesdeHoy,
  estadoDeJornada,
  fechaNumerica,
  lineaDeJornadaCerrada,
  partesDelIdentificador,
  textoChipDeJornada,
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

  /* RN-56 por jornada (2026-12-01): el tono sale de si el registro de ESA fecha está abierto. */
  it("abierta: mañana verde y posterior naranja; cerrada: roja con su distintivo relativo", () => {
    expect(estadoDeJornada("2026-12-02", HOY, true)).toEqual({ tono: "manana", dias: 1, distintivo: "Mañana" });
    expect(estadoDeJornada("2026-12-04", HOY, true)).toEqual({ tono: "posterior", dias: 3, distintivo: "En 3 días" });
    expect(estadoDeJornada("2026-12-02", HOY, false)).toEqual({ tono: "pasada", dias: 1, distintivo: "Mañana" });
    expect(estadoDeJornada("2026-12-01", HOY, false)).toEqual({ tono: "pasada", dias: 0, distintivo: "Hoy" });
    expect(estadoDeJornada("2026-11-30", HOY, false).distintivo).toBe("Ayer");
    expect(estadoDeJornada("2026-11-27", HOY, false).distintivo).toBe("Hace 4 días");
  });

  it("el chip de cierre de la fecha elegida", () => {
    const base = { hoy: HOY, horaCierre: "13:46" };
    expect(
      textoChipDeJornada({ ...base, abierta: true, fechaCierre: HOY, minutosRestantes: 226 }),
    ).toBe("Cierra hoy 1:46 PM · quedan 3 h 46 min");
    expect(
      textoChipDeJornada({ ...base, abierta: true, fechaCierre: "2026-12-02", minutosRestantes: 1666 }),
    ).toBe("Cierra el miércoles 2 a la 1:46 PM");
    expect(
      textoChipDeJornada({ ...base, abierta: false, fechaCierre: "2026-11-30", minutosRestantes: null }),
    ).toBe("Cerrado");
    expect(
      textoChipDeJornada({ hoy: HOY, abierta: true, fechaCierre: null, horaCierre: null, minutosRestantes: null }),
    ).toBeNull();
  });

  it("la línea de la franja roja dice cuándo cerró", () => {
    expect(lineaDeJornadaCerrada("2026-12-01", "13:46")).toBe(
      "El registro para esta jornada cerró el 1 de diciembre a la 1:46 PM.",
    );
    expect(lineaDeJornadaCerrada(null, null)).toBe("El registro para esta jornada ya cerró.");
    expect(diaDeSemanaYNumero("2026-12-06")).toBe("domingo 6");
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
