/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Turnos de conductores
 * Archivo: turnosConductores.util.ts
 * Responsabilidad: Reglas puras de «Turnos de conductores»: días seguidos sin libre, cobertura con
 *                  turno frente a requeridos, cambios sin publicar, turno base y el escalonado de
 *                  descansos del cajón «Asignar turnos».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan `transporte-backend/docs/PLAN-turnos-conductores-prototipo.md`:
 *   · «Con turno» = D, N, E o A: los únicos días en que la asignación ofrece al conductor (regla
 *     única de oferta). L, sin turno y una ausencia no cuentan y cortan la racha.
 *   · Un cambio sin publicar es una celda (no ausencia) cuyo turno difiere del publicado
 *     (`celda.publicado`, de la copia que guarda el servidor al publicar).
 *   · Escalonar desfasa el ciclo de cada conductor `i × ⌊largo / n⌋` días, para que no libren el
 *     mismo día.
 *
 * Panel de turnos de Flota (2026-12-02, plan `PLAN-flota-acciones-texto-panel-turnos.md`, D2 y D4):
 * solo lo PUBLICADO (`celda.publicado`; la ausencia, con su estado). Días de turno = Día +
 * Administrativo; noches = Noche + ECU noche.
 */

import type { CeldaCobertura, PersonaCobertura } from "../interfaces/Cobertura.ts";
import { diaSemana } from "./cobertura.util.ts";

/** Un tramo de días seguidos con turno que supera el máximo (índices de columna, inclusivos). */
export interface RachaSinLibre {
  desde: number;
  hasta: number;
  dias: number;
}

const tieneTurno = (celda: CeldaCobertura, conTurno: ReadonlySet<string>): boolean =>
  !celda.esAusencia && celda.estado !== null && conTurno.has(celda.estado);

/**
 * Los tramos de MÁS de `maximo` días seguidos con turno; `null` = la regla no se evalúa. Con
 * `desde` (el índice de hoy, 2026-11-26) un tramo que terminó antes ya no se corrige y no se marca.
 */
export const rachasSinLibre = (
  celdas: readonly CeldaCobertura[],
  maximo: number | null | undefined,
  conTurno: ReadonlySet<string>,
  desde = 0,
): RachaSinLibre[] => {
  if (maximo == null || maximo <= 0) return [];
  const rachas: RachaSinLibre[] = [];
  let inicio = -1;
  celdas.forEach((celda, indice) => {
    const con = tieneTurno(celda, conTurno);
    if (con && inicio < 0) inicio = indice;
    const termina = !con || indice === celdas.length - 1;
    if (termina && inicio >= 0) {
      const fin = con ? indice : indice - 1;
      if (fin - inicio + 1 > maximo && fin >= desde) rachas.push({ desde: inicio, hasta: fin, dias: fin - inicio + 1 });
      inicio = -1;
    }
  });
  return rachas;
};

/** La racha más larga que supera el máximo, o 0. */
export const mayorRacha = (rachas: readonly RachaSinLibre[]): number =>
  rachas.reduce((mayor, racha) => Math.max(mayor, racha.dias), 0);

/** Conductores con turno cada día (columna). */
export const conTurnoPorDia = (
  personas: readonly PersonaCobertura[],
  totalDias: number,
  conTurno: ReadonlySet<string>,
): number[] =>
  Array.from({ length: totalDias }, (_, c) =>
    personas.filter((persona) => {
      const celda = persona.celdas[c];
      return celda ? tieneTurno(celda, conTurno) : false;
    }).length,
  );

/**
 * Los días, desde `desde` (hoy) en adelante, en que hay menos conductores con turno que solicitudes
 * de transporte (2026-11-25: los días pasados ya no se pueden corregir y no se listan). Un día sin
 * operativos registrados (requeridos 0) nunca es insuficiente.
 */
export const diasConCoberturaInsuficiente = (
  dias: readonly string[],
  conTurno: readonly number[],
  requeridos: Readonly<Record<string, number>>,
  desde = "",
): string[] =>
  dias.filter((fecha, c) => fecha >= desde && (conTurno[c] ?? 0) < (requeridos[fecha] ?? 0));

const DIA_CORTO = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** «lun 3»: el día como lo nombra el aviso de cobertura. */
export const diaConSemana = (fecha: string): string =>
  `${DIA_CORTO[diaSemana(fecha)]} ${Number(fecha.slice(8, 10))}`;

/** Las celdas cuyo turno difiere del publicado (las ausencias no cuentan). */
export const cambiosSinPublicar = (personas: readonly PersonaCobertura[]): number =>
  personas.reduce(
    (suma, persona) =>
      suma +
      persona.celdas.filter(
        (celda) => !celda.esAusencia && (celda.estado ?? null) !== (celda.publicado ?? null),
      ).length,
    0,
  );

/**
 * «Turno base: Día» (D5): el turno con servicio más frecuente del mes; empate, el primero en el orden
 * de los estados. Sin ninguno, `null`.
 */
export const turnoBase = (
  celdas: readonly CeldaCobertura[],
  ordenConTurno: readonly string[],
): string | null => {
  const cuenta = new Map<string, number>();
  for (const celda of celdas) {
    if (celda.esAusencia || celda.estado === null || !ordenConTurno.includes(celda.estado)) continue;
    cuenta.set(celda.estado, (cuenta.get(celda.estado) ?? 0) + 1);
  }
  let mejor: string | null = null;
  for (const estado of ordenConTurno) {
    if ((cuenta.get(estado) ?? 0) > (mejor ? (cuenta.get(mejor) ?? 0) : 0)) mejor = estado;
  }
  return mejor;
};

/** El turno publicado de un día del conductor; la ausencia trae su estado (VACACIONES…). */
export interface DiaPublicado {
  fecha: string;
  turno: string | null;
  esAusencia: boolean;
}

/** Los días del mes con lo publicado: un cambio sin publicar no se ve (D2). */
export const turnosPublicadosDe = (celdas: readonly CeldaCobertura[]): DiaPublicado[] =>
  celdas.map((celda) => ({
    fecha: celda.fecha,
    turno: celda.esAusencia ? celda.estado : (celda.publicado ?? null),
    esAusencia: celda.esAusencia,
  }));

/** ¿Hay algún turno publicado en el mes? Sin ninguno, el panel dice «Aún no hay turnos…». */
export const hayTurnosPublicados = (dias: readonly DiaPublicado[]): boolean =>
  dias.some((dia) => !dia.esAusencia && dia.turno !== null);

export interface ResumenMesConductor {
  dias: number;
  noches: number;
  libres: number;
  sinTurno: number;
}

const DE_DIA = new Set(["DIA", "ADMINISTRATIVO"]);
const DE_NOCHE = new Set(["NOCHE", "ECU_NOCHE"]);

/** Las cuatro tarjetas del panel (D4). Las ausencias no cuentan en ninguna. */
export const resumenDelMes = (dias: readonly DiaPublicado[]): ResumenMesConductor => {
  const resumen = { dias: 0, noches: 0, libres: 0, sinTurno: 0 };
  for (const dia of dias) {
    if (dia.esAusencia) continue;
    if (dia.turno === null) resumen.sinTurno += 1;
    else if (DE_DIA.has(dia.turno)) resumen.dias += 1;
    else if (DE_NOCHE.has(dia.turno)) resumen.noches += 1;
    else if (dia.turno === "LIBRE") resumen.libres += 1;
  }
  return resumen;
};

/** El primer día LIBRE después de `hoy`, o `null`. */
export const proximoLibre = (dias: readonly DiaPublicado[], hoy: string): string | null =>
  dias.find((dia) => dia.fecha > hoy && !dia.esAusencia && dia.turno === "LIBRE")?.fecha ?? null;

/** El desfase del ciclo de la persona `indice` entre `total` (escalonar descansos). */
export const desfaseEscalonado = (indice: number, total: number, largo: number): number =>
  total <= 1 || largo <= 1 ? 0 : (indice * Math.floor(largo / total)) % largo;

/*
 * «CORREGIR DESCANSOS» (2026-11-26, plan `PLAN-planificar-paso1-modal-y-turnos-descansos.md`, D4).
 */

/** El índice del primer día editable del mes: hoy, 0 si el mes es futuro, el largo si ya pasó. */
export const indiceDesdeHoy = (dias: readonly string[], hoy: string): number => {
  const indice = dias.findIndex((fecha) => fecha >= hoy);
  return indice < 0 ? dias.length : indice;
};

/** Días seguidos con turno justo antes del índice `desde` (una ausencia o un libre cortan). */
export const diasSeguidosAntes = (
  celdas: readonly CeldaCobertura[],
  desde: number,
  conTurno: ReadonlySet<string>,
): number => {
  let cuenta = 0;
  for (let i = desde - 1; i >= 0; i -= 1) {
    const celda = celdas[i];
    if (!celda || !tieneTurno(celda, conTurno)) break;
    cuenta += 1;
  }
  return cuenta;
};

/**
 * Dónde arranca el ciclo de quien ya llegó al máximo de días seguidos antes de «Desde» (trabajar ese
 * día lo superaría): en su primer día libre. Con «Escalonar», el segundo afectado (y el cuarto…)
 * trabaja un día más antes de librar, para no dejar el día sin cobertura. `null` = no aplica.
 */
export const desfaseDeArranque = ({
  previos,
  maximo,
  ciclo,
  descanso,
  ordenEntreAfectados,
  escalonar,
}: {
  previos: number;
  maximo: number | null | undefined;
  ciclo: readonly string[];
  descanso: string;
  ordenEntreAfectados: number;
  escalonar: boolean;
}): number | null => {
  if (maximo == null || maximo <= 0 || previos < maximo) return null;
  const libre = ciclo.indexOf(descanso);
  if (libre < 0) return null;
  return escalonar && ordenEntreAfectados % 2 === 1 && libre > 0 ? libre - 1 : libre;
};

/** El ciclo rotado `desfase` días: el día 0 del conductor es el día `desfase` del ciclo. */
export const rotarCiclo = <T,>(ciclo: readonly T[], desfase: number): T[] =>
  ciclo.length === 0 ? [] : [...ciclo.slice(desfase % ciclo.length), ...ciclo.slice(0, desfase % ciclo.length)];
