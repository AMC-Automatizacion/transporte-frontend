/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: Jornada.ts
 * Responsabilidad: Declarar la jornada que consulta un rol departamental.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NO ES `Matriz`, AUNQUE SE LE PAREZCA. Y NO SE UNIFICAN.
 *
 * `Matriz` es lo que P-04 le sirve a la Dirección: los nueve formularios, con el
 * indicador de flota y con `admiteAdicionales` para que P-05 ofrezca «Adicional». Esto es
 * lo que P-13 le sirve a **DMIT Instrucción**: los mismos nueve en pantalla, sin ninguna
 * de esas dos cosas, y con un campo que la matriz no necesita —`acceso`— que dice en qué
 * secciones se puede tocar el personal.
 *
 * Compartir el tipo obligaría a que los campos fueran opcionales en los dos sitios, y un
 * campo opcional es una invitación a no comprobarlo. Son dos contratos porque son dos
 * pantallas con dos permisos.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { RolDepartamental } from "../config/env.ts";
import type { Alerta } from "./Alerta";
import type { AreaPersonal } from "./Formulario";
import type { EstadoCuadro } from "./CuadroDiario";
import type {
  AprobacionCompartida,
  AprobacionOperativo,
  AprobacionPersona,
  Situacion,
  EstadoAprobacion,
  EstadoAprobacionVista,
  ObservacionRevision,
} from "./Aprobacion";
import type {
  EstadoTransporte,
  EstadoTransporteVisible,
  NotaOperativo,
  TipoTransporte,
} from "./Operativo";

/**
 * Qué puede hacer en esta sección quien la consulta.
 *
 * `ESCRITURA` y `APORTA` se pintan igual —las dos ofrecen el personal— pero se conservan
 * distintas porque **el cupo solo existe en `APORTA`**, y cuando el servidor rechaza una
 * asignación por cupo, el motivo se lee mejor sabiendo cuál de las dos era.
 */
export type AccesoSeccion = "ESCRITURA" | "APORTA" | "LECTURA";

/** Fila de la jornada: un operativo con sus columnas. */
export interface FilaJornada {
  id: number;
  identificador: string;
  /** Id único del registro (2026-10-27): siempre presente; lo comparten los operativos que nacen de él. */
  grupoRegistro: string;
  /**
   * ¿Se agrupa con su registro (patrulla 5/6 u 8)? Lo decide el servidor (`esLoteDeRegistro`).
   * Que tenga id NO lo dice: desde el 2026-10-27 todos lo tienen.
   */
  esLote: boolean;
  /** Registro por zonas del 8 (2026-10-28): de la zona principal. `null` en los demás. */
  esZonaPrincipal?: boolean | null;
  esAdicional: boolean;
  /** Identificador del operativo del que nace. Nulo en uno ordinario. */
  origen: string | null;
  horario: string;
  /**
   * Nombre y teléfono, que son las dos columnas que el cuadro pinta por persona.
   *
   * **CON TELÉFONO DESDE EL 2026-08-27**: la fila se agrupa por persona y el teléfono es
   * columna del cuadro (`FASE2 §16.1`, RF-015, RN-34). `null` es un caso real del maestro
   * y se dice con palabras, no se deja el hueco.
   *
   * **Sin `area`**, que sí trae `PersonaAsignada`: para editar el personal se pide
   * `GET /operativos/:id`, igual que hace P-05 al abrir una fila.
   */
  personal: {
    funcionarioId: number;
    nombre: string;
    telefono: string | null;
    /** El cargo ACTUAL del Maestro (2026-10-27), leído en vivo. Sin cargo, `null`. */
    cargo: string | null;
    esResponsable: boolean;
    /** Ventana efectiva de la persona (su turno propio o el del operativo). 2026-09-08. */
    horaInicio: string;
    horaFin: string;
    /** Aprobación por persona (2026-11-19). Opcionales: un servidor anterior no los manda. */
    asignacionId?: number;
    /** El departamento que aprueba a esta persona. */
    departamento?: RolDepartamental;
    /** «DMIT · Instrucción», «DMIP · Unidad de Operativos». */
    departamentoNombre?: string;
    aprobacion?: AprobacionPersona;
  }[];
  /**
   * El estado del operativo con personal de varios departamentos (2026-11-19). `null` (o ausente)
   * si es de un solo departamento. En la patrulla se calcula por registro.
   */
  aprobacionCompartida?: AprobacionCompartida | null;
  /**
   * El estado único de la aprobación del operativo (entrega unificada, 2026-11-19): la columna
   * «Aprobación». Un servidor anterior no lo manda y la columna cae al estado de antes.
   */
  aprobacionOperativo?: AprobacionOperativo;
  zonales: string[];
  puntoEncuentro: string;
  tipoControl: string;
  instituciones: string[];
  conductor: string | null;
  placa: string | null;
  /** Notas del operativo (bitácora, 2026-09-09): los textos, EN ORDEN. Cada una es una nota
   * independiente y se pinta por separado; vacío si no hay ninguna. */
  observaciones: string[];
  /**
   * Las notas como tarjetas (2026-10-19, plan «notas-jornada-matriz»): las escritas (`NOTA`) y la
   * de compartir unidad (`COMPARTIDA`), de la más reciente a la más antigua. En la Jornada, una
   * COMPARTIDA hacia un formulario que el rol no ve llega sin identificador ni
   * `operativoRelacionadoId` (RN-48). Un servidor anterior no la manda.
   */
  notas?: NotaOperativo[];
  estadoTransporte: EstadoTransporte;
  /**
   * Lo que se lee en la columna Estado (2026-11-18): «Propios medios» u «Otra institución» cuando la
   * DAF no tiene nada que asignar. Opcional: un servidor anterior no lo manda.
   */
  estadoVisible?: EstadoTransporteVisible;
  /**
   * Transporte pedido (2026-10-23). Con OTRA_INSTITUCION el distintivo no dice «Pendiente». Opcional:
   * un servidor anterior no lo manda.
   */
  tipoTransporte?: TipoTransporte;
  esNocturno: boolean;
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * DE QUÉ ÁREAS ESPERA ESTE OPERATIVO PERSONAL **DE QUIEN CONSULTA**.
   *
   * Es el aviso de P-13, y ocupa el sitio de una notificación que no existe: cuando DMIP
   * Operativos registra un operativo de la 4 · Patrulla ECU Diurna, el DMIT lo ve aquí
   * con `["INSTRUCCION"]` y sabe que le toca poner a su gente. Vacío si no espera nada,
   * y vacío siempre en una sección de solo lectura.
   *
   * **NO ES `composicion.areasPendientes` de `Operativo`.** Aquella son las áreas que le
   * faltan al operativo mire quien mire; esta es la parte que le toca a quien mira. En la
   * 6 · Patrulla Reacción Nocturna un operativo vacío tiene tres pendientes y solo una es
   * del DMIT.
   *
   * **Llega calculada y no se recalcula aquí**, por el mismo motivo que las alertas: el
   * navegador no sabe de `farea_es_compartida`, y un segundo cálculo podría reclamar
   * gente que el servidor rechazaría al asignarla.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  areasPendientesDelRol: AreaPersonal[];
  /**
   * LO QUE SE INFORMA A QUIEN REGISTRA (2026-10-22): las áreas del formulario que ningún
   * operativo del REGISTRO (`grupoRegistro`) tiene. Se pinta como nota informativa en
   * Observaciones y quien registra decide si agrega a esa persona; no entra en el aviso de
   * arriba. Llega calculada; vacía en las secciones donde el rol solo aporta.
   */
  composicionPorInformar: AreaPersonal[];
  /** POL-06. Por celda: la pantalla sabe cuál marcar en Amarillo de Alerta. */
  alertas: Alerta[];
  /**
   * Pide vehículo DAF y la jornada aún no está aprobada por todas las áreas (2026-12-09): el servidor
   * ya ocultó sus alertas de la DAF. Un servidor anterior no la manda.
   */
  esperaDaf?: boolean;
  /**
   * TRÁMITE POR IDENTIFICADOR (2026-12-10): memorando y motivo del id sin trámite, que se escriben
   * bajo el identificador. Un servidor anterior no lo manda.
   */
  sinTramite?: { memorando: string; motivo: string } | null;
  /**
   * Las observaciones del Aprobador sobre este operativo (2026-11-12), abiertas y resueltas. Un
   * servidor anterior no las trae.
   */
  observacionesRevision?: ObservacionRevision[];
}

export interface SeccionJornada {
  numero: number;
  codigo: string;
  nombre: string;
  /** Los colores los entrega el servidor. El frontend no los define ni los interpreta. */
  colorFondo: string;
  colorAcento: string;
  colorNombre: string;
  responsable: string;
  /**
   * VA POR SECCIÓN, NO POR FILA. Todas las filas de una sección son del mismo
   * formulario, y el permiso de personal es del formulario. Repetirlo en cada fila daría
   * dos sitios donde consultarlo y dos que podrían discrepar.
   */
  acceso: AccesoSeccion;
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * SI ESTA PANTALLA OFRECE LA ACCIÓN DE PERSONAL. 2026-09-01.
   *
   * NO SE DEDUCE DE `acceso`, Y DEDUCIRLO ERA EL DEFECTO. La tabla ofrecía la acción
   * donde `acceso !== "LECTURA"`, así que los dos departamentos a los que se abrió esta
   * rejilla ese mismo día podían asignar personal desde aquí sobre sus propios
   * formularios, cuando la decisión del negocio decía «solo en lectura».
   *
   * Son dos preguntas distintas: `acceso` es qué autoridad tiene el rol sobre el
   * formulario, y esto es si **P-13** es el sitio donde la ejerce. Un departamento con
   * ESCRITURA la ejerce en P-01 y P-02, que son sus pantallas.
   *
   * LO DECIDE EL SERVIDOR, contra `t_formulario_rol`. Aquí no se comprueba ningún rol.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  puedeEditarPersonal: boolean;
  /** El formulario lo llenan varios departamentos (4 y 6). 2026-11-19; opcional. */
  compartido?: boolean;
  /** Personas del departamento activo en la sección; `null` sin departamento. 2026-11-19. */
  personasDelDepartamento?: number | null;
  totalOperativos: number;
  filas: FilaJornada[];
  /** RN-53. Presente solo si el formulario quedó vacío y su ventana venció. */
  evidencia: {
    leyenda: string;
    responsable: string;
    horaCierre: string | null;
  } | null;
}

export interface Jornada {
  cabecera: {
    ordenTrabajo: string;
    fecha: string;
    fechaNatural: string;
    nroSemana: number;
    anioSemana: number;
    estado: EstadoCuadro;
    totalOperativos: number;
    totalAlertas: number;
    formulariosSinCarga: number;
    /** Personas del departamento activo en la jornada (2026-11-19); `null` sin departamento. */
    personasDelDepartamento?: number | null;
    /**
     * Todas las áreas aprobaron su parte (2026-12-09): recién entonces la DAF asigna. Se lee con
     * `isJornadaAprobada`; un servidor anterior no la manda.
     */
    jornadaAprobada?: boolean;
  };
  secciones: SeccionJornada[];
  /**
   * La aprobación de la jornada del departamento de quien consulta (2026-11-12). `null` (o ausente)
   * si su departamento no tiene Aprobador: entonces no hay barra de estado.
   */
  aprobacion?: EstadoAprobacionVista | null;
  /**
   * Los departamentos entre los que elige quien aprueba o llena más de uno (2026-11-13). Con dos o
   * más, la pantalla ofrece «Jornada de»: cada departamento es una aprobación independiente.
   */
  departamentos?: DepartamentoElegible[];
  /**
   * El departamento con que el servidor compuso la jornada (2026-11-18): la pestaña activa, el
   * perfil y los conteos lo siguen. `null` para la Dirección pura.
   */
  departamento?: RolDepartamental | null;
  /**
   * Los tres departamentos que llenan, en orden (entrega unificada, 2026-11-19): las tarjetas de
   * quien llena y de la Dirección, y «NO SE ENVÍA» del modal de envío.
   */
  jornadasDelDia?: ResumenDepartamento[];
}

/** El estado de la jornada de un departamento que llena, para sus tarjetas (2026-11-19). */
export interface ResumenDepartamento {
  departamento: RolDepartamental;
  departamentoNombre: string;
  conAprobador: boolean;
  estado: EstadoAprobacion | null;
  estadoNombre: string | null;
  /** `null` sin Aprobador. */
  situacion: Situacion | null;
  aprobadores: string[];
  enviadoEn: string | null;
  aprobadoPor: string | null;
  aprobadoEn: string | null;
  /** Quién devolvió o reabrió. */
  devueltoPor: string | null;
}

/**
 * Un departamento que se puede elegir en la Jornada, con el papel que tiene en él y, desde el
 * 2026-11-18, el estado de su jornada en esa fecha (las pestañas lo dicen).
 */
export interface DepartamentoElegible {
  departamento: RolDepartamental;
  nombre: string;
  papel: "APRUEBA" | "LLENA";
  /** Sin Aprobador no hay flujo: `estado` llega `null`. */
  conAprobador?: boolean;
  estado?: EstadoAprobacion | null;
  estadoNombre?: string | null;
  aprobadores?: string[];
  enviadoEn?: string | null;
  aprobadoPor?: string | null;
  aprobadoEn?: string | null;
  devueltoPor?: string | null;
  /** Entrega unificada (2026-11-19); `null` sin Aprobador. */
  situacion?: Situacion | null;
}
