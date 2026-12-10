/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: aprobacion.service.ts
 * Responsabilidad: Pedir el estado, las acciones, las observaciones y el historial de la aprobación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * El departamento viaja en cada pedido, pero no decide nada: el servidor comprueba que quien pide
 * tenga ese rol (o sea su Aprobador) y responde 403 si no. Las acciones devuelven la vista ya
 * actualizada, así la barra no adivina el estado siguiente.
 */

import httpClient from "../api/httpClient.ts";
import type { RolDepartamental } from "../config/env.ts";
import type {
  AccionAprobacion,
  AlertaDevolucion,
  EstadoAprobacionVista,
  EventoHistorial,
} from "../interfaces/Aprobacion.ts";

/** `POST /jornada/:fecha/aprobacion/:accion`. Enviar, retirar, aprobar o devolver. */
const ejecutar = async (
  fecha: string,
  departamento: RolDepartamental,
  accion: AccionAprobacion,
  comentario: string | null,
  /** Aprobar o devolver solo esta parte (2026-11-19): la lista que el Aprobador vio en el modal. */
  asignacionIds?: readonly number[],
  /** Devolver con observaciones (2026-12-09): las alertas del panel que el Aprobador marcó. */
  alertas?: readonly AlertaDevolucion[],
): Promise<EstadoAprobacionVista> => {
  const { data } = await httpClient.post<EstadoAprobacionVista>(
    `/jornada/${fecha}/aprobacion/${accion}`,
    {
      departamento,
      ...(comentario ? { comentario } : {}),
      ...(asignacionIds ? { asignacionIds } : {}),
      ...(alertas && alertas.length > 0 ? { alertas } : {}),
    },
  );
  return data;
};

/** `POST /jornada/:fecha/aprobacion-observaciones`. El Aprobador observa un operativo. */
const observar = async (
  fecha: string,
  departamento: RolDepartamental,
  operativoId: number,
  texto: string,
  /** La persona observada (2026-11-19); sin ella, el operativo. */
  funcionarioId?: number,
): Promise<EstadoAprobacionVista> => {
  const { data } = await httpClient.post<EstadoAprobacionVista>(
    `/jornada/${fecha}/aprobacion-observaciones`,
    { departamento, operativoId, texto, ...(funcionarioId ? { funcionarioId } : {}) },
  );
  return data;
};

/** `PATCH /jornada/aprobacion-observaciones/:id/resuelta`. Quien llena la marca resuelta. */
const resolver = async (observacionId: number): Promise<void> => {
  await httpClient.patch(`/jornada/aprobacion-observaciones/${observacionId}/resuelta`);
};

/** `GET /jornada/:fecha/aprobacion/historial`. La línea de tiempo, la más reciente primero. */
const historial = async (
  fecha: string,
  departamento: RolDepartamental,
): Promise<EventoHistorial[]> => {
  const { data } = await httpClient.get<EventoHistorial[]>(
    `/jornada/${fecha}/aprobacion/historial`,
    { params: { departamento } },
  );
  return data;
};

export const AprobacionService = {
  ejecutar,
  observar,
  resolver,
  historial,
};
