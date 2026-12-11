/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: SearchSelect.tsx
 * Responsabilidad: El buscador único del sistema (DS v4, sección 25): selección simple o múltiple
 *   y lista dependiente, para Zonales, Instituciones, Tipo de control y Punto de encuentro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN SOLO COMPONENTE PARA LAS PANTALLAS. Antes cada pantalla elegía entre `MultiSelect`, el
 * `SelectUnicoBuscable` o un `<select>` nativo; desde el DS v4 todas usan `SearchSelect` y esas dos
 * piezas quedan como su implementación interna (no se importan fuera de `ui/`).
 *
 *   · `modo="multi"`: chips con ✕ dentro de la caja, buscador sin mayúsculas ni tildes, Retroceso
 *     con el campo vacío quita el último chip. Las props son las de `MultiSelect`.
 *   · `modo="single"`: lista con lo que coincide resaltado; elegida, un chip con ✕. Con varios
 *     grupos (zonales), un encabezado por grupo y la fila solo con el nombre. Sin coincidencias,
 *     «+ Agregar …» con el texto precargado (`accionSinResultados`).
 *   · `dependsOn` (solo simple): la lista son las opciones cuyo `padre` está entre los elegidos del
 *     campo del que depende; sin ninguno, el campo se apaga con `marcadorSinPadre` («Elija primero
 *     una zonal»). Quitar el padre limpia lo que le pertenecía: quien cambia el padre llama a
 *     `valorDependienteVigente`, la misma regla que usa este componente para filtrar.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  opcionesDeLosPadres,
  type ClavePadre,
  type OpcionSearchSelect,
} from "../../utils/searchSelect.util.ts";
import MultiSelect, { type MultiSelectProps, type OpcionToken } from "./MultiSelect.tsx";
import SelectUnicoBuscable, { type SelectUnicoBuscableProps } from "./SelectUnicoBuscable.tsx";

export type { ClavePadre, OpcionSearchSelect, OpcionToken };

export type DependenciaSearchSelect = {
  /** Lo elegido en el campo del que depende (los ids de las zonales). */
  padres: readonly ClavePadre[];
  /** El marcador mientras no hay ningún padre elegido. */
  marcadorSinPadre: string;
};

export type SearchSelectMultipleProps<T extends OpcionToken> = { modo: "multi" } & MultiSelectProps<T>;

export type SearchSelectSimpleProps = { modo: "single" } & Omit<SelectUnicoBuscableProps, "opciones"> & {
  opciones: readonly OpcionSearchSelect[];
  dependsOn?: DependenciaSearchSelect;
};

export type SearchSelectProps<T extends OpcionToken> = SearchSelectMultipleProps<T> | SearchSelectSimpleProps;

function SearchSelectSimple({ dependsOn, opciones, deshabilitado, marcadorDeshabilitado, ...resto }: SearchSelectSimpleProps) {
  const sinPadre = dependsOn !== undefined && dependsOn.padres.length === 0;
  const visibles = dependsOn ? opcionesDeLosPadres(opciones, dependsOn.padres) : opciones;
  return (
    <SelectUnicoBuscable
      {...resto}
      opciones={visibles}
      deshabilitado={deshabilitado || sinPadre}
      marcadorDeshabilitado={sinPadre ? dependsOn.marcadorSinPadre : marcadorDeshabilitado}
    />
  );
}

// `modo` viaja en el spread y la implementación lo ignora: no es una de sus props.
function SearchSelectMultiple<T extends OpcionToken>(props: SearchSelectMultipleProps<T>) {
  return <MultiSelect {...props} />;
}

export default function SearchSelect<T extends OpcionToken>(props: SearchSelectProps<T>) {
  return props.modo === "multi" ? <SearchSelectMultiple {...props} /> : <SearchSelectSimple {...props} />;
}
