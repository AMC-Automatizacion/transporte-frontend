/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: bulkBar.spec.tsx
 * Responsabilidad: Fijar que la barra de lote solo aparece con selección, dice cuántas hay y
 *                  «Quitar selección» avisa a quien la usa.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import BulkBar from "./BulkBar.tsx";

describe("BulkBar", () => {
  it("sin selección no se pinta", () => {
    const { container } = render(<BulkBar cantidad={0} onQuitarSeleccion={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("dice cuántas hay, muestra sus acciones y «Quitar selección» avisa", async () => {
    const usuario = userEvent.setup();
    const quitar = vi.fn();
    render(
      <BulkBar cantidad={2} onQuitarSeleccion={quitar}>
        <button type="button">Marcar «Sale»</button>
      </BulkBar>,
    );
    const barra = screen.getByRole("region", { name: "Acciones en lote" });
    expect(barra).toHaveTextContent("2 seleccionados");
    expect(screen.getByRole("button", { name: "Marcar «Sale»" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Quitar selección" }));
    expect(quitar).toHaveBeenCalledTimes(1);
  });
});
