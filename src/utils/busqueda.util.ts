/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Buscadores del registro de operativo
 * Archivo: busqueda.util.ts
 * Responsabilidad: Buscar sin tildes ni mayúsculas y partir un texto en lo que coincide y lo que no.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 *
 * LO USAN LOS DOS BUSCADORES DEL OPERATIVO (2026-12-04): el de punto de encuentro (`«chaqui»` encuentra
 * `«PMO CHAQUIÑAN»`, con «CHAQUI» resaltado) y el de hora en 24 h (los dígitos que coinciden). La
 * comparación es la de `normalizar` (`texto.util.ts`), carácter a carácter para no perder la
 * posición en el texto original: «Ñ» se compara como «n» y se resalta como «Ñ».
 */

import { normalizar } from "./texto.util.ts";

export { normalizar };

/** Un tramo del texto: si es parte de lo que coincide. */
export type ParteResaltada = { texto: string; coincide: boolean };

/** Parte el texto marcando las posiciones dadas (índices del texto original). */
export const partesPorPosiciones = (texto: string, posiciones: ReadonlySet<number>): ParteResaltada[] => {
  const partes: ParteResaltada[] = [];
  [...texto].forEach((caracter, indice) => {
    const coincide = posiciones.has(indice);
    const ultima = partes[partes.length - 1];
    if (ultima && ultima.coincide === coincide) ultima.texto += caracter;
    else partes.push({ texto: caracter, coincide });
  });
  return partes;
};

/**
 * Las posiciones de la primera aparición de `consulta` en `texto`, sin tildes ni mayúsculas.
 * Vacío si no aparece o si la consulta está vacía.
 */
export const posicionesDeCoincidencia = (texto: string, consulta: string): Set<number> => {
  const buscada = normalizar(consulta);
  if (!buscada) return new Set();
  // Cada carácter del original con su versión normalizada (una «Ñ» da «n»; un espacio, « »).
  const caracteres = [...texto];
  const normalizados = caracteres.map((caracter) =>
    caracter.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(),
  );
  const plano = normalizados.join("");
  const inicio = plano.indexOf(buscada);
  if (inicio < 0) return new Set();
  // De la posición en el texto plano a los índices del original.
  const posiciones = new Set<number>();
  let recorrido = 0;
  normalizados.forEach((parte, indice) => {
    const desde = recorrido;
    recorrido += parte.length;
    if (parte.length > 0 && desde < inicio + buscada.length && recorrido > inicio) posiciones.add(indice);
  });
  return posiciones;
};

/** «¿Coincide?», sin tildes ni mayúsculas, sobre cualquiera de los textos dados. */
export const coincideCon = (consulta: string, ...textos: readonly (string | null | undefined)[]): boolean => {
  const buscada = normalizar(consulta);
  return buscada === "" || textos.some((texto) => texto != null && normalizar(texto).includes(buscada));
};

/** El texto partido en lo que coincide con la consulta y lo que no. */
export const partesResaltadas = (texto: string, consulta: string): ParteResaltada[] =>
  partesPorPosiciones(texto, posicionesDeCoincidencia(texto, consulta));
