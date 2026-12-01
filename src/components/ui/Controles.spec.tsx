/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Controles.spec.tsx
 * Responsabilidad: Verificar Input, Select y Textarea: error en borde y aria-invalid, nativos intactos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Input from "./Input.tsx";
import Select from "./Select.tsx";
import Textarea from "./Textarea.tsx";

describe("Input, Select y Textarea", () => {
  it("con error marcan el borde y aria-invalid", () => {
    render(
      <>
        <Input aria-label="Lugar" error />
        <Select aria-label="Zonal" error>
          <option>Centro</option>
        </Select>
        <Textarea aria-label="Observaciones" error />
      </>,
    );
    expect(screen.getByLabelText("Lugar")).toHaveClass("input", "input-error");
    expect(screen.getByLabelText("Zonal")).toHaveClass("select", "select-error");
    expect(screen.getByLabelText("Observaciones")).toHaveClass("textarea", "textarea-error");
    for (const nombre of ["Lugar", "Zonal", "Observaciones"]) {
      expect(screen.getByLabelText(nombre)).toHaveAttribute("aria-invalid", "true");
    }
  });

  it("sin error no anuncian invalidez y conservan sus atributos nativos", () => {
    render(<Input aria-label="Lugar" placeholder="Ej. Parque El Ejido" disabled />);
    const control = screen.getByLabelText("Lugar");
    expect(control).not.toHaveAttribute("aria-invalid");
    expect(control).toBeDisabled();
    expect(control).toHaveAttribute("placeholder", "Ej. Parque El Ejido");
  });
});
