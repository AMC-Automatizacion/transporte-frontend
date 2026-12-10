/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día y Matriz Consolidada
 * Archivo: jornadaAprobada.util.ts
 * Responsabilidad: Decir si la jornada está aprobada por todas las áreas, el único momento en que
 *   la DAF asigna vehículo y conductor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 *
 * Plan `transporte-backend/docs/PLAN-daf-tras-aprobacion.md` (D1). La regla vive en el servidor
 * (`AprobacionJornadaService.jornadaAprobada`, la misma que permite firmar el cuadro) y llega en
 * `cabecera.jornadaAprobada` de la Jornada y de la Matriz. Aquí solo se lee. Un servidor anterior
 * no la manda: entonces se toma como aprobada y la pantalla se comporta como antes.
 */

/** La cabecera de la Jornada o de la Matriz, con lo único que interesa aquí. */
type ConJornadaAprobada = { jornadaAprobada?: boolean } | null | undefined;

/** ¿Todas las áreas aprobaron su parte? Sin dato, sí (servidor anterior). */
export const isJornadaAprobada = (cabecera: ConJornadaAprobada): boolean => cabecera?.jornadaAprobada ?? true;

/** Lo que dice la celda de transporte DAF mientras la jornada no está aprobada. */
export const TEXTO_VEHICULO_DAF = "Vehículo DAF";
export const LINEA_VEHICULO_DAF = "Se asigna cuando se apruebe la jornada";
