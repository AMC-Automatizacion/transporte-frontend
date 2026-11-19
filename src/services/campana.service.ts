/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.service.ts
 * Responsabilidad: Leer los avisos de la campana del usuario, todas sus notificaciones por página y
 *   marcarlas leídas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * El servidor responde solo los avisos de quien pregunta (por la sesión): no hay forma de pedir
 * los de otro.
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md`
 * §4): `GET /campana` dejó de ser un arreglo y trae el panel de 7 días con `sinLeer` y
 * `masAntiguas`; `GET /campana/todas` pagina todo lo del usuario para «Ver todas».
 */

import httpClient from "../api/httpClient.ts";
import type { PaginaCampana, PanelCampana } from "../interfaces/Aprobacion.ts";

/** Lo más que el servidor acepta por página (`tamano` mayor responde 400). */
export const TAMANO_PAGINA_CAMPANA = 50;

/** `GET /campana`. El panel: los avisos de los últimos 7 días, cuántos faltan por leer y cuántos son más antiguos. */
const listar = async (): Promise<PanelCampana> => {
  const { data } = await httpClient.get<PanelCampana>("/campana");
  return data;
};

/** `GET /campana/todas`. Una página de todas las notificaciones del usuario, obsoletas incluidas. */
const todas = async (
  pagina: number,
  tamano: number = TAMANO_PAGINA_CAMPANA,
): Promise<PaginaCampana> => {
  const { data } = await httpClient.get<PaginaCampana>("/campana/todas", {
    params: { pagina, tamano: Math.min(tamano, TAMANO_PAGINA_CAMPANA) },
  });
  return data;
};

/**
 * `POST /campana/leidas`. Sin `ids`, todos los avisos del usuario; con `ids` (2026-11-13), solo
 * esos: el clic en un aviso marca su jornada.
 */
const marcarLeidas = async (ids?: readonly number[]): Promise<void> => {
  await httpClient.post("/campana/leidas", ids ? { ids } : {});
};

export const CampanaService = {
  listar,
  todas,
  marcarLeidas,
};
