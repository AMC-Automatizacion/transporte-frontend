/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Jornada del Día
 * Archivo: desplazamiento.util.ts
 * Responsabilidad: Llevar un elemento al borde superior del contenedor que realmente se desplaza,
 *   sin mover ningún otro ancestro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 *
 * POR QUÉ NO `scrollIntoView` (2026-12-09). Desplaza TODOS los ancestros que puedan desplazarse,
 * también los de `overflow: hidden`. En la Jornada del Día movía el marco del armazón
 * (`.app-shell-frame`) 60 px o más: la barra superior salía de la vista y abajo quedaba una franja
 * vacía que la rueda no podía devolver. Aquí se desplaza solo el primer ancestro con scroll propio
 * (el `<main>` del armazón) y, si el contenido no da para más, se queda en el tope.
 */

const DESPLAZA = /(auto|scroll)/;

/** El primer ancestro con scroll vertical propio (`overflow-y: auto | scroll`) o, si no hay, el documento. */
export const contenedorDesplazable = (elemento: HTMLElement): HTMLElement => {
  for (let actual = elemento.parentElement; actual; actual = actual.parentElement) {
    if (DESPLAZA.test(getComputedStyle(actual).overflowY)) return actual;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
};

/** Sin animación si quien mira la desactivó. */
const comportamiento = (): ScrollBehavior =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

/**
 * La posición a la que hay que llevar el contenedor para que el elemento quede `margen` px bajo su
 * borde superior. Pura: la prueba la verifica sin navegador.
 */
export const destinoDeDesplazamiento = (
  arribaElemento: number,
  arribaContenedor: number,
  desplazadoAhora: number,
  margen: number,
): number => Math.max(0, Math.round(arribaElemento - arribaContenedor + desplazadoAhora - margen));

/**
 * Desplaza el contenedor real hasta que el elemento quede bajo su borde superior, con el margen de
 * su `scroll-margin-top` (lo decide el CSS: `scroll-mt-3`).
 */
export const desplazarHasta = (elemento: HTMLElement | null): void => {
  if (!elemento) return;
  const contenedor = contenedorDesplazable(elemento);
  const esDocumento = contenedor === document.scrollingElement || contenedor === document.documentElement;
  const arribaContenedor = esDocumento ? 0 : contenedor.getBoundingClientRect().top;
  const margen = Number.parseFloat(getComputedStyle(elemento).scrollMarginTop) || 0;
  const top = destinoDeDesplazamiento(
    elemento.getBoundingClientRect().top,
    arribaContenedor,
    contenedor.scrollTop,
    margen,
  );
  if (typeof contenedor.scrollTo === "function") contenedor.scrollTo({ top, behavior: comportamiento() });
  else contenedor.scrollTop = top;
};
