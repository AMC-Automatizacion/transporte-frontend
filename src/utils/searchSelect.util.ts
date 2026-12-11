/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: searchSelect.util.ts
 * Responsabilidad: La regla de la lista dependiente de `ui/SearchSelect`: qué opciones quedan con los
 *   padres elegidos y qué valor sigue valiendo al quitar uno.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 */

import type { OpcionBuscable } from "../components/ui/SelectUnicoBuscable.tsx";

/** El padre de una opción dependiente (la zonal de un punto). */
export type ClavePadre = string | number;

/** Una opción de la selección simple; con `dependsOn`, `padre` dice a qué opción del otro campo pertenece. */
export type OpcionSearchSelect = OpcionBuscable & { padre?: ClavePadre };

/**
 * Las opciones que quedan con los padres elegidos. Las que no tienen padre (la elegida pendiente,
 * la captura libre) quedan siempre.
 */
export const opcionesDeLosPadres = (
  opciones: readonly OpcionSearchSelect[],
  padres: readonly ClavePadre[],
): OpcionSearchSelect[] => {
  const elegidos = new Set(padres.map(String));
  return opciones.filter((opcion) => opcion.padre === undefined || elegidos.has(String(opcion.padre)));
};

/** El valor que sigue valiendo tras cambiar los padres: «» si su opción era de un padre quitado. */
export const valorDependienteVigente = (
  valor: string,
  opciones: readonly OpcionSearchSelect[],
  padres: readonly ClavePadre[],
): string => {
  if (valor === "") return valor;
  const opcion = opciones.find((una) => una.clave === valor);
  if (!opcion || opcion.padre === undefined) return valor;
  return padres.some((padre) => String(padre) === String(opcion.padre)) ? valor : "";
};
