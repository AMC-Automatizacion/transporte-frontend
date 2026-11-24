/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámites de Inspección
 * Archivo: tramiteInspeccion.util.ts
 * Responsabilidad: Cómo se nombra un trámite de Inspección en los selectores: el combo del cajón y
 *   el popover del chip del registro horizontal.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 */

import type { TramiteInspeccion } from "../interfaces/TramiteInspeccion.ts";

/** «DENUNCIA-26-3415 · Espacio público · Los Chillos»: el código y lo que lo distingue. */
export const rotuloTramite = (tramite: TramiteInspeccion): string =>
  [tramite.codigoTramite, tramite.materia ?? tramite.tipoTramite, tramite.zonal]
    .filter((parte): parte is string => !!parte)
    .join(" · ");
