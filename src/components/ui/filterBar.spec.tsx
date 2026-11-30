/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: filterBar.spec.tsx
 * Responsabilidad: Fijar la barra de filtros única: un grupo con nombre, los selects de ancho
 *                  automático con su nombre accesible y «Limpiar filtros» solo con filtros puestos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import FilterBar, { FiltroSelect } from "./FilterBar.tsx";

describe("FilterBar", () => {
  it("agrupa los filtros con su nombre y el select de la barra lleva su nombre accesible", () => {
    render(
      <FilterBar etiqueta="Filtros del maestro">
        <FiltroSelect etiqueta="Área" value="" onChange={vi.fn()}>
          <option value="">Todas las áreas</option>
        </FiltroSelect>
      </FilterBar>,
    );
    expect(screen.getByRole("group", { name: "Filtros del maestro" })).toHaveClass("ds-filtros");
    expect(screen.getByRole("combobox", { name: "Área" })).toHaveClass("ds-filtros-select");
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();
  });

  it("«Limpiar filtros» restablece y queda deshabilitado sin filtros puestos", async () => {
    const limpiar = vi.fn();
    const { rerender } = render(
      <FilterBar onLimpiar={limpiar} hayFiltros={false}>
        <span>Estado</span>
      </FilterBar>,
    );
    expect(screen.getByRole("button", { name: "Limpiar filtros" })).toBeDisabled();

    rerender(
      <FilterBar onLimpiar={limpiar} hayFiltros>
        <span>Estado</span>
      </FilterBar>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(limpiar).toHaveBeenCalledTimes(1);
  });
});
