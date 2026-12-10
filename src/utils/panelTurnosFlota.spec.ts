/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Administración de flota
 * Archivo: panelTurnosFlota.spec.ts
 * Responsabilidad: Fijar las reglas puras del panel de turnos y de las acciones de Flota: solo lo
 *   publicado, los conteos de las tarjetas, el próximo libre, el motivo de «Eliminar» y el nombre.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { describe, expect, it } from "vitest";

import type { CeldaCobertura } from "../interfaces/Cobertura.ts";
import { motivoParaEliminar } from "./flota.util.ts";
import { nombrePropio } from "./texto.util.ts";
import {
  hayTurnosPublicados,
  proximoLibre,
  resumenDelMes,
  turnosPublicadosDe,
} from "./turnosConductores.util.ts";

const celda = (dia: number, estado: string | null, publicado: string | null, esAusencia = false): CeldaCobertura => ({
  fecha: `2026-12-${String(dia).padStart(2, "0")}`,
  estado,
  publicado,
  esAusencia,
});

describe("turnos publicados del conductor (D2)", () => {
  it("un cambio sin publicar no se ve; la ausencia trae su estado", () => {
    const dias = turnosPublicadosDe([
      celda(1, "NOCHE", "DIA"),
      celda(2, "VACACIONES", null, true),
      celda(3, "DIA", null),
    ]);
    expect(dias.map((dia) => dia.turno)).toEqual(["DIA", "VACACIONES", null]);
    expect(hayTurnosPublicados(dias)).toBe(true);
  });

  it("un mes en borrador (nada publicado) no tiene turnos, aunque haya ausencias", () => {
    const dias = turnosPublicadosDe([celda(1, "DIA", null), celda(2, "PERMISO", null, true)]);
    expect(hayTurnosPublicados(dias)).toBe(false);
  });

  it("las tarjetas: día + administrativo, noche + ECU noche, libres y sin turno; la ausencia no cuenta (D4)", () => {
    const dias = turnosPublicadosDe([
      celda(1, "DIA", "DIA"),
      celda(2, "ADMINISTRATIVO", "ADMINISTRATIVO"),
      celda(3, "NOCHE", "NOCHE"),
      celda(4, "ECU_NOCHE", "ECU_NOCHE"),
      celda(5, "LIBRE", "LIBRE"),
      celda(6, null, null),
      celda(7, "REPOSO_MEDICO", null, true),
    ]);
    expect(resumenDelMes(dias)).toEqual({ dias: 2, noches: 2, libres: 1, sinTurno: 1 });
  });

  it("el próximo libre es el primero después de hoy", () => {
    const dias = turnosPublicadosDe([celda(1, "LIBRE", "LIBRE"), celda(2, "DIA", "DIA"), celda(5, "LIBRE", "LIBRE")]);
    expect(proximoLibre(dias, "2026-12-02")).toBe("2026-12-05");
    expect(proximoLibre(dias, "2026-12-05")).toBeNull();
  });
});

describe("motivo de «Eliminar» apagado", () => {
  it("con el texto del servidor, «No se puede eliminar: …»; sin él, el genérico", () => {
    expect(motivoParaEliminar({ eliminable: false, motivoNoEliminable: "Tiene 1 traslado. Use «Dar de baja»." })).toBe(
      "No se puede eliminar: tiene 1 traslado. Use «Dar de baja».",
    );
    expect(motivoParaEliminar({ eliminable: false, motivoNoEliminable: null })).toBe(
      "No se puede eliminar: tiene historial de asignaciones. Use «Dar de baja».",
    );
  });

  it("se puede eliminar, o el servidor no dijo nada: sin motivo", () => {
    expect(motivoParaEliminar({ eliminable: true })).toBeNull();
    expect(motivoParaEliminar({})).toBeNull();
  });
});

describe("nombrePropio", () => {
  it("cada palabra con mayúscula inicial y las partículas en minúscula", () => {
    expect(nombrePropio("ESCALERAS KEVIN ANDRES")).toBe("Escaleras Kevin Andres");
    expect(nombrePropio("DE LA TORRE MARIA DEL CARMEN")).toBe("De la Torre Maria del Carmen");
  });
});
