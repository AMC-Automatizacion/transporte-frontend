/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz consolidada
 * Archivo: matriz.ts
 * Responsabilidad: Decir qué roles ven la Matriz Consolidada del Día.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-13
 *
 * SOLO LA DIRECCIÓN (decisión del 2026-11-13). Del 12 al 13-NOV el Aprobador la veía recortada a su
 * departamento; el negocio la retiró: el Aprobador solo ve la Jornada del Día. Como Órdenes de
 * servicio y Reportes, la ruta y el menú exigen el ROL además del permiso `matriz:ver`, así que
 * conceder ese permiso a otro rol en «Permisos por rol» no le abre la pantalla. Espejo del servidor:
 * `ROLES_DE_MATRIZ` de `documentos/presentation/matriz-acceso.guard.ts`, que responde 403.
 */

export const ROLES_DE_MATRIZ: readonly string[] = ["DIRECTOR"];
