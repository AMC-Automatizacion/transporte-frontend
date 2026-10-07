/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Asignación de transporte
 * Archivo: Transporte.ts
 * Responsabilidad: Declarar la asignación logística de la DAF.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * `ActualizarTransporte` TIENE EXACTAMENTE DOS PROPIEDADES.
 *
 * Es el reflejo del DTO más sensible del backend, y la regla 3 de su CLAUDE.md: la DAF
 * escribe **dos campos** de los nueve formularios. El servidor rechaza cualquier otro con
 * `400 CAMPOS_NO_PERMITIDOS`, así que ampliarlo aquí solo produciría errores.
 *
 * **No se le agrega ninguna propiedad bajo ninguna circunstancia.**
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { EstadoTransporte } from "./Operativo";
import type { NivelFatiga } from "./Personal";

/** Cuerpo de `PATCH /transporte/operativos/:id`. Dos propiedades. */
export interface ActualizarTransporte {
  conductorId: number;
  vehiculoId: number;
}

/** Fila de `GET /transporte/pendientes/:fecha`. */
export interface OperativoPendiente {
  id: number;
  identificador: string;
  formularioNombre: string;
  formularioCodigo: string;
  colorFondo: string;
  horario: string;
  esNocturno: boolean;
  /** RN-43. Si es nocturno y lleva condicionante, el conductor es obligatorio. */
  requiereConductor: boolean;
  personasAsignadas: number;
  puntoEncuentro: string;
  zonales: string[];
  estadoTransporte: EstadoTransporte;
}

/** Respuesta de la asignación. */
export interface ResultadoTransporte {
  id: number;
  identificador: string;
  estadoTransporte: EstadoTransporte;
  conductor: { id: number; nombreCompleto: string } | null;
  vehiculo: { id: number; placa: string } | null;
  asignadoEn: string | null;
  alertaActiva: boolean;
}

/**
 * Conductor ofrecido a la DAF. RN-45: la lista llega **ya filtrada** de ausencias.
 *
 * `vehiculoHabitual` es de donde la pantalla propone la placa al elegir conductor.
 */
export interface ConductorDisponible {
  id: number;
  nombreCompleto: string;
  licenciaTipo: string | null;
  vehiculoHabitual: { id: number; placa: string } | null;
  /**
   * Semáforo de carga del conductor (FRMS / ISO 39001+45001, 2026-09-24). **Advisory**: da
   * visibilidad de cuánto lleva ese día/período para repartir de forma pareja; NO lo saca del
   * desplegable ni bloquea (la fatiga que impide conducir la comprueba el servidor al asignar).
   * Opcional: solo llega si el servidor lo calculó.
   */
  nivelCarga?: NivelFatiga;
}

/**
 * Fila de `GET /transporte/vehiculos?fecha=`. PV-33, cerrado el 2026-08-31.
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO LLEGA FILTRADA, Y ES LO CONTRARIO DE `ConductorDisponible`.
 *
 * Los conductores ausentes se excluyen en el servidor (RN-45). Las placas no utilizables
 * **sí vienen**, con `utilizable` en falso y `motivo` escrito para la DAF: una placa en el
 * taller es justo la que ella esperaba usar, y saber hasta cuándo lo está es lo que le
 * permite replanificar. Es el criterio de la regla 14: quien no puede ser convocado se
 * muestra, no se oculta.
 *
 * **No las filtre aquí.** Se pintan deshabilitadas y con su motivo al lado.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
export interface VehiculoDeLaFlota {
  id: number;
  placa: string;
  descripcion: string | null;
  utilizable: boolean;
  /** Por qué no se puede usar hoy. `null` cuando sí se puede. */
  motivo: string | null;
}

/**
 * Una parada de taller. RN-DAF-05.
 *
 * **El motivo sí se muestra**, al contrario que en las ausencias del personal: allí puede
 * decir «cirugía programada» y es un dato de salud; aquí dice «cambio de frenos» y es lo
 * que permite estimar cuándo vuelve el vehículo.
 */
export interface MantenimientoVehiculo {
  id: number;
  vehiculoId: number;
  /** `AAAA-MM-DD`. Se compara como cadena, nunca se convierte a `Date` (regla 12). */
  desde: string;
  hasta: string;
  taller: string | null;
  /** `HH:MM`. Es el `08H00` de «CITA AMBACAR 08H00». */
  hora: string | null;
  motivo: string | null;
  /** Estado de la cita de taller (Fase 5, 2026-10-06). Las paradas antiguas llegan PROGRAMADO. */
  estado?: EstadoMantenimiento;
  /** Zonal del taller: destino de la TAREA «Llevar a taller». */
  zonalTallerId?: number | null;
}

/** PROGRAMADO → EN_TALLER → LISTO (LISTO es final; EN_TALLER puede volver a PROGRAMADO). */
export type EstadoMantenimiento = "PROGRAMADO" | "EN_TALLER" | "LISTO";

/** Cuerpo de `POST /transporte/vehiculos/:id/mantenimiento`. */
export interface CrearMantenimiento {
  desde: string;
  hasta: string;
  taller?: string;
  hora?: string;
  motivo?: string;
  /** Con `hora`, la cita genera la TAREA «Llevar a taller» hacia esta zonal (Fase 5). */
  zonalTallerId?: number | null;
}

export interface Conductor {
  id: number;
  cedula: string;
  nombreCompleto: string;
  telefono: string | null;
  licenciaTipo: string | null;
  vehiculoHabitual: { id: number; placa: string } | null;
  activo: boolean;
  /**
   * Los tres del 2026-08-31. `null` significa **no consta**, y cada regla lo respeta: sin
   * contrato registrado, la que impide conducir de noche NO se aplica a ese conductor.
   */
  sector: "NORTE" | "SUR" | "CENTRO" | "VALLE" | null;
  parqueaderoAutorizado: boolean;
  /**
   * El enumerado del servidor es NOMBRAMIENTO | OCASIONAL («contrato» en el habla de la DAF).
   * Hasta el 2026-10-06 la pantalla enviaba «CONTRATO», que el servidor rechazaba.
   */
  tipoContrato: "NOMBRAMIENTO" | "OCASIONAL" | null;
  /**
   * Acta de parqueadero (Art. 8, 2026-10-06). Sin acta VIGENTE no se declara DOMICILIO como
   * guarda del vehículo. Fechas AAAA-MM-DD (regla 12). Opcionales en la respuesta (contratos viejos).
   */
  actaParqueaderoNumero?: string | null;
  actaParqueaderoDesde?: string | null;
  actaParqueaderoHasta?: string | null;
  /**
   * Patrón de rotación (2026-10-06), p. ej. «DDDDDLL». Lo sigue la propuesta del mes. NO cuenta
   * para «Incompleto»: sin él, el conductor se planifica igual.
   */
  patronRotacion?: string | null;
}

/** Zonal donde puede quedar un vehiculo. Catalogo del administrador. RN-DAF-03. */
export interface UbicacionFlota {
  id: number;
  nombre: string;
  activo: boolean;
  /** Garaje autorizado (Art. 8, 2026-10-06): Matriz, Eloy Alfaro, Calderón, Quitumbe, Los Chillos. */
  garajeAutorizado?: boolean;
  /** Zonal donde queda el garaje (para calcular el traslado al primer punto). */
  zonalId?: number | null;
  /**
   * El zonal asociado, con su nombre (2026-10-06). `null` = sin zonal: el garaje «Matriz» no
   * se asocia a ninguno por decisión del negocio, y sus traslados usan la regla «otro sector».
   */
  zonal?: { id: number; nombre: string } | null;
}

/**
 * Donde queda un vehiculo al terminar la jornada. RN-DAF-03.
 *
 * ES DEL VEHICULO Y DEL DIA, no del operativo: en la hoja de la DAF la coordinacion se
 * escribe una vez por turno, y un conductor encadena varios operativos dentro de el.
 */
export interface DestinoVehiculo {
  vehiculoId: number;
  placa: string;
  fecha: string;
  ubicacion: { id: number; nombre: string } | null;
  /** Se lo lleva el conductor a casa. Excluyente con `ubicacion`. */
  domicilio: boolean;
  observacion: string | null;
  /**
   * Tipo de destino (2026-10-06, Art. 8). Opcional: los contratos anteriores no lo traen. DOMICILIO
   * exige acta de parqueadero del conductor; si falta, el servidor lo rechaza y se muestra tal cual.
   */
  tipo?: TipoDestino;
  conductorId?: number | null;
}

/** Dónde pernocta el vehículo: garaje autorizado, domicilio del conductor (con acta) o taller. */
export type TipoDestino = "GARAJE" | "DOMICILIO" | "TALLER";

/** Cuerpo de `PUT /transporte/vehiculos/:id/destino/:fecha`. */
export interface DeclararDestino {
  ubicacionId?: number | null;
  domicilio?: boolean;
  observacion?: string;
  /** Opcionales (2026-10-06): el servidor deduce el tipo de los campos anteriores si no llega. */
  tipo?: TipoDestino;
  conductorId?: number | null;
}

/** Un operativo dentro de la jornada de un conductor. P-14. */
export interface TramoDeJornada {
  identificador: string;
  horario: string;
  horaInicio: string;
  horaFin: string;
  esNocturno: boolean;
  placa: string | null;
  punto: string;
}

/**
 * La jornada de un conductor ese dia. P-14.
 *
 * ES EL HALLAZGO CENTRAL DEL LEVANTAMIENTO: el sistema modelaba un operativo con un
 * conductor, y el 38 por ciento de las asignaciones reales encadenan mas de uno.
 *
 * `disponible` en falso NO significa ocultar: el tablero muestra a los ausentes marcados,
 * porque saber que cinco conductores estan de vacaciones es lo que explica por que no
 * alcanza la flota.
 */
export interface JornadaDeConductor {
  conductorId: number;
  nombreCompleto: string;
  sector: "NORTE" | "SUR" | "CENTRO" | "VALLE" | null;
  parqueaderoAutorizado: boolean;
  tipoContrato: "NOMBRAMIENTO" | "CONTRATO" | null;
  tramos: TramoDeJornada[];
  horasAcumuladas: number;
  disponible: boolean;
}

export interface Vehiculo {
  id: number;
  placa: string;
  descripcion: string | null;
  activo: boolean;
  /** Ficha del vehículo (2026-10-06). Opcionales: contratos viejos no los traen. */
  tipo?: string | null;
  /** Plazas de pasajeros: decide si cabe el personal de un operativo. */
  asientos?: number | null;
  kilometraje?: number | null;
  /** AAAA-MM-DD (regla 12). */
  matriculaVencimiento?: string | null;
  soatVencimiento?: string | null;
  /**
   * Avisos de vencimiento que CALCULA EL SERVIDOR (versión consolidada, 2026-10-06), con el umbral
   * `DAF_DIAS_AVISO_VENCIMIENTO`. El navegador ya no cuenta días contra un 30 fijo (regla 2).
   */
  alertasVencimiento?: AlertaVencimiento[];
}

/** Un documento del vehículo vencido o por vencer. `vence` es AAAA-MM-DD (regla 12). */
export interface AlertaVencimiento {
  documento: "SOAT" | "MATRICULA";
  vence: string;
  dias: number;
  estado: "VENCIDO" | "POR_VENCER";
}

/** Comparación de un recurso contra lo declarado. RN-46. */
export interface HolguraFlota {
  declarados: number;
  requeridos: number;
  excedente: number;
  suficiente: boolean;
}

/** Respuesta de `GET /transporte/capacidad/:fecha`. */
export interface CapacidadFlota {
  fecha: string;
  /** `null` mientras la DAF no declare: no es lo mismo que declarar cero hábiles. */
  declarada: {
    vehiculosHabiles: number;
    conductoresHabiles: number;
    observacion: string | null;
    declaradoPor: number;
    declaradoEn: string;
  } | null;
  demanda: { vehiculos: number; conductores: number };
  vehiculos: HolguraFlota | null;
  conductores: HolguraFlota | null;
  hayAdvertencia: boolean;
  /** VAL-24. Se muestra tal cual y **no impide nada**. */
  advertencia: string | null;
}

/**
 * Capacidad CALCULADA de la jornada (2026-10-06): sustituye al formulario manual. La DAF la
 * confirma tal cual o la corrige con observación obligatoria; el `PUT` de capacidad la guarda.
 */
export interface CapacidadCalculada {
  fecha: string;
  calculada: { conductoresHabiles: number; vehiculosHabiles: number };
  detalle: {
    conductoresConTurno: number;
    conductoresAusentes: number;
    libresActivados: number;
    flota: number;
    enTaller: number;
  };
  declarada: {
    conductoresHabiles: number;
    vehiculosHabiles: number;
    observacion: string | null;
    declaradoEn: string;
  } | null;
}

/** Lo que falta resolver antes de asignar transporte en una jornada (2026-10-06). */
export interface PreparacionTransporte {
  fecha: string;
  cuadro: {
    existe: boolean;
    estado: string | null;
    operativos: number;
    listo: boolean;
  };
  turnos: {
    cargados: boolean;
    conductoresActivos: number;
    conductoresConTurno: number;
    /** Estado del mes de turnos (2026-10-06): cargados en BORRADOR aún no valen como plan. */
    estadoMes?: "BORRADOR" | "PUBLICADO" | "PUBLICADO_CON_CAMBIOS" | null;
    publicados?: boolean;
  };
  conductoresIncompletos: {
    id: number;
    nombre: string;
    faltan: ("sector" | "contrato" | "parqueadero")[];
  }[];
}

/** Un vehículo en la vista semanal de mantenimiento (2026-10-06). */
export interface SemanaMantenimiento {
  vehiculoId: number;
  placa: string;
  dias: {
    fecha: string;
    estado: "PROGRAMADO" | "EN_TALLER" | "LISTO" | null;
    motivo?: string;
  }[];
}

export interface DeclararCapacidad {
  vehiculosHabiles: number;
  conductoresHabiles: number;
  observacion?: string;
}
