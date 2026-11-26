/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Traslados entre zonales
 * Archivo: matrizTraslados.util.spec.ts
 * Responsabilidad: Verificar las reglas puras de la matriz: grupos, calor, validación, completar con
 *                  el regreso, ruta alternativa, la propuesta de la base y los estimados de DMQ.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 */

import { describe, expect, it } from "vitest";

import type { TramoPlanificado } from "../interfaces/Planificacion.ts";
import { trasladosDe } from "./lineaTiempo.util.ts";
import {
  completarConRegreso,
  esMinutoValido,
  nivelDeCalor,
  nombreCorto,
  ordenarPorGrupo,
  paresEstimadosDmq,
  propuestaDeLaBase,
  rutaAlternativa,
} from "./matrizTraslados.util.ts";

const Z = [
  { id: 1, nombre: "Zonal Quitumbe", sector: "SUR", codigo: "QUITUMBE" },
  { id: 2, nombre: "Zonal Calderón", sector: "NORTE", codigo: "CALDERON" },
  { id: 3, nombre: "Zonal Chocó Andino", sector: "NORTE", codigo: "CHOCO_ANDINO", fueraDelMaximo: true },
  { id: 9, nombre: "Matriz", sector: "CENTRO", codigo: "MATRIZ", esBase: true },
  { id: 11, nombre: "DMQ", sector: null, esTodoElDistrito: true },
];

describe("matriz de traslados", () => {
  it("agrupa Base, Norte, Centro, Sur, Valle y quita el prefijo «Zonal»", () => {
    expect(ordenarPorGrupo(Z.slice(0, 4)).map((z) => z.id)).toEqual([9, 2, 3, 1]);
    expect(nombreCorto("Zonal Calderón")).toBe("Calderón");
    expect(nombreCorto("Matriz")).toBe("Matriz");
  });

  it("mapa de calor y validación 5–240", () => {
    expect([30, 31, 60, 61, 90, 91].map(nivelDeCalor)).toEqual([1, 2, 2, 3, 3, 4]);
    expect(["5", "240", "45"].every(esMinutoValido)).toBe(true);
    expect(["4", "241", "", "1.5", "abc"].some(esMinutoValido)).toBe(false);
  });

  it("completar con el regreso solo llena los vacíos con un regreso propio", () => {
    const valores: Record<string, string> = { "1-2": "45", "2-3": "", "3-2": "90", "2-1": "50" };
    const valorDe = (o: number, d: number) => valores[`${o}-${d}`] ?? "";
    expect(completarConRegreso(Z.slice(0, 3), valorDe)).toEqual({ "2-3": "90" });
  });

  it("▲ con una ruta por otra zonal más de 20 min más corta", () => {
    const propio = (a: number, b: number) =>
      ({ "1-2": 20, "2-3": 20, "1-3": 70 } as Record<string, number>)[`${a}-${b}`] ?? null;
    expect(rutaAlternativa(1, 3, Z, propio)).toEqual({ via: 2, minutos: 40 });
    const justo = (a: number, b: number) =>
      ({ "1-2": 20, "2-3": 20, "1-3": 60 } as Record<string, number>)[`${a}-${b}`] ?? null;
    expect(rutaAlternativa(1, 3, Z, justo)).toBeNull();
  });

  it("la propuesta de la base, ida y vuelta, solo para los pares sin tiempo", () => {
    const tiene = (o: number, d: number) => o === 9 && d === 1;
    expect(propuestaDeLaBase(Z, tiene)).toEqual({
      "1-9": "40",
      "9-2": "40",
      "2-9": "40",
      "9-3": "105",
      "3-9": "105",
    });
  });

  it("DMQ: el mayor tiempo propio desde la zonal, sin Chocó Andino, en los dos sentidos", () => {
    const pares = [
      { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 45 },
      { zonalOrigenId: 1, zonalDestinoId: 3, minutos: 120 },
      { zonalOrigenId: 1, zonalDestinoId: 9, minutos: 40 },
    ];
    expect(paresEstimadosDmq(Z, pares)).toEqual([
      { zonalOrigenId: 1, zonalDestinoId: 11, minutos: 45 },
      { zonalOrigenId: 11, zonalDestinoId: 1, minutos: 45 },
    ]);
  });

  it("en la línea de tiempo, el traslado que toca DMQ se marca estimado", () => {
    const tramo = (id: number, inicio: string, fin: string, zonal: { id: number; sector: string | null }) =>
      ({
        id,
        operativoId: id,
        horaInicio: inicio,
        horaFin: fin,
        zonalOrigen: { ...zonal, nombre: "" },
        zonalDestino: { ...zonal, nombre: "" },
      }) as unknown as TramoPlanificado;
    const tabla = {
      pares: [{ zonalOrigenId: 1, zonalDestinoId: 11, minutos: 45 }],
      reglaGeneral: { mismaZona: 15, mismoSector: 30, otroSector: 60 },
      estimadosDmq: new Set([11]),
    };
    const [segmento] = trasladosDe(
      [tramo(1, "08:00", "10:00", { id: 1, sector: "SUR" }), tramo(2, "11:00", "12:00", { id: 11, sector: null })],
      "05:00",
      tabla,
    );
    expect(segmento.requerido).toBe(45);
    expect(segmento.estimado).toBe(true);
  });
});
