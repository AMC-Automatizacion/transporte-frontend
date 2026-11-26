/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Aprobación por persona
 * Archivo: departamentos.ts
 * Responsabilidad: El nombre corto de cada departamento, para los chips de la columna Personal.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * El chip de atribución («Lo aprueba DMIT») va en una sola línea dentro de la columna Personal: el
 * nombre completo («DMIT · Instrucción») no cabe y se lee en el tooltip. Un solo mapa para la
 * Jornada y la Matriz, para no repetir los textos.
 */

import type { RolDepartamental } from "./env.ts";

export const NOMBRE_CORTO_DEPARTAMENTO: Partial<Record<RolDepartamental, string>> = {
  DMIT_INSTRUCTOR: "DMIT",
  DMIP_OPERATIVOS: "Operativos",
  DMIP_INSPECCIONES: "Inspecciones",
};

/** El nombre corto del departamento; sin entrada en el mapa, el nombre que manda el servidor. */
export function nombreCortoDepartamento(persona: {
  departamento?: RolDepartamental | null;
  departamentoNombre?: string;
}): string | undefined {
  return (
    (persona.departamento ? NOMBRE_CORTO_DEPARTAMENTO[persona.departamento] : undefined) ??
    persona.departamentoNombre
  );
}
