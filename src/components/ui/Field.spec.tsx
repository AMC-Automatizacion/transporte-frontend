/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Field.spec.tsx
 * Responsabilidad: Verificar el campo: etiqueta enlazada, obligatorio, ayuda o error y vínculo del control.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Field from "./Field.tsx";
import Input from "./Input.tsx";

describe("Field", () => {
  it("enlaza la etiqueta, marca el obligatorio y lo dice al control", () => {
    render(
      <Field etiqueta="Lugar" obligatorio>
        <Input />
      </Field>,
    );
    const control = screen.getByLabelText(/Lugar/);
    expect(control).toHaveAttribute("aria-required", "true");
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("el error reemplaza a la ayuda y describe el control", () => {
    render(
      <Field etiqueta="Placa" ayuda="Formato AAA-0000" error="Formato AAA-0000 inválido">
        <Input />
      </Field>,
    );
    const control = screen.getByLabelText("Placa");
    expect(control).toHaveAttribute("aria-invalid", "true");
    expect(control).toHaveAccessibleDescription("Formato AAA-0000 inválido");
    expect(screen.queryByText("Formato AAA-0000")).not.toBeInTheDocument();
  });

  it("sin error, la ayuda describe el control", () => {
    render(
      <Field etiqueta="Placa" ayuda="Formato AAA-0000">
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText("Placa")).toHaveAccessibleDescription("Formato AAA-0000");
  });

  it("con vincular={false} no toca el control (los cajones que ya ponen sus aria-*)", () => {
    render(
      <Field etiqueta="Marca" htmlFor="marca" error="Requerido" vincular={false}>
        <input id="marca" />
      </Field>,
    );
    expect(screen.getByLabelText("Marca")).not.toHaveAttribute("aria-invalid");
    expect(document.getElementById("marca-error")).toHaveTextContent("Requerido");
  });
});
