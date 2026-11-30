/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: SegmentedControl.spec.tsx
 * Responsabilidad: Verificar el segmentado: grupo con nombre, opción elegida, apagada con motivo y error.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SegmentedControl from "./SegmentedControl.tsx";

const OPCIONES = [
  { valor: "SALE", nombre: "Sale" },
  { valor: "NO_SALE", nombre: "No sale" },
  { valor: "TALLER", nombre: "Taller", motivoDeshabilitado: "Requiere el permiso de mantenimiento" },
];

describe("SegmentedControl", () => {
  it("marca la elegida y elige con un clic", () => {
    const alCambiar = vi.fn();
    render(
      <SegmentedControl id="s" etiqueta="Estado" opciones={OPCIONES} valor="SALE" onCambiar={alCambiar} />,
    );
    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sale" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "No sale" }));
    expect(alCambiar).toHaveBeenCalledWith("NO_SALE");
  });

  it("la apagada sigue enfocable, dice su motivo y no elige", () => {
    const alCambiar = vi.fn();
    render(
      <SegmentedControl id="s" etiqueta="Estado" opciones={OPCIONES} valor="" onCambiar={alCambiar} />,
    );
    const taller = screen.getByRole("button", { name: "Taller" });
    expect(taller).toHaveAttribute("aria-disabled", "true");
    expect(taller).toHaveAttribute("title", "Requiere el permiso de mantenimiento");
    fireEvent.click(taller);
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it("el error se anuncia y describe las opciones", () => {
    render(
      <SegmentedControl
        id="s"
        etiqueta="Estado"
        opciones={OPCIONES}
        valor=""
        onCambiar={vi.fn()}
        error="Elija un estado"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Elija un estado");
    expect(screen.getByRole("button", { name: "Sale" })).toHaveAccessibleDescription("Elija un estado");
  });
});
