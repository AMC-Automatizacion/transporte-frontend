/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: HTTP
 * Archivo: correlationId.ts
 * Responsabilidad: Genera y resuelve identificadores de correlación para solicitudes HTTP.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-27
 */

export const CORRELATION_ID_HEADER = "x-correlation-id";

export function createCorrelationId() {
  return crypto.randomUUID();
}