/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.service.ts
 * Responsabilidad: Leer el panel de la campana del usuario, «Ver todas» por página y con filtros, y
 *   marcar sus avisos leídos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * El servidor responde solo los avisos de quien pregunta (por la sesión): no hay forma de pedir
 * los de otro.
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`
 * §2.3 a §2.5): `GET /campana` trae las tres secciones del panel; `GET /campana/todas` acepta los
 * filtros (tipo, departamento, estado, fecha de jornada) y responde por semana; marcar leídas pasa a
 * `PATCH` (`/campana/:id/leida`, una; `/campana/leidas`, todas).
 */

import httpClient from "../api/httpClient.ts";
import type {
  FiltrosCampana,
  PaginaCampana,
  PanelCampana,
} from "../interfaces/Aprobacion.ts";

/** Lo más que el servidor acepta por página (`tamano` mayor responde 400). */
export const TAMANO_PAGINA_CAMPANA = 50;

/** `GET /campana`. El panel: «Requiere su atención», «Hoy» y «Anteriores», con el número de la campana. */
const listar = async (): Promise<PanelCampana> => {
  const { data } = await httpClient.get<PanelCampana>("/campana");
  return data;
};

/** `GET /campana/todas`. Una página de «Ver todas», con sus filtros, repartida en semanas. */
const todas = async (
  pagina: number,
  filtros: FiltrosCampana = {},
): Promise<PaginaCampana> => {
  // Solo viajan los filtros elegidos: un vacío no es un filtro.
  const elegidos = Object.fromEntries(
    Object.entries(filtros).filter(([, valor]) => valor !== undefined && valor !== ""),
  );
  const { data } = await httpClient.get<PaginaCampana>("/campana/todas", {
    params: { pagina, tamano: TAMANO_PAGINA_CAMPANA, ...elegidos },
  });
  return data;
};

/** `PATCH /campana/:id/leida`. La fila pulsada (2026-11-23). */
const marcarLeida = async (id: number): Promise<void> => {
  await httpClient.patch(`/campana/${id}/leida`);
};

/** `PATCH /campana/leidas`. «Marcar todas como leídas». */
const marcarLeidas = async (): Promise<void> => {
  await httpClient.patch("/campana/leidas", {});
};

export const CampanaService = {
  listar,
  todas,
  marcarLeida,
  marcarLeidas,
};
