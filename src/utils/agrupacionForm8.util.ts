/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Listados y matriz
 * Archivo: agrupacionForm8.util.ts
 * Responsabilidad: Agrupar los operativos «copia» que genera el formulario 8 (varios por
 *   persona con la misma hora) en un solo bloque visual.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * POR QUÉ Y QUÉ AGRUPA. 2026-09-14, a petición del negocio.
 *
 * El formulario 8 genera N operativos por persona (uno por unidad de su cantidad), todos con
 * la MISMA hora general y de UNA sola persona: solo cambia el identificador (IG-002, IG-003…).
 * Sin agrupar, la lista muestra N filas casi idénticas y el cuadro se vuelve ilegible.
 *
 * La agrupación junta **operativos CONSECUTIVOS que son idénticos salvo el identificador**: la
 * misma —y única— persona, y el mismo valor en todo lo que se fusiona (horario, punto, zonal,
 * tipo, instituciones, conductor, placa, estado y observaciones). Así:
 *
 *   · el IDENTIFICADOR se mantiene por operativo (una fila por código),
 *   · y TODO lo demás se fusiona en una celda que abarca el grupo (`rowSpan`),
 *   · con el personal mostrando «Nombre (n)», donde n es cuántos operativos abarca.
 *
 * NO SE CABLEA NINGÚN NÚMERO DE FORMULARIO: la condición «varios operativos consecutivos de la
 * misma persona, idénticos» solo la cumplen las copias del 8 (el 5 nunca repite persona, porque
 * no ofrece cantidad). Si dos operativos difieren en algo que se fusiona —otro conductor, otro
 * punto—, quedan en grupos distintos, y la celda fusionada nunca miente.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

/**
 * Parte una lista ORDENADA en grupos de elementos consecutivos que comparten `clave`. `clave`
 * devuelve `null` para un elemento que no se agrupa (p. ej. con más de una persona): ese
 * elemento queda en un grupo propio y no arrastra a sus vecinos. Dos `null` seguidos NO se
 * agrupan entre sí. El orden se conserva.
 */
export function agruparConsecutivos<T>(
  items: readonly T[],
  clave: (item: T) => string | null,
): T[][] {
  const grupos: T[][] = [];
  let claveActual: string | null = null;

  for (const item of items) {
    const k = clave(item);
    const ultimo = grupos[grupos.length - 1];
    if (k !== null && k === claveActual && ultimo) {
      ultimo.push(item);
    } else {
      grupos.push([item]);
      claveActual = k;
    }
  }

  return grupos;
}
