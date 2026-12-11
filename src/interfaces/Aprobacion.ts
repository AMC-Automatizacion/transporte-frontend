/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: Aprobacion.ts
 * Responsabilidad: Declarar el estado, las observaciones y el historial de la aprobación, y los
 *   avisos de la campana.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Espejo de `aprobacion-jornada.service.ts` del servidor. La pantalla no decide transiciones: las
 * pide, y el servidor responde con la vista ya actualizada o con el motivo (403/409).
 */

import type { RolDepartamental } from "../config/env.ts";

export type EstadoAprobacion = "BORRADOR" | "EN_REVISION" | "DEVUELTO" | "APROBADO";

/** Lo que se pide desde la barra. «Reenviar» es enviar desde DEVUELTO. */
/** «reabrir» (2026-11-18): el Aprobador reabre una jornada APROBADA y queda DEVUELTA. */
export type AccionAprobacion = "enviar" | "retirar" | "aprobar" | "devolver" | "reabrir";

/** Una observación del Aprobador: sobre un operativo, o general (la de «Devolver»). */
export interface ObservacionRevision {
  id: number;
  operativoId: number | null;
  texto: string;
  autor: string;
  creadaEn: string;
  resuelta: boolean;
  /** La persona observada (aprobación por persona, 2026-11-19); `null` o ausente: el operativo. */
  funcionarioId?: number | null;
  /** El envío en cuya revisión se escribió: 1, 2… (entrega unificada, 2026-11-19). */
  envio?: number;
}

/**
 * Una alerta del panel «Estado de la jornada» que el Aprobador incluyó al devolver (2026-12-09): su
 * tipo («sin-personal», «aporte-faltante»…) y los identificadores de los operativos que afecta.
 */
export interface AlertaDevolucion {
  tipo: string;
  operativos: string[];
}

/*
  ENTREGA UNIFICADA (2026-11-19, `CONTRATO-aprobacion-jornada-unificada.md`). Todo lo nuevo es
  opcional: un servidor anterior no lo manda y la pantalla cae al comportamiento de antes.
*/

/** El estado único de la aprobación de un operativo (columna «Aprobación»). */
export type EstadoOperativo =
  | "PENDIENTE"
  | "EN_REVISION"
  | "PARCIAL"
  | "TODOS"
  | "APROBADO"
  | "NO_REQUIERE";

/** Lo que hizo un departamento con su parte de un operativo compartido. */
export type EstadoDetalle = "APROBO" | "FALTA" | "EN_REVISION" | "NO_REQUIERE";

/** La situación que se lee: REABIERTA es un DEVUELTO cuyo último evento fue REABRIR. */
export type Situacion = "BORRADOR" | "EN_REVISION" | "DEVUELTA" | "REABIERTA" | "APROBADA";

/** El estado de aprobación de un operativo, calculado por el servidor para toda fila. */
export interface AprobacionOperativo {
  /** Personal de más de un departamento en el registro. */
  compartido: boolean;
  /** Departamentos CON Aprobador que aprobaron. */
  aprobados: number;
  /** Departamentos CON Aprobador. */
  total: number;
  estado: EstadoOperativo;
  /** «Aprobado», «Aprobación parcial · 1 de 2», «No requiere aprobación»… */
  texto: string;
  /** Solo en los compartidos; vacío en los demás. */
  detalle: {
    departamento: RolDepartamental;
    nombre: string;
    estado: EstadoDetalle;
    /** ISO, con APROBO. */
    aprobadoEn: string | null;
  }[];
  /** Los que tienen Aprobador y no aprobaron. */
  faltan: string[];
  /** Los departamentos sin Aprobador del registro. */
  noRequieren: string[];
}

/** Un operativo editado desde la última devolución o reapertura. */
export interface OperativoEditado {
  operativoId: number;
  identificador: string;
  identificadorCorto: string;
}

/** El motivo de la última devolución o reapertura, solo con DEVUELTO. */
export interface MotivoDevolucion {
  accion: "DEVOLVER" | "REABRIR";
  autor: string;
  texto: string;
  momento: string;
}

/** El estado de la jornada de un departamento: la barra sobre la tabla. */
export interface EstadoAprobacionVista {
  departamento: RolDepartamental;
  departamentoNombre: string;
  estado: EstadoAprobacion;
  estadoNombre: string;
  /** Los Aprobadores del departamento: el destinatario del envío. */
  aprobadores: string[];
  aprobadoPor: string | null;
  aprobadoEn: string | null;
  /** Cuándo se envió por última vez; solo en revisión (2026-11-18). */
  enviadoEn?: string | null;
  /** Quién la devolvió o la reabrió; solo devuelta (2026-11-18). */
  devueltoPor?: string | null;
  /** La observación general de la última devolución, mientras está DEVUELTO. */
  general: (ObservacionRevision & { alertas?: AlertaDevolucion[] }) | null;
  /** Las observaciones por operativo, abiertas y resueltas. */
  observaciones: ObservacionRevision[];
  abiertas: number;
  /** Por qué no se puede editar, o `null`. Es el texto del tooltip del ✎. */
  motivoBloqueo: string | null;
  /**
   * Aportes de formulario compartido que faltan en la jornada del departamento (2026-11-16). Con
   * él el servidor no deja aprobar (409): se devuelve con `texto` como observación.
   */
  aporteFaltante?: AporteFaltante | null;
  /**
   * PERSONAL MÍNIMO (2026-12-08): los operativos de los formularios del departamento sin ninguna
   * persona (hoy solo la Unidad de Operativos, formularios 1 a 4). Con él el servidor no deja aprobar
   * (409 `OPERATIVO_SIN_PERSONAL`). Un servidor anterior no lo manda.
   */
  sinPersonal?: SinPersonal | null;
  /**
   * La parte del departamento (aprobación por persona, 2026-11-19): su personal en la fecha y los
   * operativos que comparte con otros departamentos. Un servidor anterior no la manda.
   */
  parte?: ParteDelDepartamento;
  /** «Borrador», «En revisión», «Devuelta», «Reabierta», «Aprobada» (2026-11-19). */
  situacion?: Situacion | null;
  situacionNombre?: string | null;
  /** Solo en DEVUELTO: quién devolvió o reabrió, y por qué. */
  motivo?: MotivoDevolucion | null;
  /** Cuántas veces se envió o reenvió (0: nunca). */
  envios?: number;
  /** Operativos editados desde la última devolución o reapertura; solo en DEVUELTO. */
  editados?: OperativoEditado[];
}

/**
 * Estado de la aprobación de UNA persona (sin fila en el servidor = pendiente). `NO_REQUIERE`
 * (2026-11-19): su departamento no tiene Aprobador.
 */
export type EstadoAprobacionPersona = "PENDIENTE" | "APROBADA" | "DEVUELTA" | "NO_REQUIERE";

/** Estado de un operativo con personal de varios departamentos. */
export type EstadoOperativoCompartido = "PENDIENTE" | "PARCIAL" | "TODOS";

/** La aprobación de una persona, como viaja en la Jornada y la Matriz. */
export interface AprobacionPersona {
  estado: EstadoAprobacionPersona;
  /** ISO; solo con APROBADA o DEVUELTA. */
  en: string | null;
}

/** Un departamento del operativo compartido y si ya aprobó su parte. */
export interface DetalleDepartamentoCompartido {
  departamento: RolDepartamental;
  /** «DMIT · Instrucción». */
  nombre: string;
  /** ISO de la aprobación de su parte, o `null` si falta. */
  aprobadoEn: string | null;
}

/**
 * Un operativo (o registro, en la patrulla) con personal de más de un departamento. La fila trae
 * `null` si es de uno solo.
 */
export interface AprobacionCompartida {
  aprobados: number;
  total: number;
  estado: EstadoOperativoCompartido;
  /** «Pendiente» | «Aprobación parcial · 1 de 2» | «Aprobado por todos». */
  texto: string;
  detalle: DetalleDepartamentoCompartido[];
}

/** Lo que aprueba o devuelve el Aprobador: su personal y lo que comparte con otros. */
export interface ParteDelDepartamento {
  asignaciones: {
    asignacionId: number;
    operativoId: number;
    identificador: string;
    funcionarioId: number;
    nombre: string;
    estado: EstadoAprobacionPersona;
    /** Entrega unificada (2026-11-19): el formulario y el Id corto («INECU-001 +2»). */
    formularioNumero?: number;
    formularioNombre?: string;
    identificadorCorto?: string;
  }[];
  compartidos: {
    operativoId: number;
    identificador: string;
    otros: { departamento: string; nombre: string }[];
    /** Entrega unificada (2026-11-19): el Id corto y los estados actual y simulados. */
    identificadorCorto?: string;
    actual?: AprobacionOperativo;
    /** Si este departamento aprueba. */
    alAprobar?: AprobacionOperativo;
    /** Si este departamento devuelve o reabre. */
    alDevolver?: AprobacionOperativo;
  }[];
  /** Cuántos registros tienen personal del departamento: la M de «N personas en M operativos». */
  operativos?: number;
}

/** Lo que falta aportar en los formularios compartidos, para la barra y el modal de Devolver. */
/** Los operativos sin ninguna persona asignada (2026-12-08). */
export interface SinPersonal {
  /** La observación, lista para devolver la jornada con ella. */
  texto: string;
  /** Sus identificadores. */
  operativos: string[];
}

export interface AporteFaltante {
  /** La observación, lista para devolver la jornada con ella. */
  texto: string;
  /** Cuántos operativos (registros) esperan el aporte. */
  operativos: number;
  /**
   * Lo mismo por departamento y formulario (2026-12-09), para el subtítulo corto del modal de
   * «Devolver». Al que aporta, sin códigos ajenos (RN-48). Un servidor anterior no lo manda.
   */
  detalle?: AporteFaltanteDetalle[];
}

/** Un departamento que debe aportar en un formulario compartido. */
export interface AporteFaltanteDetalle {
  departamento: string;
  formulario: string;
  identificadores: string[];
  operativos: number;
}

/** Un evento del historial. */
export interface EventoHistorial {
  accion: string;
  titulo: string;
  autor: string;
  rol: string;
  momento: string;
  comentario: string | null;
  /** Entrega unificada (2026-11-19): el icono del evento. Sin él, sale de `accion`. */
  tipo?: TipoEvento;
  departamentoNombre?: string;
  envio?: number | null;
}

/** La familia de un evento del historial: su icono y su color. */
export type TipoEvento =
  | "envio"
  | "aprobado"
  | "devuelto"
  | "reabierto"
  | "parcial"
  | "retiro"
  | "cambio";

/** El tipo de un aviso de la campana (`null` en los antiguos). */
export type TipoAviso =
  | "ENVIO"
  | "APROBADO"
  | "DEVUELTO"
  | "REABIERTO"
  | "PARCIAL"
  | "CAMBIO"
  | "RETIRO"
  /** La DAF no pudo cubrir el transporte de un operativo (2026-12-11): a quien lo registró. */
  | "SIN_TRANSPORTE";

/** El estado de un departamento en el cuadro: la franja de la Matriz y el cierre. */
export interface EstadoDepartamento {
  departamento: RolDepartamental;
  departamentoNombre: string;
  estado: EstadoAprobacion;
  aprobadoPor: string | null;
  aprobadoEn: string | null;
  /** «Aprobado por Pablo Osorio · 09:40», «En revisión», «Devuelto», «Borrador». */
  texto: string;
}

/**
 * Por qué un aviso dejó de estar sin leer (ciclo de vida, 2026-11-19): `LEIDA` por el clic o
 * «Marcar todas»; `RESUELTA` porque ya no pide acción; `OBSOLETA` porque llegó uno más nuevo de la
 * misma jornada.
 */
export type MotivoCierreAviso = "LEIDA" | "RESUELTA" | "OBSOLETA";

/** Un aviso obsoleto de la misma jornada, que el panel pliega bajo el más reciente. */
export interface AvisoAnterior {
  id: number;
  texto: string;
  tipo: TipoAviso | null;
  creadaEn: string;
}

/**
 * Un aviso de la campana: el último de una jornada + departamento, con sus eventos (×N).
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`):
 * suma `requiereAccion`, la jornada, el departamento y `eventos`.
 */
export interface AvisoCampana {
  id: number;
  texto: string;
  enlace: string | null;
  /** Calculado por el servidor: `leidaEn !== null`. */
  leida: boolean;
  /** Ciclo de vida (2026-11-19): cuándo se cerró; `null` mientras está sin leer. */
  leidaEn: string | null;
  motivoCierre: MotivoCierreAviso | null;
  creadaEn: string;
  /** El icono del aviso; `null` en los antiguos. */
  tipo: TipoAviso | null;
  /** «DMIP · Unidad de Operativos · jornada 20/11 · «motivo»». `texto` es el título. */
  detalle: string | null;
  /** Pide algo a quien lo recibe: va en «Requiere su atención» mientras siga sin leer. */
  requiereAccion: boolean;
  /** «2026-11-20». */
  fechaJornada: string | null;
  departamento: RolDepartamental | null;
  /** «Operativos», «Instrucción». */
  departamentoCorto: string | null;
  /** El aviso y sus anteriores de la misma jornada: el chip «×N». */
  eventos: number;
  /** Los anteriores de su misma jornada, del más reciente al más antiguo. */
  anteriores: AvisoAnterior[];
}

/** `GET /campana`: el panel en tres secciones, como mucho 15 filas (2026-11-23). */
export interface PanelCampana {
  /** Sin leer y que piden acción, de cualquier antigüedad: nunca se cortan. */
  atencion: AvisoCampana[];
  /** Lo demás de hoy. */
  hoy: AvisoCampana[];
  /** De ayer a 7 días: `total` y `sinLeer` cuentan toda la sección; `items`, lo que entra. */
  anteriores: { total: number; sinLeer: number; items: AvisoCampana[] };
  /** Lo que no entró por el límite: «+N más en «Ver todas»». */
  masEnVerTodas: number;
  /** El número de la campana. */
  sinLeer: number;
}

/** El estado por el que filtra «Ver todas». */
export type EstadoCampana = "SIN_LEER" | "LEIDA" | "RESUELTA" | "OBSOLETA";

/** Los filtros de «Ver todas». */
export interface FiltrosCampana {
  tipo?: TipoAviso;
  departamento?: RolDepartamental;
  estado?: EstadoCampana;
  /** «2026-11-20». */
  fechaJornada?: string;
}

/** Una semana de «Ver todas»: «Semana 47 · 16–22 nov». */
export interface SemanaCampana {
  numero: number;
  /** Lunes, «2026-11-16». */
  desde: string;
  /** Domingo, «2026-11-22». */
  hasta: string;
  items: AvisoCampana[];
}

/** `GET /campana/todas`: una página repartida en semanas (2026-11-23). */
export interface PaginaCampana {
  semanas: SemanaCampana[];
  total: number;
  pagina: number;
  paginas: number;
  /** Los días que se conserva un aviso cerrado. */
  retencionDias: number;
}
