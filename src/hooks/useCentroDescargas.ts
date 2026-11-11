/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: useCentroDescargas.ts
 * Responsabilidad: Leer el centro de descargas de la sesión (lo mantiene `CentroDescargasProvider`).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 */

import { useContext } from "react";

import {
  CentroDescargasContext,
  type ValorCentroDescargas,
} from "../context/CentroDescargasContext.tsx";

export const useCentroDescargas = (): ValorCentroDescargas => useContext(CentroDescargasContext);
