/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día y Matriz Consolidada · Design System v4
 * Archivo: paginarSecciones.util.ts
 * Responsabilidad: Partir las secciones de una tabla por formularios en páginas de N filas, sin
 *   separar un registro agrupado, repitiendo la franja de la sección en cada página.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * PAGINACIÓN SIEMPRE (DS v4, decisión D1 del plan). La Jornada y la Matriz pintan los nueve
 * formularios seguidos; con muchos operativos la página no terminaba. Se pagina por FILAS
 * (25 por omisión) y la sección que continúa en la página siguiente vuelve a llevar su franja.
 *
 * UN REGISTRO AGRUPADO NO SE PARTE: la patrulla 5/6 y el registro por zonas del 8 (`esLote`, con su
 * `grupoRegistro`) son un solo operativo con varias filas; van enteros en la página donde empiezan,
 * aunque la pasen de largo. Una sección sin filas (formulario no ingresado) ocupa una fila: su aviso.
 *
 * «Ver» de una alerta filtra la tabla por sus operativos y la página vuelve a la 1
 * (`hooks/usePaginaDeSecciones.ts`): sus filas quedan a la vista.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/** Lo mínimo de una fila: su id y, si es de un registro agrupado, el registro. */
type FilaPaginable = { id: number; grupoRegistro?: string; esLote?: boolean };
type SeccionPaginable<F extends FilaPaginable> = { codigo: string; filas: F[] };

export const FILAS_POR_PAGINA = 25;

/** Las filas de la sección en unidades que no se parten (un registro agrupado es una). */
const unidadesDe = <F extends FilaPaginable>(filas: readonly F[]): F[][] =>
  filas.reduce<F[][]>((unidades, fila) => {
    const ultima = unidades[unidades.length - 1];
    const mismoRegistro =
      ultima !== undefined && fila.esLote === true && ultima[0].esLote === true && ultima[0].grupoRegistro === fila.grupoRegistro;
    if (mismoRegistro) ultima.push(fila);
    else unidades.push([fila]);
    return unidades;
  }, []);

/** Todas las páginas: cada una, las secciones (o el tramo de ellas) que le tocan. */
export const paginasDeSecciones = <F extends FilaPaginable, S extends SeccionPaginable<F>>(
  secciones: readonly S[],
  tamano: number = FILAS_POR_PAGINA,
): S[][] => {
  const paginas: S[][] = [[]];
  let ocupadas = 0;
  const actual = (): S[] => paginas[paginas.length - 1];
  const nuevaPagina = (): void => {
    paginas.push([]);
    ocupadas = 0;
  };

  for (const seccion of secciones) {
    if (seccion.filas.length === 0) {
      if (ocupadas >= tamano) nuevaPagina();
      actual().push(seccion);
      ocupadas += 1;
      continue;
    }
    let tramo: F[] = [];
    for (const unidad of unidadesDe(seccion.filas)) {
      if (ocupadas > 0 && ocupadas + unidad.length > tamano) {
        if (tramo.length > 0) actual().push({ ...seccion, filas: tramo });
        tramo = [];
        nuevaPagina();
      }
      tramo = [...tramo, ...unidad];
      ocupadas += unidad.length;
    }
    if (tramo.length > 0) actual().push({ ...seccion, filas: tramo });
  }
  return paginas;
};

/** Cuántas filas cuenta la paginación (para «Mostrando X–Y de Z»). */
export const filasPaginables = <F extends FilaPaginable>(secciones: readonly SeccionPaginable<F>[]): number =>
  secciones.reduce((total, seccion) => total + Math.max(1, seccion.filas.length), 0);

