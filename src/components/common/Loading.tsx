/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Carga de pantallas
 * Archivo: Loading.tsx
 * Responsabilidad: El indicador mientras se resuelve la sesión o se descarga una pantalla diferida.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-11-26 — entrega 3a del Design System de Ejecución: centrado en el área con su
 *   aire y con el texto para el lector de pantalla. Dentro de tablas y paneles se usa `Skeleton`.
 */

const Loading = () => (
  <div className="flex w-full items-center justify-center py-12">
    <span className="loading loading-spinner loading-lg text-primary" aria-hidden="true" />
    <span className="sr-only">Cargando…</span>
  </div>
);

export default Loading;
