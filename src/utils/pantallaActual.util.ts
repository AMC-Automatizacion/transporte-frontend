/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: pantallaActual.util.ts
 * Responsabilidad: El nombre de la pantalla abierta según el menú («Flota y garajes»), para el
 *   antetítulo de los cajones que no traen uno propio.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-ajustes-design-system.md`, D5: todo cajón lleva antetítulo; el que no lo declara toma
 * el nombre de la pantalla. Lee la dirección del navegador (no un hook: el cajón también se monta
 * fuera del enrutador, en las pruebas) y gana la entrada del menú de ruta más larga que coincida.
 */

import { shellNavigationItems, type NavigationItem } from "../config/navigation.ts";

const PREFIJO = "/home/";

/** Las hojas del menú (las que tienen pantalla), sin los grupos. */
const hojas = (items: NavigationItem[]): NavigationItem[] =>
  items.flatMap((item) => (item.children?.length ? hojas(item.children) : [item]));

/** El nombre de la pantalla de `ruta` según el menú, o `null` si no es una pantalla del menú. */
export const nombreDePantalla = (ruta: string): string | null => {
  if (!ruta.startsWith(PREFIJO)) return null;
  const resto = ruta.slice(PREFIJO.length).replace(/\/+$/, "");
  const candidatas = hojas(shellNavigationItems).filter(
    (item) => resto === item.path || resto.startsWith(`${item.path}/`),
  );
  candidatas.sort((a, b) => b.path.length - a.path.length);
  return candidatas[0]?.label ?? null;
};

/** El nombre de la pantalla abierta ahora mismo. */
export const nombrePantallaActual = (): string | null =>
  typeof window === "undefined" ? null : nombreDePantalla(window.location.pathname);
