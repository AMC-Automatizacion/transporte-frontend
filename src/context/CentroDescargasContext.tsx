/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: CentroDescargasContext.tsx
 * Responsabilidad: El contexto del centro de descargas de la sesión: lo que comparten la pantalla de
 *                  Reportes, la campana de la barra y los avisos de «listo».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * Lo llena `providers/CentroDescargasProvider.tsx` (el único sondeo) y se lee con
 * `hooks/useCentroDescargas.ts`. Fuera del proveedor vale «deshabilitado y vacío»: la campana sigue
 * como antes.
 */

import { createContext } from "react";

import type { CentroDescargas } from "../interfaces/Reportes.ts";

export const CENTRO_VACIO: CentroDescargas = {
  ejecuciones: [],
  conteo: { EN_COLA: 0, GENERANDO: 0, LISTO: 0, FALLIDO: 0, CADUCADO: 0 },
  noVistos: 0,
};

export interface ValorCentroDescargas {
  /** ¿La sesión tiene algún reporte? Sin él, nada de esto se consulta ni se muestra. */
  habilitado: boolean;
  centro: CentroDescargas;
  /** `true` hasta la primera lectura. */
  cargando: boolean;
  /** El fallo de la última lectura, si lo hubo. */
  error: unknown;
  /** Vuelve a leer (después de encolar, reintentar, cancelar o quitar). */
  refrescar: () => Promise<void>;
}

export const CentroDescargasContext = createContext<ValorCentroDescargas>({
  habilitado: false,
  centro: CENTRO_VACIO,
  cargando: false,
  error: null,
  refrescar: async () => undefined,
});
