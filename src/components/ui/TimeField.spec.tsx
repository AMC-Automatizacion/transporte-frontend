/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: TimeField.spec.tsx
 * Responsabilidad: Verificar el campo de hora: guarda «HH:mm» y muestra la hora en 12 h debajo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import TimeField from "./TimeField.tsx";

describe("TimeField", () => {
  it("muestra la hora válida en 12 h y entrega «HH:mm»", () => {
    const alCambiar = vi.fn();
    render(<TimeField etiqueta="Hora" valor="13:49" onCambio={alCambiar} />);
    expect(screen.getByText("1:49 PM")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Hora"), { target: { value: "0830" } });
    expect(alCambiar).toHaveBeenCalledWith("08:30");
  });

  it("sin hora válida no muestra nada debajo; con lista ofrece :00 y :30", () => {
    const { container } = render(
      <TimeField aria-label="Inicio" valor="14" onCambio={vi.fn()} lista />,
    );
    expect(container.querySelector(".ds-hora-12")).toBeNull();
    const opciones = [...container.querySelectorAll("datalist option")].map(
      (opcion) => (opcion as HTMLOptionElement).value,
    );
    expect(opciones).toContain("14:00");
    expect(opciones).toContain("14:30");
    expect(opciones).toHaveLength(48);
  });

  it("con tecleoLibre entrega lo escrito tal cual y usa la lista de la pantalla", () => {
    const alCambiar = vi.fn();
    const { container } = render(
      <>
        <datalist id="horas-compartidas">
          <option value="08:00" />
        </datalist>
        <TimeField
          aria-label="Inicio"
          valor="08:00"
          onCambio={alCambiar}
          tecleoLibre
          idLista="horas-compartidas"
          compacto
          sinHora12
        />
      </>,
    );
    const control = screen.getByLabelText("Inicio");
    expect(control).not.toHaveAttribute("maxLength");
    expect(control).toHaveAttribute("list", "horas-compartidas");
    expect(control).toHaveClass("input-sm");
    expect(container.querySelectorAll("datalist")).toHaveLength(1);
    expect(container.querySelector(".ds-hora-12")).toBeNull();
    fireEvent.change(control, { target: { value: "8:3" } });
    expect(alCambiar).toHaveBeenCalledWith("8:3");
  });

  it("con error lo marca y lo dice", () => {
    render(<TimeField etiqueta="Fin" valor="25:00" onCambio={vi.fn()} error="Hora inválida" />);
    const control = screen.getByLabelText("Fin");
    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAccessibleDescription("Hora inválida");
  });
});
