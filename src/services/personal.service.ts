/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: personal.service.ts
 * Responsabilidad: Consumir el maestro de personal y la consulta de elegibles.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * EL DESPLEGABLE DE PERSONAL LLEGA CON SU VEREDICTO. `GET /personal/elegible` devuelve a
 * cada persona con `elegible` y, si no lo es, **el motivo redactado**. La pantalla la
 * muestra deshabilitada con la explicación en lugar de esconderla: una persona que
 * desaparece de la lista sin decir por qué es lo que obliga a preguntar por teléfono, y
 * el teléfono es el canal que este sistema existe para reemplazar.
 */

import httpClient from "../api/httpClient";
import type {
  CrearFuncionario,
  Disponibilidad,
  Funcionario,
  PersonaElegible,
  RegistrarAusencia,
} from "../interfaces/Personal";

export interface ConsultaElegibles {
  formulario: string;
  inicio: string;
  fin?: string;
  horaInicio?: string;
  horaFin?: string;
}

/**
 * `GET /personal/elegible`. Las horas van juntas o no van.
 *
 * Con una sola no se puede formar el rango, y el servidor lo rechaza: aplicar media
 * regla de descanso sería peor que no aplicarla.
 */
const consultarElegibles = async (
  consulta: ConsultaElegibles,
): Promise<PersonaElegible[]> => {
  const { data } = await httpClient.get<PersonaElegible[]>("/personal/elegible", {
    params: consulta,
  });
  return data;
};

/** `GET /administracion/personal`. Solo el ADMINISTRADOR. */
const listar = async (): Promise<Funcionario[]> => {
  const { data } = await httpClient.get<Funcionario[]>(
    "/administracion/personal",
  );
  return data;
};

const crear = async (funcionario: CrearFuncionario): Promise<Funcionario> => {
  const { data } = await httpClient.post<Funcionario>(
    "/administracion/personal",
    funcionario,
  );
  return data;
};

const obtener = async (id: number): Promise<Funcionario> => {
  const { data } = await httpClient.get<Funcionario>(
    `/administracion/personal/${id}`,
  );
  return data;
};

/**
 * `DELETE /administracion/personal/:id`. La baja es **lógica**.
 *
 * La respuesta trae cuántos operativos históricos conserva la persona, para que el
 * administrador vea que no está borrando nada.
 */
const desactivar = async (
  id: number,
): Promise<{ mensaje: string; operativosHistoricos: number }> => {
  const { data } = await httpClient.delete<{
    mensaje: string;
    operativosHistoricos: number;
  }>(`/administracion/personal/${id}`);
  return data;
};

/** `GET /administracion/personal/:id/disponibilidad`. */
const listarAusencias = async (id: number): Promise<Disponibilidad[]> => {
  const { data } = await httpClient.get<Disponibilidad[]>(
    `/administracion/personal/${id}/disponibilidad`,
  );
  return data;
};

const registrarAusencia = async (
  id: number,
  ausencia: RegistrarAusencia,
): Promise<Disponibilidad> => {
  const { data } = await httpClient.post<Disponibilidad>(
    `/administracion/personal/${id}/disponibilidad`,
    ausencia,
  );
  return data;
};

/** `DELETE /administracion/personal/:id/disponibilidad/:periodoId`. */
const retirarAusencia = async (
  id: number,
  periodoId: number,
): Promise<void> => {
  await httpClient.delete(
    `/administracion/personal/${id}/disponibilidad/${periodoId}`,
  );
};

export const PersonalService = {
  consultarElegibles,
  listar,
  obtener,
  crear,
  desactivar,
  listarAusencias,
  registrarAusencia,
  retirarAusencia,
};
