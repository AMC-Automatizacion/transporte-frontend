/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: Planificacion.ts
 * Responsabilidad: Tipos de la planificación por tramos, el optimizador, el fin del día y la
 *                  operación diaria del vehículo (Fases 4 y 5).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Son el espejo de los contratos del servidor (`/transporte/planificacion`, `/evaluar`,
 * `/tramos/*`, `/optimizar*`, `/priorizacion`, `/fin-del-dia`, `/movilizacion`, `/checklist`,
 * `/kilometraje`, `/vales`). Las horas viajan «HH:MM»; las franjas, en MINUTOS sobre la línea que
 * empieza en `inicioJornada` (05H00): el navegador no recalcula los parámetros (regla 2).
 */

import type { TipoTransporte } from "./Operativo.ts";

export type TipoTramo = "DEJAR" | "RETIRAR" | "COMPLETO" | "TAREA";
export type TurnoConductor = "DIA" | "NOCHE" | "ECU_NOCHE" | "LIBRE" | "ADMINISTRATIVO";
export type EstadoEvaluacion = "OK" | "AVISO" | "DURO";

/** Minutos sobre la línea de la jornada (0 = `inicioJornada`). `fin` puede pasar de 1440. */
export interface FranjaLinea {
  inicio: number;
  fin: number;
}

export interface ZonalCorta {
  id: number;
  nombre: string;
  sector: string | null;
}

export interface OperativoPlanificado {
  id: number;
  identificador: string;
  formulario: string;
  horaInicio: string;
  horaFin: string;
  tipoTransporte: TipoTransporte;
  esMacrooperativo: boolean;
  /**
   * ALV-07 (2026-10-07): el registro cambió el tipo de transporte con la asignación hecha y esta se
   * liberó. La DAF lo ve como «Transporte liberado» hasta volver a asignarlo.
   */
  transporteLiberado?: boolean;
  estadoTransporte: string;
  /**
   * Departamento que lo registró, en palabras («Inspección · Unidad de Operativos»). Desde la
   * versión consolidada (2026-10-06) el servidor lo envía legible: es lo que se pinta, nunca el código.
   */
  departamento: string;
  /** El código del rol que lo registró (para decidir, no para mostrar). */
  departamentoCodigo?: string;
  zonal: ZonalCorta | null;
  funcionarios: { id: number; nombre: string }[];
  bloque: number | null;
}

export interface BloquePlanificado {
  operativoIds: number[];
  funcionarioIds: number[];
  enCadena: boolean;
}

export interface TramoPlanificado {
  id: number;
  operativoId: number | null;
  identificador: string | null;
  tipo: TipoTramo;
  horaInicio: string;
  horaFin: string;
  cruzaMedianoche: boolean;
  conductorId: number | null;
  conductor: string | null;
  vehiculoId: number | null;
  placa: string | null;
  zonalOrigen: ZonalCorta | null;
  zonalDestino: ZonalCorta | null;
  compartidoConTramoId: number | null;
  descripcion: string | null;
  mantenimientoId?: number | null;
}

export interface ConductorPlanificado {
  id: number;
  nombre: string;
  sector: string | null;
  tipoContrato: string | null;
  parqueaderoAutorizado: boolean;
  actaVigente: boolean;
  turno: TurnoConductor | null;
  activado: boolean;
  ausente: boolean;
  /** Minuto de HOY (línea 05H00) en que terminó su último tramo de ayer; > 0 = vino de noche. */
  ultimoFinAyer: number | null;
  vehiculoHabitualId: number | null;
}

export interface VehiculoPlanificado {
  id: number;
  placa: string;
  tipo?: string | null;
  asientos: number | null;
  enTaller: boolean;
  amaneceEn: { zonalId: number | null; sector: string | null } | null;
  llevadoPor?: number | null;
  avisoCombustible?: boolean;
}

export interface Planificacion {
  fecha: string;
  inicioJornada: string;
  /**
   * Franjas en MINUTOS DESDE `inicioJornada` (la misma escala que `minutoEnLinea`), ya convertidas
   * por el servidor: el navegador las dibuja tal cual, sin volver a restar el inicio.
   */
  ventanaNombramiento?: FranjaLinea;
  ventanasTurno?: { DIA: FranjaLinea; NOCHE: FranjaLinea; ECU_NOCHE: FranjaLinea };
  operativos: OperativoPlanificado[];
  bloques: BloquePlanificado[];
  tramos: TramoPlanificado[];
  conductores: ConductorPlanificado[];
  vehiculos: VehiculoPlanificado[];
}

export interface MotivoEvaluacion {
  codigo: string;
  mensaje: string;
  tipo: "DURO" | "AVISO";
}

export interface EvaluacionConductor {
  conductorId: number;
  nombre: string;
  estado: EstadoEvaluacion;
  motivos: MotivoEvaluacion[];
  costo: number;
  vehiculoId: number | null;
}

/** Un bloque a asignar: los operativos de una cadena, o tramos sueltos (dejar/retirar/tarea). */
export interface SeleccionBloque {
  operativoIds: number[];
  tramoIds?: number[];
  /** Si viene de una TAREA de taller: se asigna por su endpoint propio. */
  tareaId?: number;
  etiqueta: string;
}

export interface PropuestaOptimizacion {
  estrategia: string;
  cubiertos: number;
  total: number;
  avisos: number;
  asignaciones: {
    tramoIds: number[];
    operativoIds: number[];
    identificadores: string[];
    conductorId: number;
    conductor: string;
    vehiculoId: number | null;
    placa: string | null;
    avisos: string[];
  }[];
  activaciones: { conductorId: number; motivo: string; conductor: string }[];
  compartidos: { tramoId: number; compartidoConTramoId: number }[];
  sinRecurso: {
    operativoId: number | null;
    identificador: string | null;
    tramoIds: number[];
    motivo: string;
  }[];
}

export interface ResultadoConfirmacion {
  aplicadas: number;
  omitidas: { tramoIds: number[]; conductorId: number; motivo: string }[];
  activados: number[];
  compartidos: number;
  compartidosOmitidos: { tramoId: number; motivo: string }[];
}

export interface ResultadoPriorizacion {
  solicitudId: number;
  creada: boolean;
  rolRequerido: string;
  estado: string;
  observacion: string | null;
}

export type TipoGuarda = "GARAJE" | "DOMICILIO" | "TALLER";

export interface SugerenciaFinDelDia {
  vehiculoId: number;
  placa: string;
  tipo: "GARAJE" | "DOMICILIO";
  ubicacionId: number | null;
  ubicacion: string | null;
  conductorId: number | null;
  tarde: boolean;
  motivo: string;
  continuidad: string;
  declarada: { tipo: TipoGuarda; ubicacion: string | null; conductorId: number | null } | null;
  avisoCombustible: boolean;
}

export interface GuardaFinal {
  vehiculoId: number;
  tipo: TipoGuarda;
  ubicacionId: number | null;
  conductorId?: number | null;
  observacion?: string | null;
}

export interface ResultadoFinDelDia {
  guardadas: number;
  errores: { vehiculoId: number; motivo: string }[];
}

export interface ChecklistVehiculo {
  fecha: string;
  vehiculoId: number;
  conductorId: number;
  items: Record<string, boolean>;
  observacion?: string;
  kilometrajeSalida?: number;
}
