/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: JornadaDaf.ts
 * Responsabilidad: Tipos del resumen de la jornada DAF, los candidatos por operativo, la simulación
 *                  de libres, los vehículos que salen y la emisión de hojas de ruta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * Espejo de `transporte-backend/docs/CONTRATO-planificar-dia.md`. Las horas viajan «HH:MM»; los
 * textos que el servidor ya redacta (títulos, detalles, motivos) vienen en notación 08H00 y se
 * muestran tal cual (regla 7).
 */

import type { TurnoConductor } from "./Planificacion.ts";

export type Paso = 1 | 2 | 3 | 4;

export type ClaveRequisito = "CUADRO" | "TURNOS" | "CONDUCTORES" | "VEHICULOS" | "VENTANA";

export type AccionRequisito =
  | { tipo: "VER_MATRIZ" }
  | { tipo: "IR_TURNOS" }
  | { tipo: "COMPLETAR_CONDUCTOR"; conductorId: number }
  | { tipo: "CONFIRMAR_VEHICULOS" }
  | { tipo: "CORREGIR_VEHICULOS" };

export interface Requisito {
  clave: ClaveRequisito;
  /** `ESPERA` solo en la ventana (aún no abre). */
  estado: "OK" | "PENDIENTE" | "ESPERA";
  titulo: string;
  detalle: string;
  accion: AccionRequisito | null;
}

export type FaltaConductor = "sector" | "contrato" | "parqueadero";

export interface OperativoJornada {
  id: number;
  identificador: string;
  formulario: string;
  horaInicio: string;
  horaFin: string;
  zonal: string | null;
  zonalId: number | null;
  tipoTransporte: "COMPLETO" | "SOLO_INICIO" | "SOLO_FIN" | "INICIO_Y_FIN";
  esMacrooperativo: boolean;
  transporteLiberado: boolean;
  personas: number;
  cubierto: boolean;
  parcial: boolean;
  tramos: {
    id: number;
    tipo: "DEJAR" | "RETIRAR" | "COMPLETO" | "TAREA";
    horaInicio: string;
    horaFin: string;
    conductorId: number | null;
    conductor: string | null;
    vehiculoId: number | null;
    placa: string | null;
  }[];
  conductores: { id: number; nombre: string }[];
  placas: string[];
}

export type EstadoHojaRuta = "PENDIENTE" | "EMITIDA" | "PENDIENTE_CAMBIO";

export interface AvisoCarril {
  codigo: string;
  mensaje: string;
  tipo: "DURO" | "AVISO";
}

export interface ConductorJornada {
  id: number;
  nombre: string;
  turno: TurnoConductor | null;
  activado: boolean;
  ausente: boolean;
  vehiculoId: number | null;
  placa: string | null;
  vehiculoIds: number[];
  tramoIds: number[];
  avisos: AvisoCarril[];
  /** `null` = sin tramos ese día: no hay hoja que emitir. */
  hojaRuta: { estado: EstadoHojaRuta; emitidaEn: string | null } | null;
}

export interface VehiculoDelDia {
  id: number;
  placa: string;
  tipo: string | null;
  enTaller: boolean;
  /** `null` = todavía sin confirmar. */
  sale: boolean | null;
  enUso?: boolean;
}

export interface SugerenciaGuarda {
  vehiculoId: number;
  placa: string;
  tipo: "GARAJE";
  ubicacionId: number | null;
  ubicacion: string | null;
  conductorId: number | null;
  conductor: string | null;
  tarde: boolean;
  motivo: string;
  continuidad: string;
  avisoCombustible: boolean;
  ultimoOperativo: { identificador: string | null; horaFin: string; lugar: string | null };
  parqueadero: { autorizado: boolean; actaVigente: boolean };
  declarada: {
    tipo: string | null;
    ubicacion: string | null;
    ubicacionId: number | null;
    conductorId: number | null;
    actaNumero: string | null;
  } | null;
}

export interface ResumenJornadaDaf {
  fecha: string;
  pasos: { pasoInicial: Paso; completos: Record<Paso, boolean> };
  preparacion: {
    requisitos: Requisito[];
    listos: boolean;
    pendientes: number;
    conductoresIncompletos: { id: number; nombre: string; faltan: FaltaConductor[] }[];
  };
  ventana: {
    abierta: boolean;
    horaApertura: string | null;
    horaCierre: string | null;
    mensaje: string;
    zonaHoraria: string;
  };
  totales: {
    operativos: number;
    cubiertos: number;
    sinConductor: number;
    propiosMedios: number;
    conductoresEnUso: number;
    libresEnUso: number;
    vehiculosDisponibles: number;
    vehiculosEnUso: number;
    enTaller: number;
    avisos: number;
  };
  operativos: OperativoJornada[];
  conductores: ConductorJornada[];
  vehiculos: {
    flota: number;
    confirmada: boolean;
    confirmadaEn: string | null;
    lista: VehiculoDelDia[];
  };
  finDelDia: SugerenciaGuarda[];
  /** Opciones de «Se guarda en» (2026-10-08): SOLO garajes autorizados y activos, por nombre. */
  garajes: GarajeAutorizado[];
}

export interface GarajeAutorizado {
  id: number;
  nombre: string;
}

export type CategoriaCandidato = "DISPONIBLE" | "FUERA_TURNO" | "OCUPADO" | "LIBRE_INACTIVO";

export interface Candidato {
  conductorId: number;
  nombre: string;
  turno: TurnoConductor | null;
  vehiculoId: number | null;
  placa: string | null;
  categoria: CategoriaCandidato;
  motivo: string;
  avisos: string[];
  actual: boolean;
  asignable: boolean;
}

export interface RespuestaCandidatos {
  operativo: {
    id: number;
    identificador: string;
    formulario: string;
    horaInicio: string;
    horaFin: string;
    zonal: string | null;
    tipoTransporte: string;
    esMacrooperativo: boolean;
  };
  actual: { conductorId: number; nombre: string } | null;
  candidatos: Candidato[];
}

export interface Simulacion {
  simulacion: true;
  total: number;
  cubiertosSinLibres: number;
  cubiertosConLibres: number;
  sugerencia: {
    aplica: boolean;
    pendientesSinLibres: number;
    operativosExtra: number;
    libres: { conductorId: number; nombre: string }[];
  };
}

export interface VehiculosJornada {
  fecha: string;
  confirmada: boolean;
  vehiculos: VehiculoDelDia[];
}

export interface RespuestaEmision {
  emitidas: number;
  hojas: { conductorId: number; estado: "EMITIDA"; emitidaEn: string }[];
}
