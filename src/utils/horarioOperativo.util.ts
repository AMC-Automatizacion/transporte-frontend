/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Horario de los operativos
 * Archivo: horarioOperativo.util.ts
 * Responsabilidad: El horario de un operativo como se lee en el cuadro: «08H00 a 16H30».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA NOTACIÓN INSTITUCIONAL DEL CUADRO (2026-12-04, plan «formato de hora con H»). El horario de los
 * operativos se lee en 24 h con «H», sin AM/PM y sin «+1 día»: «08H00 a 16H30»; un turno que cruza
 * la medianoche se lee igual, «20H00 a 04H00». Es lo que ya escriben las exportaciones del servidor
 * (`comoHoraInstitucional`, `libro-cuadro-xlsx.ts`).
 *
 * Lo usan Registro, Mis operativos, Jornada del Día y Matriz Consolidada (tablas, formularios y sus
 * resúmenes). Las horas que no son de un operativo (ventanas, parámetros, Planificar, Órdenes)
 * siguen en 12 h con `formatHora12`. Hacia el servidor la hora sigue en «HH:mm».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { esHoraDeReloj } from "./horario.util.ts";

/** Sin una de las dos horas, el horario se lee así. */
export const SIN_HORARIO = "—";

/** «08:00» → «08H00»; «8:00» → «08H00». Lo que no es una hora de reloj vuelve tal cual. */
export const formatHoraOperativo = (hora: string): string => {
  const partes = /^\s*(\d{1,2})[:Hh.](\d{2})\s*$/.exec(hora ?? "");
  if (!partes) return hora;
  const normalizada = `${partes[1].padStart(2, "0")}:${partes[2]}`;
  return esHoraDeReloj(normalizada) ? normalizada.replace(":", "H") : hora;
};

/** «08H00 a 16H30»; «20H00 a 04H00» si cruza la medianoche (sin marca); «—» si falta una hora. */
export const formatHorarioOperativo = (
  horaInicio: string | null | undefined,
  horaFin: string | null | undefined,
): string =>
  horaInicio && horaFin
    ? `${formatHoraOperativo(horaInicio)} a ${formatHoraOperativo(horaFin)}`
    : SIN_HORARIO;

/**
 * El horario tal como lo arma el servidor («08H00 A 16H30», «08:00–16:30», «08:00 – 16:30») en la
 * notación del cuadro: «08H00 a 16H30». Un texto que no es un rango vuelve tal cual; vacío, «—».
 */
export const horarioOperativoDeTexto = (horario: string | null | undefined): string => {
  if (!horario || horario.trim() === "") return SIN_HORARIO;
  const partes = /^\s*(\d{1,2}[:Hh.]\d{2})\s*(?:a|–|-)\s*(\d{1,2}[:Hh.]\d{2})\s*$/i.exec(horario);
  return partes ? formatHorarioOperativo(partes[1], partes[2]) : horario;
};
