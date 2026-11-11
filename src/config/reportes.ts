/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: reportes.ts
 * Responsabilidad: Decir en UN solo sitio qué roles abren Reportes, además del permiso.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * «Por ahora», los reportes son solo de la Dirección (decisión del negocio, 2026-11-10). Lo leen la
 * ruta (`ROLES_REQUERIDOS`), el menú (`requiredRoles`) y la campana del centro de descargas
 * (`CentroDescargasProvider`), que así no pueden quedar distintos. Es el espejo de
 * `ROLES_DE_REPORTES` del servidor (`reportes/application/politicas/acceso-reportes.ts`), que es la
 * autoridad: un permiso de reportes concedido a otro rol no abre nada mientras esto siga así.
 */
export const ROLES_DE_REPORTES: readonly string[] = ["DIRECTOR"];
