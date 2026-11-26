/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Sistema de diseño
 * Archivo: estadoTransporte.util.ts
 * Responsabilidad: Decir, igual en todas las pantallas, qué se lee en Conductor y Placa y con qué tono.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TRES CASOS, UN CRITERIO (sistema de diseño, 2026-11-14). Antes había cuatro maneras de decir lo
 * mismo: «Sin conductor» en ámbar en Registro y Mis operativos, «Sin asignar» con relleno en la
 * Jornada y la Matriz, «Sin asignar» en texto ámbar en el Detalle, y «—» o «Propios medios» según
 * la pantalla. Ahora:
 *
 *   · Propios medios / Otra institución → neutro: «Propios medios» (u «Otra institución») y la
 *     placa «No se activa». La DAF no asigna nada.
 *   · Asignado                          → éxito: el conductor y la placa.
 *   · Sin asignar                       → advertencia: en las TABLAS, la celda amarilla con borde
 *     (`CLASE_CELDA_SIN_ASIGNAR`); en las TARJETAS (Detalle), una insignia.
 *
 * Son los mismos textos que el Excel de la Matriz (`transporte-otra-institucion.ts` del servidor).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { EstadoTransporteVisible } from "../interfaces/Operativo.ts";

export const TEXTO_SIN_ASIGNAR = "Sin asignar";
export const TEXTO_PROPIOS_MEDIOS = "Propios medios";
export const TEXTO_OTRA_INSTITUCION = "Otra institución";
export const TEXTO_NO_SE_ACTIVA = "No se activa";

/** La celda de una tabla con la logística pendiente: amarillo con borde (dato que falta). */
export const CLASE_CELDA_SIN_ASIGNAR =
  "bg-alerta-fondo font-semibold ring-1 ring-alerta-borde ring-inset";
/** La misma, cuando el vehículo es obligatorio: el borde en rojo (RN-41). */
export const CLASE_CELDA_SIN_ASIGNAR_CRITICA =
  "bg-alerta-fondo font-semibold ring-2 ring-error ring-inset";

export type TonoTransporte = "neutro" | "exito" | "aviso";

/**
 * EL ESTADO QUE SE LEE (2026-11-18). Todo operativo nace PENDIENTE y solo la DAF lo cambia; en un
 * formulario sin vehículo (`NO_APLICA`) o con el tipo «Propios medios» / «Otra institución» la DAF
 * no tiene nada que decidir y la columna Estado decía «Pendiente» para siempre, junto a «Propios
 * medios» / «No se activa» (OCF-001-18-NOV-2026). Es el espejo de `estado-transporte-visible.ts` del
 * servidor: una asignación real manda, luego el tipo sin vehículo, luego el formulario.
 */
export function estadoTransporteVisible(operativo: {
  estadoTransporte: "PENDIENTE" | "ASIGNADO" | "PROPIOS_MEDIOS";
  tipoTransporte?: string | null;
  politicaVehiculo?: string | null;
}): EstadoTransporteVisible {
  if (operativo.estadoTransporte === "ASIGNADO") return "ASIGNADO";
  if (operativo.tipoTransporte === "OTRA_INSTITUCION") return "OTRA_INSTITUCION";
  if (
    operativo.estadoTransporte === "PROPIOS_MEDIOS" ||
    operativo.tipoTransporte === "PROPIOS_MEDIOS" ||
    operativo.politicaVehiculo === "NO_APLICA"
  ) {
    return "PROPIOS_MEDIOS";
  }
  return "PENDIENTE";
}

/** Lo que se lee en el conductor y en la placa, y su tono. */
export interface TransporteVisible {
  tono: TonoTransporte;
  conductor: string;
  placa: string;
}

/**
 * El transporte de un operativo, como lo dicen todas las pantallas. `asignados` son los pares
 * conductor/placa que ya tiene (el primero manda).
 */
export function transporteVisible(operativo: {
  tipoTransporte?: string | null;
  estadoTransporte?: string | null;
  asignados?: readonly { conductor: string; placa?: string | null }[];
}): TransporteVisible {
  if (operativo.tipoTransporte === "OTRA_INSTITUCION") {
    return { tono: "neutro", conductor: TEXTO_OTRA_INSTITUCION, placa: TEXTO_NO_SE_ACTIVA };
  }
  if (
    operativo.tipoTransporte === "PROPIOS_MEDIOS" ||
    operativo.estadoTransporte === "PROPIOS_MEDIOS"
  ) {
    return { tono: "neutro", conductor: TEXTO_PROPIOS_MEDIOS, placa: TEXTO_NO_SE_ACTIVA };
  }
  const [primero] = operativo.asignados ?? [];
  if (primero) {
    return {
      tono: "exito",
      conductor: primero.conductor,
      placa: primero.placa ?? TEXTO_SIN_ASIGNAR,
    };
  }
  return { tono: "aviso", conductor: TEXTO_SIN_ASIGNAR, placa: TEXTO_SIN_ASIGNAR };
}
