/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: ventanaCarga.util.ts
 * Responsabilidad: Distinguir «todavía no» de «ya no», solo para redactar el aviso.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO DECIDE SI SE PUEDE ESCRIBIR. ESO YA VIENE DECIDIDO.
 *
 * `GET /ventanas/estado` devuelve `abierta`, y esa es la única palabra que gobierna si
 * los controles se habilitan. Aquí solo se elige **cuál de dos frases** acompaña a una
 * ventana cerrada, porque el servidor devuelve un único `mensajeCierre` y los casos 7 y 8
 * del plan piden decir cosas distintas:
 *
 *   · Antes de las 15H00 → «aún no es su turno». La DAF no ha perdido nada: espera.
 *   · Después de las 16H30 → «la ventana ya cerró». La DAF sí llegó tarde.
 *
 * Confundirlas hace que alguien crea que se le pasó el plazo cuando todavía faltan dos
 * horas, y llame por teléfono a preguntar.
 *
 * El mensaje del servidor **se sigue mostrando tal cual** (regla 7 de CLAUDE.md); esto lo
 * acompaña, no lo sustituye.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * SE MIDE EN LA ZONA DE LA VENTANA, no en la del navegador. `zonaHoraria` viaja en la
 * respuesta justamente para eso: comparar contra la hora local de la máquina daría un
 * resultado silenciosamente equivocado en cuanto alguien abriera el sistema desde otro
 * huso.
 */

import type { EstadoVentana } from "../interfaces/Formulario";

export type MomentoDeVentana =
  /** La ventana no restringe: no hay horario configurado o está desactivado. */
  | "SIN_RESTRICCION"
  /** Se puede escribir ahora. */
  | "DENTRO"
  /** Cerrada, y todavía no ha abierto hoy. */
  | "ANTES"
  /** Cerrada, y ya pasó su hora. */
  | "DESPUES"
  /** Cerrada, pero no se puede afirmar de qué lado. Se muestra solo el mensaje del servidor. */
  | "FUERA";

/** `HH:MM` a minutos desde medianoche. */
const aMinutos = (hora: string): number => {
  const [horas, minutos] = hora.split(":").map(Number);
  return horas * 60 + minutos;
};

/** Hora actual, en minutos, dentro de la zona declarada por la ventana. */
export const minutosEnZona = (zona: string, ahora: Date): number => {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: zona,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(ahora);

  return aMinutos(partes);
};

export const momentoRespectoDeVentana = (
  ventana: EstadoVentana | null,
  ahora: Date = new Date(),
): MomentoDeVentana => {
  if (!ventana || !ventana.activo) return "SIN_RESTRICCION";
  if (ventana.abierta) return "DENTRO";

  const { horaApertura, horaCierre } = ventana;

  // Una ventana semanal —de lunes a viernes, por ejemplo— no se resuelve comparando solo
  // la hora, y adivinarlo daría un aviso equivocado el fin de semana. Se calla y deja
  // hablar al servidor.
  if (ventana.diaApertura !== null || ventana.diaCierre !== null) return "FUERA";

  if (!horaApertura || !horaCierre) return "FUERA";

  const apertura = aMinutos(horaApertura);
  const cierre = aMinutos(horaCierre);

  // Ventana que cruza la medianoche: estar fuera significa a la vez «después del cierre»
  // y «antes de la próxima apertura», y lo útil es lo segundo, que dice cuándo volver.
  if (apertura > cierre) return "ANTES";

  return minutosEnZona(ventana.zonaHoraria, ahora) < apertura
    ? "ANTES"
    : "DESPUES";
};
