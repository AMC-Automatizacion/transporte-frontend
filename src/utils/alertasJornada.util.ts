/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: alertasJornada.util.ts
 * Responsabilidad: Las reglas puras de la Jornada del Día rediseñada: la lista de «N alertas», y
 *   los filtros de la tabla (alerta, sin conductor, con observaciones y el buscador).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-jornada-dia-franja.md`. NO SE INVENTAN ALERTAS: la lista
 * agrupa las que el servidor ya manda en cada fila (`fila.alertas`, ALV-01 a ALV-06) y los
 * departamentos sin Aprobador que la página ya conocía. Solo se ordenan y se cuentan.
 */

import type { FilaJornada, SeccionJornada } from "../interfaces/Jornada.ts";
import { normalizar } from "./texto.util.ts";
import { nombreTipoTransporte } from "./tipoTransporte.util.ts";

/** Un renglón del popover «N alertas». */
export type AlertaDeJornada = {
  clave: string;
  /** «1 operativo · Sin conductor asignado». */
  titulo: string;
  /** «OCPMO-001 · OCF-002». */
  detalle: string;
  /** Cuántos operativos (o departamentos) suma a «N alertas». */
  cuantos: number;
  /** «Ver» filtra la tabla por este código; «Asignar» lleva a Cuentas del cuadro. */
  accion: { tipo: "filtrar"; codigo: string } | { tipo: "asignar" } | null;
};

/** «OCPMO-001-02-DIC-2026» → «OCPMO-001»: la fecha ya la dice la franja. */
export const identificadorCorto = (identificador: string): string =>
  identificador.replace(/-\d{2}-[A-Z]{3}-\d{4}$/, "");

/** Hasta tres identificadores cortos y «+N». */
const listaCorta = (identificadores: readonly string[]): string => {
  const cortos = identificadores.map(identificadorCorto);
  return cortos.length > 3 ? `${cortos.slice(0, 3).join(" · ")} · +${cortos.length - 3}` : cortos.join(" · ");
};

/**
 * La lista del popover: una entrada por código de alerta (con los operativos que la tienen) y una
 * por los departamentos sin Aprobador. `puedeAsignar` decide si esa última lleva «Asignar».
 */
export const alertasDeJornada = (
  secciones: readonly SeccionJornada[],
  sinAprobador: readonly string[],
  puedeAsignar: boolean,
): AlertaDeJornada[] => {
  const porCodigo = new Map<string, { mensaje: string; identificadores: string[] }>();
  for (const seccion of secciones) {
    for (const fila of seccion.filas) {
      for (const alerta of fila.alertas) {
        const grupo = porCodigo.get(alerta.codigo) ?? { mensaje: alerta.mensaje, identificadores: [] };
        if (!grupo.identificadores.includes(fila.identificador)) grupo.identificadores.push(fila.identificador);
        porCodigo.set(alerta.codigo, grupo);
      }
    }
  }
  const lista: AlertaDeJornada[] = [...porCodigo.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([codigo, grupo]) => {
      const n = grupo.identificadores.length;
      return {
        clave: codigo,
        titulo: `${n} ${n === 1 ? "operativo" : "operativos"} · ${grupo.mensaje}`,
        detalle: listaCorta(grupo.identificadores),
        cuantos: n,
        accion: { tipo: "filtrar", codigo },
      };
    });
  if (sinAprobador.length > 0) {
    lista.push({
      clave: "sin-aprobador",
      titulo:
        sinAprobador.length === 1
          ? "1 departamento sin aprobador"
          : `${sinAprobador.length} departamentos sin aprobador`,
      detalle: sinAprobador.join(", "),
      cuantos: sinAprobador.length,
      accion: puedeAsignar ? { tipo: "asignar" } : null,
    });
  }
  return lista;
};

/** «N alertas» de la franja: la suma de la lista. */
export const totalDeAlertas = (lista: readonly AlertaDeJornada[]): number =>
  lista.reduce((total, alerta) => total + alerta.cuantos, 0);

/** El segmentado de la tabla. */
export type FiltroEstadoFila = "todos" | "sinConductor" | "conObservaciones";

/** Tipos de transporte que no piden vehículo a la DAF. */
const SIN_VEHICULO_DAF = ["PROPIOS_MEDIOS", "OTRA_INSTITUCION"];

/** Si la fila pide vehículo a la DAF (por su tipo y su estado). */
export const pideVehiculoDaf = (fila: Pick<FilaJornada, "tipoTransporte" | "estadoTransporte" | "estadoVisible">): boolean =>
  !SIN_VEHICULO_DAF.includes(fila.tipoTransporte ?? "") &&
  fila.estadoTransporte !== "PROPIOS_MEDIOS" &&
  fila.estadoVisible !== "PROPIOS_MEDIOS" &&
  fila.estadoVisible !== "OTRA_INSTITUCION";

/** La celda «Transporte» de la Jornada (2026-12-01): distintivo y una línea en gris. */
export const transporteDeFila = (
  fila: Pick<FilaJornada, "tipoTransporte" | "estadoTransporte" | "estadoVisible" | "conductor" | "placa">,
): { clave: "otraInstitucion" | "propios" | "asignado" | "sinConductor"; variante: "ghost" | "success" | "warning"; texto: string; linea: string } => {
  if (fila.tipoTransporte === "OTRA_INSTITUCION" || fila.estadoVisible === "OTRA_INSTITUCION") {
    return { clave: "otraInstitucion", variante: "ghost", texto: "Otra institución", linea: "No pide vehículo a la DAF" };
  }
  if (!pideVehiculoDaf(fila)) {
    return { clave: "propios", variante: "ghost", texto: "Propios medios", linea: "No pide vehículo a la DAF" };
  }
  if (fila.conductor) {
    return { clave: "asignado", variante: "success", texto: fila.conductor, linea: fila.placa ?? "Sin placa" };
  }
  return {
    clave: "sinConductor",
    variante: "warning",
    texto: "Sin conductor",
    linea: `${nombreTipoTransporte(fila.tipoTransporte ?? "COMPLETO")} · la DAF lo asigna`,
  };
};

/** Pide vehículo y aún no tiene conductor. */
export const sinConductor = (fila: FilaJornada): boolean => pideVehiculoDaf(fila) && !fila.conductor;

/** Tiene alguna nota (las de la bitácora o, sin ellas, las observaciones en texto). */
export const conObservaciones = (fila: FilaJornada): boolean =>
  (fila.notas?.length ?? 0) > 0 || fila.observaciones.some((texto) => texto.trim() !== "");

export type FiltrosDeFilas = {
  busqueda: string;
  estado: FiltroEstadoFila;
  /** El código de alerta elegido en el popover; `null` sin filtro. */
  alerta: string | null;
};

/** Si hay algún filtro de filas puesto (el de formulario va aparte). */
export const hayFiltroDeFilas = (filtros: FiltrosDeFilas): boolean =>
  filtros.busqueda.trim() !== "" || filtros.estado !== "todos" || filtros.alerta !== null;

/** El buscador: identificador, personas y zonal, sin tildes ni mayúsculas. */
const coincide = (fila: FilaJornada, texto: string): boolean =>
  normalizar([fila.identificador, ...fila.personal.map((persona) => persona.nombre), ...fila.zonales].join(" ")).includes(
    texto,
  );

/**
 * Las secciones con las filas que pasan los filtros. Con un filtro de filas puesto, las secciones
 * que se quedan sin filas no se pintan (su evidencia de «sin carga» no responde al filtro).
 */
export const filtrarSecciones = (
  secciones: readonly SeccionJornada[],
  filtros: FiltrosDeFilas,
): SeccionJornada[] => {
  if (!hayFiltroDeFilas(filtros)) return [...secciones];
  const texto = normalizar(filtros.busqueda.trim());
  return secciones
    .map((seccion) => ({
      ...seccion,
      filas: seccion.filas.filter(
        (fila) =>
          (!texto || coincide(fila, texto)) &&
          (filtros.estado !== "sinConductor" || sinConductor(fila)) &&
          (filtros.estado !== "conObservaciones" || conObservaciones(fila)) &&
          (filtros.alerta === null || fila.alertas.some((alerta) => alerta.codigo === filtros.alerta)),
      ),
    }))
    .filter((seccion) => seccion.filas.length > 0);
};
