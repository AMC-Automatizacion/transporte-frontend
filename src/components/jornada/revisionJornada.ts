/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: revisionJornada.ts
 * Responsabilidad: El contexto de la aprobación que la página de la Jornada provee a cada fila.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Aparte de los componentes (`RevisionJornada.tsx`) para que el refresco rápido de Vite funcione:
 * un archivo de componentes solo exporta componentes.
 */

import { createContext, useContext } from "react";

import type { RolDepartamental } from "../../config/env.ts";
import type { EstadoAprobacion, ObservacionRevision } from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";

/** Lo que se necesita de una fila para hallar sus observaciones (también la de `GrupoPorZonas`). */
export type FilaObservable = Pick<FilaJornada, "id" | "identificador" | "esLote"> & {
  grupoRegistro?: string;
};

/** Lo que la página sabe de la aprobación y lo que cada fila necesita. */
export interface Revision {
  estado: EstadoAprobacion;
  esAprobador: boolean;
  /** Las observaciones del bloque de la fila (la patrulla junta las de sus códigos). */
  observacionesDe: (fila: FilaObservable) => ObservacionRevision[];
  onObservar: (fila: FilaJornada) => void;
  onResolver: (observacion: ObservacionRevision) => void;
  /**
   * Entrega unificada (2026-11-19): los operativos editados desde la reapertura o la devolución
   * (chip «editado»). Opcional: un servidor anterior no lo manda. Las resueltas ya no se pliegan
   * por envío sino todas en «✓ N revisiones resueltas», así que `envios` salió de aquí.
   */
  editados?: ReadonlySet<number>;
}

export const RevisionJornada = createContext<Revision | null>(null);

/**
 * «EDITAR OPERATIVO» SIN SALIR DE LA JORNADA (2026-11-16). Va aparte de la aprobación porque el ✎
 * existe con o sin Aprobador: lo ve todo departamento, apagado con su motivo donde no edita (no es
 * el dueño del formulario, la ventana o el cuadro cerrados, la jornada en revisión o aprobada).
 */
export interface Edicion {
  /** Por qué no se edita esta fila desde aquí; `null` si se puede. */
  motivoDe: (fila: FilaJornada, seccion: SeccionJornada) => string | null;
  /** Abre el cajón «Editar operativo» sobre la fila, en la misma pantalla. */
  onEditar: (fila: FilaJornada, seccion: SeccionJornada) => void;
}

export const EdicionJornada = createContext<Edicion | null>(null);

/** ¿La página ofrece «Editar operativo»? (la Matriz, que comparte piezas, no lo provee). */
export const useHayEdicion = (): boolean => useContext(EdicionJornada) !== null;

/** ¿Hay que pintar la columna de acciones aunque ninguna sección edite personal? */
export const useHayRevision = (): boolean => useContext(RevisionJornada) !== null;

/** «1 observación abierta» / «3 observaciones abiertas». */
export const textoAbiertas = (cantidad: number): string =>
  cantidad === 1 ? "1 observación abierta" : `${cantidad} observaciones abiertas`;

/**
 * Quién mira, para las etiquetas de la aprobación por persona (2026-11-19): el departamento activo
 * y si lo aprueba. Lo provee la página; sin proveedor, nadie aprueba y no hay departamento.
 */
export interface VistaPorPersona {
  departamento: RolDepartamental | null;
  esAprobador: boolean;
}

export const PorPersonaJornada = createContext<VistaPorPersona>({
  departamento: null,
  esAprobador: false,
});
