/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: EmptyState.spec.tsx
 * Responsabilidad: Verificar el vacío: título, texto y su acción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import EmptyState from "./EmptyState.tsx";

describe("EmptyState", () => {
  it("dice qué pasa y ofrece la salida", () => {
    const limpiar = vi.fn();
    render(
      <EmptyState
        titulo="No hay resultados"
        texto="Pruebe con otros filtros."
        accion={{ texto: "Limpiar filtros", onClick: limpiar }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("No hay resultadosPruebe con otros filtros.");
    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(limpiar).toHaveBeenCalledTimes(1);
  });

  it("acepta una acción ya armada", () => {
    render(<EmptyState titulo="Sin vehículos" accion={<a href="/flota">Ir a Flota</a>} />);
    expect(screen.getByRole("link", { name: "Ir a Flota" })).toBeInTheDocument();
  });
});
