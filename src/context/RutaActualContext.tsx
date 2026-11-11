/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Barra superior
 * Archivo: RutaActualContext.tsx
 * Responsabilidad: La ruta de la pantalla abierta («Reportes / Generar reporte») para la barra
 *                  superior.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * La publica `EncabezadoPagina` con su módulo y su título (si el título es texto) y la lee el
 * `Navbar`. La llena `providers/RutaActualProvider.tsx`, montado en `MainLayout`. Sin ruta, o fuera
 * del proveedor, la barra muestra «SIGOC» como siempre.
 */

import { createContext } from "react";

export type RutaActual = { modulo: string; titulo: string } | null;

export interface ValorRutaActual {
  ruta: RutaActual;
  /** La pantalla anuncia su ruta al montarse y la retira (`null`) al irse. */
  publicar: (ruta: RutaActual) => void;
}

export const RutaActualContext = createContext<ValorRutaActual>({
  ruta: null,
  publicar: () => undefined,
});
