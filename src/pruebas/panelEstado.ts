/**
 * App: Cuadro de Colores
 * Módulo: Pruebas
 * Feature: Jornada del Día
 * Archivo: panelEstado.ts
 * Responsabilidad: Desplegar el panel «Estado de la jornada» en las pruebas que leen el estado del
 *   envío o los pendientes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Sin bloqueos, el panel arranca plegado (plan `PLAN-jornada-estado-alertas.md`, D4): las pruebas que
 * hablan de la aprobación lo despliegan como lo haría quien mira, con la cabecera. Desplegarlo guarda
 * la preferencia en `localStorage`; `pruebas/configuracion.ts` la borra después de cada prueba para
 * que el orden de las pruebas no cambie el resultado.
 */

import { fireEvent, screen } from "@testing-library/react";

/** Despliega el panel si está plegado y lo devuelve. Espera a que la jornada cargue. */
export const desplegarEstadoJornada = async (): Promise<HTMLElement> => {
  const panel = await screen.findByRole("region", { name: "Estado de la jornada" });
  const cabecera = panel.querySelector<HTMLButtonElement>("[data-cabecera-estado]");
  if (cabecera?.getAttribute("aria-expanded") === "false") fireEvent.click(cabecera);
  return panel;
};

/** El estado del envío (la columna izquierda), con el panel desplegado. */
export const regionAprobacion = async (): Promise<HTMLElement> => {
  await desplegarEstadoJornada();
  return screen.findByRole("region", { name: "Aprobación de la jornada" });
};

/** La línea de una alerta del panel (`data-alerta`), desplegando el grupo informativo si hace falta. */
export const lineaDeAlerta = async (id: string): Promise<HTMLElement | null> => {
  const panel = await desplegarEstadoJornada();
  const plegado = panel.querySelector<HTMLButtonElement>('[aria-controls="alertas-info"][aria-expanded="false"]');
  if (plegado) fireEvent.click(plegado);
  return panel.querySelector<HTMLElement>(`[data-alerta="${id}"]`);
};
