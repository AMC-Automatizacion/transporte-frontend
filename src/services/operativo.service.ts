/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Operativos
 * Archivo: operativo.service.ts
 * Responsabilidad: Consumir el registro, la edición y la asignación de personal.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * LA LISTA LLEGA YA FILTRADA POR EL SERVIDOR (PER-02). Cada perfil recibe solo sus
 * filas: aquí no se recorta nada, porque un filtro de interfaz se desactiva quitando una
 * línea y el aislamiento de la información es el requisito que originó el encargo.
 */

import httpClient from "../api/httpClient";
import type {
  ActualizarOperativo,
  AsignarPersonal,
  CrearOperativo,
  FiltroOperativos,
  Operativo,
  RespuestaPaginada,
} from "../interfaces/Operativo";

/** `GET /operativos`. Paginado; el servidor decide qué filas ve cada rol. */
const consultar = async (
  filtro: FiltroOperativos = {},
): Promise<RespuestaPaginada<Operativo>> => {
  const { data } = await httpClient.get<RespuestaPaginada<Operativo>>(
    "/operativos",
    { params: filtro },
  );
  return data;
};

const obtener = async (id: number): Promise<Operativo> => {
  const { data } = await httpClient.get<Operativo>(`/operativos/${id}`);
  return data;
};

/** `POST /operativos`. El identificador y el secuencial los pone el servidor. */
const registrar = async (operativo: CrearOperativo): Promise<Operativo> => {
  const { data } = await httpClient.post<Operativo>("/operativos", operativo);
  return data;
};

/** `PATCH /operativos/:id`. `version` sostiene el bloqueo optimista. */
const editar = async (
  id: number,
  cambios: ActualizarOperativo,
): Promise<Operativo> => {
  const { data } = await httpClient.patch<Operativo>(
    `/operativos/${id}`,
    cambios,
  );
  return data;
};

/** `DELETE /operativos/:id?version=`. La baja es lógica (PV-10). */
const retirar = async (
  id: number,
  version: number,
): Promise<{ id: number; identificador: string; retirado: boolean }> => {
  const { data } = await httpClient.delete<{
    id: number;
    identificador: string;
    retirado: boolean;
  }>(`/operativos/${id}`, { params: { version } });
  return data;
};

/** `POST /operativos/:id/personal`. Devuelve el operativo con sus alertas al día. */
const asignarPersonal = async (
  id: number,
  asignacion: AsignarPersonal,
): Promise<Operativo> => {
  const { data } = await httpClient.post<Operativo>(
    `/operativos/${id}/personal`,
    asignacion,
  );
  return data;
};

/** `DELETE /operativos/:id/personal/:funcionarioId`. */
const retirarPersonal = async (
  id: number,
  funcionarioId: number,
): Promise<Operativo> => {
  const { data } = await httpClient.delete<Operativo>(
    `/operativos/${id}/personal/${funcionarioId}`,
  );
  return data;
};

export const OperativoService = {
  consultar,
  obtener,
  registrar,
  editar,
  retirar,
  asignarPersonal,
  retirarPersonal,
};
