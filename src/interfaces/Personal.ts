/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: Personal.ts
 * Responsabilidad: Declarar el maestro de personal y su disponibilidad.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * EL VEREDICTO DE ELEGIBILIDAD NO TRAE DATOS DEL FUNCIONARIO, y esa ausencia es la
 * frontera de M-12: el servidor responde si la persona puede salir y por qué, nunca los
 * antecedentes con los que lo decidió. Sin acceso a ellos, la interfaz no puede
 * reimplementar las reglas de descanso aunque quisiera.
 */

import type { AreaPersonal } from "./Formulario";
import type { RolDepartamental } from "../config/env";

export type TipoContrato = "NOMBRAMIENTO" | "OCASIONAL";

export type EstadoDisponibilidad =
  | "DISPONIBLE"
  | "VACACIONES"
  | "REPOSO_MEDICO"
  | "CALAMIDAD"
  | "PERMISO"
  | "MANTENIMIENTO";

/** Respuesta de `GET /administracion/personal`. */
export interface Funcionario {
  id: number;
  cedula: string;
  apellidos: string;
  nombres: string;
  telefono: string | null;
  cargo: string | null;
  area: AreaPersonal;
  tipoContrato: TipoContrato;
  direccion: RolDepartamental;
  activo: boolean;
}

/**
 * Persona ofrecida en el desplegable de asignación.
 *
 * `elegible` en falso llega **con su motivo** y sin datos personales: el desplegable la
 * muestra deshabilitada con la explicación, en lugar de esconderla. Que desaparezca sin
 * decir por qué es lo que obliga a preguntar por teléfono.
 */
export interface PersonaElegible {
  funcionarioId: number;
  nombre: string;
  area: AreaPersonal;
  elegible: boolean;
  codigo?: string;
  motivo?: string;
}

export interface Disponibilidad {
  id: number;
  funcionarioId: number;
  estado: EstadoDisponibilidad;
  desde: string;
  hasta: string;
  /** Solo lo ve el ADMINISTRADOR: puede describir una condición de salud. */
  motivo?: string | null;
}

export interface CrearFuncionario {
  cedula: string;
  apellidos: string;
  nombres: string;
  telefono?: string;
  cargo?: string;
  area: AreaPersonal;
  tipoContrato: TipoContrato;
  direccion: RolDepartamental;
}

export interface RegistrarAusencia {
  estado: EstadoDisponibilidad;
  desde: string;
  hasta: string;
  motivo?: string;
}
