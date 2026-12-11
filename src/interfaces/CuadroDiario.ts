/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cuadro diario
 * Archivo: CuadroDiario.ts
 * Responsabilidad: Declarar la jornada tal como la entrega el backend.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * ESTAS INTERFACES SON EL CONTRATO DE M-13, NO UN MODELO PROPIO. Se escriben con los
 * nombres y las formas que responde el servidor: cualquier traducción intermedia
 * obligaría a mantener dos vocabularios y a decidir cuál manda cuando difieran.
 */

/** Los cuatro estados de la jornada. INV-03 los recorre en este orden. */
export type EstadoCuadro =
  | "BORRADOR"
  | "EN_TRANSPORTE"
  | "APROBADO"
  | "CERRADO";

/** Respuesta de `GET /cuadros/:fecha`. */
export interface CuadroDiario {
  fecha: string;
  ordenTrabajo: string;
  nroSemana: number;
  anioSemana: number;
  estado: EstadoCuadro;
  /** RN-58. Lo consulta la cabecera de todas las pantallas antes de habilitar nada. */
  admiteEscritura: boolean;
  cerradoPor: number | null;
  cerradoEn: string | null;
  reaperturas: number;
}

/**
 * Cuerpo de `POST /cuadros`. **Una sola propiedad.**
 *
 * La semana se deriva en el servidor (RN-06) y **la orden de trabajo también**, con el
 * formato `AMC-AAAA-MM-DD`, desde que se resolvió PV-28 el 2026-08-07. Enviarla produce
 * `400 CAMPOS_NO_PERMITIDOS`: el servidor la genera, y dos códigos para el mismo día no
 * pueden convivir.
 */
export interface AbrirCuadro {
  fecha: string;
}

/**
 * Etiqueta legible del estado, para el distintivo de la cabecera.
 *
 * DOS «APROBADO» DISTINTOS (2026-11-14). El del DEPARTAMENTO lo da su Aprobador (franjas y barra de
 * la Jornada); el del CUADRO lo da la Dirección al firmarlo. Por eso el estado `APROBADO` del
 * cuadro —ventanas vencidas, todavía sin firmar— se lee «Listo para aprobar», y `CERRADO`, que
 * es el cuadro aprobado y firmado, «Aprobado y firmado».
 */
export const nombreEstadoCuadro: Record<EstadoCuadro, string> = {
  BORRADOR: "Borrador",
  EN_TRANSPORTE: "En transporte",
  APROBADO: "Listo para aprobar",
  CERRADO: "Aprobado y firmado",
};

/** La firma vigente del cuadro (2026-11-14). */
export interface FirmaDelCuadro {
  firmadoEn: string;
  titular: string;
  sha256: string;
}

/** El estado de un departamento en el resumen de «Aprobar cuadro». */
export type EstadoDepartamentoResumen =
  | "BORRADOR"
  | "EN_REVISION"
  | "DEVUELTO"
  | "APROBADO"
  | "SIN_INFORMACION"
  | "SIN_APROBADOR";

/** Respuesta de `GET /cuadros/:fecha/aprobacion`. */
export interface ResumenAprobacionCuadro {
  estadoCuadro: EstadoCuadro;
  /** Se puede aprobar ahora: las ventanas vencieron y no está firmado. */
  listo: boolean;
  departamentos: {
    departamento: string;
    nombre: string;
    estado: EstadoDepartamentoResumen;
    texto: string;
    operativos: number;
    /** Tiene Aprobador; sin él no cuenta ni bloquea (2026-11-23). */
    conAprobador: boolean;
    /** Sus Aprobadores: «Enviado a Salazar». */
    aprobadores: string[];
    aprobadoPor: string | null;
    aprobadoEn: string | null;
    devueltoPor: string | null;
    /** Impide firmar (la misma regla del 409 `CIERRE_CON_PENDIENTES`). */
    pendiente: boolean;
  }[];
  /** Departamentos que impiden firmar. */
  pendientes: number;
  /** M de «N de M aprobados»: con Aprobador y con operativos (2026-11-23). */
  requeridos: number;
  /** N de «N de M aprobados». */
  aprobados: number;
  /** Operativos del cuadro. */
  operativos: number;
  formulariosSinInformacion: number;
  operativosConAlerta: number;
  /**
   * Operativos que piden vehículo a la DAF sin conductor y placa (flujo secuencial, 2026-12-11): la
   * regla del 409 `TRANSPORTE_PENDIENTE`. Con alguno no se firma. Opcional: un servidor anterior no
   * lo manda.
   */
  transportePendiente?: string[];
  /** Los que la DAF marcó «Sin cubrir», con su motivo: informativo, no bloquea (2026-12-11). */
  sinCubrir?: { identificador: string; motivo: string }[];
  firma: FirmaDelCuadro | null;
  /**
   * Operativos compartidos con aprobación parcial (2026-11-19): la Dirección lo ve como advertencia.
   * Opcional: un servidor anterior no lo manda.
   */
  operativosParciales?: {
    identificador: string;
    aprobados: number;
    total: number;
    texto: string;
    /** Nombres de los departamentos que faltan. */
    faltan: string[];
  }[];
}

/** Respuesta de `POST /cuadros/:fecha/aprobar-firmar`. */
export interface CuadroAprobadoFirmado {
  cuadro: CuadroDiario;
  firma: FirmaDelCuadro;
}
