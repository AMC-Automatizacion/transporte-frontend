/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: FilterBar.tsx
 * Responsabilidad: La barra de filtros única de un panel de datos: segmentado, selects y chips en
 *   UNA fila de ancho automático, con «Limpiar filtros» a la derecha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-ajustes-design-system.md` (D1, D2) y la barra `.fbar` de `docs/SIGOC_Ajustes_Diseno.html`.
 *   · Va en `DataPanel filtros`; el buscador NO va aquí: va en la cabecera (`DataPanel buscador`).
 *   · Los `select` miden entre 200 y 260 px (`.ds-filtros`), nunca el ancho completo.
 *   · «Limpiar filtros» sale con `onLimpiar`; con `hayFiltros = false` queda deshabilitado.
 *   · `FiltroSelect` es el select de la barra con su nombre accesible (sin rótulo visible: la
 *     primera opción dice qué filtra, «Todas las áreas»).
 */

import type { FC, ReactNode, SelectHTMLAttributes } from "react";

export type FilterBarProps = {
  /** Nombre accesible del grupo; «Filtros» por omisión. */
  etiqueta?: string;
  /** Restablece los filtros de la pantalla a sus valores iniciales. */
  onLimpiar?: () => void;
  /** Hay algún filtro distinto del inicial: si no, «Limpiar filtros» queda deshabilitado. */
  hayFiltros?: boolean;
  /** Sin filtros, «Limpiar filtros» no se pinta en lugar de quedar apagado (Catálogos, 2026-12-01). */
  ocultarSinFiltros?: boolean;
  children: ReactNode;
};

const FilterBar: FC<FilterBarProps> = ({
  etiqueta = "Filtros",
  onLimpiar,
  hayFiltros = true,
  ocultarSinFiltros = false,
  children,
}) => (
  <div role="group" aria-label={etiqueta} className="ds-filtros">
    {children}
    {onLimpiar && (hayFiltros || !ocultarSinFiltros) && (
      <button type="button" className="ds-filtros-limpiar" disabled={!hayFiltros} onClick={onLimpiar}>
        Limpiar filtros
      </button>
    )}
  </div>
);

export type FiltroSelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & {
  /** Nombre accesible del filtro («Área»). */
  etiqueta: string;
};

/** El select de la barra: 200–260 px, con su nombre accesible. */
export const FiltroSelect: FC<FiltroSelectProps> = ({ etiqueta, children, ...nativos }) => (
  <select {...nativos} aria-label={etiqueta} className="select ds-filtros-select">
    {children}
  </select>
);

export default FilterBar;
