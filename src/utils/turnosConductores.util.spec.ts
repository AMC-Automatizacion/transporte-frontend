/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Turnos de conductores
 * Archivo: turnosConductores.util.spec.ts
 * Responsabilidad: Verificar las reglas puras de Turnos: rachas sin libre, cobertura, cambios sin
 *                  publicar, turno base, el escalonado de descansos y «Corregir descansos».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 */

import { describe, expect, it } from "vitest";

import type { CeldaCobertura, PersonaCobertura } from "../interfaces/Cobertura.ts";
import {
  cambiosSinPublicar,
  conTurnoPorDia,
  desfaseDeArranque,
  desfaseEscalonado,
  diasConCoberturaInsuficiente,
  diasSeguidosAntes,
  indiceDesdeHoy,
  rachasSinLibre,
  rotarCiclo,
  turnoBase,
} from "./turnosConductores.util.ts";

const CON_TURNO = new Set(["DIA", "NOCHE", "ECU_NOCHE", "ADMINISTRATIVO"]);

const celdas = (letras: string): CeldaCobertura[] => {
  const nombre: Record<string, string | null> = {
    D: "DIA",
    N: "NOCHE",
    E: "ECU_NOCHE",
    A: "ADMINISTRATIVO",
    L: "LIBRE",
    "-": null,
  };
  return [...letras].map((letra, i) => ({
    fecha: `2026-11-${String(i + 1).padStart(2, "0")}`,
    estado: letra === "V" ? "VACACIONES" : nombre[letra],
    esAusencia: letra === "V",
  }));
};

const persona = (id: number, letras: string): PersonaCobertura => ({
  funcionarioId: id,
  nombre: `P${id}`,
  cargo: null,
  zonalId: null,
  zona: null,
  denominacion: null,
  avisos: 0,
  celdas: celdas(letras),
});

describe("rachasSinLibre", () => {
  it("más de 6 días seguidos con D, N, E o A forman una racha; 6 justos no", () => {
    expect(rachasSinLibre(celdas("DDDNNNA"), 6, CON_TURNO)).toEqual([{ desde: 0, hasta: 6, dias: 7 }]);
    expect(rachasSinLibre(celdas("DDDNNNL"), 6, CON_TURNO)).toEqual([]);
  });

  it("libre, sin turno y una ausencia cortan la racha", () => {
    expect(rachasSinLibre(celdas("DDDD-DDDD"), 6, CON_TURNO)).toEqual([]);
    expect(rachasSinLibre(celdas("DDDDVDDDD"), 6, CON_TURNO)).toEqual([]);
  });

  it("sin máximo configurado no se evalúa", () => {
    expect(rachasSinLibre(celdas("DDDDDDDDDD"), null, CON_TURNO)).toEqual([]);
    expect(rachasSinLibre(celdas("DDDDDDDDDD"), 0, CON_TURNO)).toEqual([]);
  });
});

describe("cobertura y cambios", () => {
  it("con turno por día cuenta D, N, E y A, no L ni ausencias; insuficiente si hay menos que requeridos", () => {
    const personas = [persona(1, "DLV"), persona(2, "AND")];
    const con = conTurnoPorDia(personas, 3, CON_TURNO);
    expect(con).toEqual([2, 1, 1]);
    expect(
      diasConCoberturaInsuficiente(["2026-11-01", "2026-11-02", "2026-11-03"], con, {
        "2026-11-02": 2,
        "2026-11-03": 1,
      }),
    ).toEqual(["2026-11-02"]);
    // Desde el 3 (hoy), el 2 ya no se lista.
    expect(
      diasConCoberturaInsuficiente(["2026-11-01", "2026-11-02", "2026-11-03"], con, { "2026-11-02": 2 }, "2026-11-03"),
    ).toEqual([]);
  });

  it("un cambio sin publicar es una celda distinta de lo publicado; las ausencias no cuentan", () => {
    const uno = persona(1, "DNV");
    uno.celdas[0].publicado = "DIA";
    uno.celdas[1].publicado = "DIA";
    uno.celdas[2].publicado = null;
    expect(cambiosSinPublicar([uno])).toBe(1);
  });

  it("turno base: el turno con servicio más frecuente; sin ninguno, null", () => {
    expect(turnoBase(celdas("NNDL"), ["DIA", "NOCHE", "ECU_NOCHE", "ADMINISTRATIVO"])).toBe("NOCHE");
    expect(turnoBase(celdas("LL--"), ["DIA", "NOCHE"])).toBeNull();
  });
});

describe("escalonar descansos", () => {
  it("desfasa cada conductor ⌊largo / n⌋ días, y con uno solo no desfasa", () => {
    expect(desfaseEscalonado(0, 2, 7)).toBe(0);
    expect(desfaseEscalonado(1, 2, 7)).toBe(3);
    expect(desfaseEscalonado(2, 3, 7)).toBe(4);
    expect(desfaseEscalonado(0, 1, 7)).toBe(0);
    expect(rotarCiclo([..."DDDDDLL"], 3).join("")).toBe("DDLLDDD");
  });
});

describe("«Corregir descansos» y días pasados (2026-11-26)", () => {
  it("rachasSinLibre con `desde` deja fuera el tramo que terminó antes de hoy", () => {
    const fila = celdas("DDDDDDDL-DDDDDDD");
    expect(rachasSinLibre(fila, 6, CON_TURNO)).toHaveLength(2);
    expect(rachasSinLibre(fila, 6, CON_TURNO, 8).map((r) => r.desde)).toEqual([9]);
  });

  it("indiceDesdeHoy: hoy, 0 en un mes futuro y el largo en uno pasado", () => {
    const dias = ["2026-11-01", "2026-11-02", "2026-11-03"];
    expect(indiceDesdeHoy(dias, "2026-11-02")).toBe(1);
    expect(indiceDesdeHoy(dias, "2026-10-20")).toBe(0);
    expect(indiceDesdeHoy(dias, "2026-12-01")).toBe(3);
  });

  it("diasSeguidosAntes cuenta hacia atrás hasta un libre o una ausencia", () => {
    expect(diasSeguidosAntes(celdas("LDDDDDDD"), 8, CON_TURNO)).toBe(7);
    expect(diasSeguidosAntes(celdas("DDVDD"), 5, CON_TURNO)).toBe(2);
    expect(diasSeguidosAntes(celdas("DDL"), 3, CON_TURNO)).toBe(0);
  });

  it("desfaseDeArranque: en su libre al llegar al máximo; con escalonar, el segundo trabaja un día más", () => {
    const ciclo = [..."DDDDDLL"].map((l) => (l === "D" ? "DIA" : "LIBRE"));
    const base = { maximo: 6, ciclo, descanso: "LIBRE", escalonar: true };
    expect(desfaseDeArranque({ ...base, previos: 5, ordenEntreAfectados: 0 })).toBeNull();
    expect(desfaseDeArranque({ ...base, previos: 6, ordenEntreAfectados: 0 })).toBe(5);
    expect(desfaseDeArranque({ ...base, previos: 9, ordenEntreAfectados: 1 })).toBe(4);
    expect(desfaseDeArranque({ ...base, previos: 9, ordenEntreAfectados: 1, escalonar: false })).toBe(5);
    expect(desfaseDeArranque({ ...base, previos: 9, ordenEntreAfectados: 0, maximo: null })).toBeNull();
    expect(rotarCiclo(ciclo, 5)[0]).toBe("LIBRE");
  });
});
