/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Seleccion.spec.tsx
 * Responsabilidad: Verificar Checkbox, Radio y Toggle: la fila marca, el interruptor es switch y el apagado da su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Checkbox from "./Checkbox.tsx";
import Radio from "./Radio.tsx";
import Toggle from "./Toggle.tsx";

describe("Checkbox, Radio y Toggle", () => {
  it("el texto de la fila marca la casilla", async () => {
    const alCambiar = vi.fn();
    render(<Checkbox etiqueta="Requiere transporte" checked={false} onChange={alCambiar} />);
    await userEvent.click(screen.getByText("Requiere transporte"));
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  it("las opciones de un grupo se excluyen", async () => {
    render(
      <>
        <Radio etiqueta="Completo" name="tipo" defaultChecked />
        <Radio etiqueta="Solo traslado" name="tipo" />
      </>,
    );
    await userEvent.click(screen.getByLabelText("Solo traslado"));
    expect(screen.getByLabelText("Completo")).not.toBeChecked();
    expect(screen.getByLabelText("Solo traslado")).toBeChecked();
  });

  it("el interruptor es un switch y Espacio lo alterna", async () => {
    const alCambiar = vi.fn();
    render(<Toggle etiqueta="Notificar" checked onChange={alCambiar} />);
    const interruptor = screen.getByRole("switch", { name: "Notificar" });
    expect(interruptor).toBeChecked();
    interruptor.focus();
    await userEvent.keyboard(" ");
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  it("apagado con motivo: deshabilitado y el motivo describe la fila", () => {
    render(<Toggle etiqueta="Patrulla" motivoDeshabilitado="Solo el administrador" />);
    expect(screen.getByRole("switch", { name: "Patrulla" })).toBeDisabled();
    expect(screen.getByText("Solo el administrador")).toHaveClass("sr-only");
  });
});
