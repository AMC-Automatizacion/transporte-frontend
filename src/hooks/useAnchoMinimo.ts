/**
 * App: Cuadro de Colores
 * Módulo: Común
 * Feature: Registro de operativo configurable
 * Archivo: useAnchoMinimo.ts
 * Responsabilidad: Decir si la ventana mide al menos N px, y avisar cuando cambia.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Lo usa la lista de personal del registro (plan `PLAN-registro-paginacion-personal.md`): con 900 px o
 * más la rejilla va a dos columnas y la página lleva 6 personas; por debajo, 3. Sin `matchMedia`
 * (jsdom en las pruebas) responde `true`: el ancho de escritorio.
 */
import { useSyncExternalStore } from "react";

const hayMatchMedia = (): boolean =>
  typeof window !== "undefined" && typeof window.matchMedia === "function";

/** `true` mientras la ventana mida `ancho` px o más. */
export const useAnchoMinimo = (ancho: number): boolean => {
  const consulta = `(min-width: ${ancho}px)`;
  return useSyncExternalStore(
    (avisar) => {
      if (!hayMatchMedia()) return () => undefined;
      const lista = window.matchMedia(consulta);
      lista.addEventListener("change", avisar);
      return () => lista.removeEventListener("change", avisar);
    },
    () => (hayMatchMedia() ? window.matchMedia(consulta).matches : true),
    () => true,
  );
};
