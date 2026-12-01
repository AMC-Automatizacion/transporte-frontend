/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ChipPlazo.spec.tsx
 * Responsabilidad: Verificar el chip de plazo: estado, texto y atributos que pasan al chip.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ChipPlazo from "./ChipPlazo.tsx";

describe("ChipPlazo", () => {
  it.each([
    ["abierto", "ds-plazo-abierto"],
    ["cerrado", "ds-plazo-cerrado"],
  ] as const)("%s lleva su clase", (estado, clase) => {
    render(<ChipPlazo estado={estado} texto="Texto del plazo" />);
    expect(screen.getByText("Texto del plazo")).toHaveClass("ds-plazo", clase);
  });

  it("por cerrar es el tono base y pasa rol y datos al chip", () => {
    render(
      <ChipPlazo estado="porCerrar" role="status" data-chip-ventana="por-abrir">
        Cierra 1:49 PM · quedan 28 min
      </ChipPlazo>,
    );
    const chip = screen.getByRole("status");
    expect(chip).toHaveTextContent("Cierra 1:49 PM · quedan 28 min");
    expect(chip).toHaveAttribute("data-chip-ventana", "por-abrir");
    expect(chip).toHaveAttribute("data-plazo", "porCerrar");
  });
});
