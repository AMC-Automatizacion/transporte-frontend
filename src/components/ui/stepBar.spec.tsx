/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: stepBar.spec.tsx
 * Responsabilidad: Fijar las decisiones de `StepBar`: pasos hechos con ✓ y el actual marcado, «Falta: …»
 *   en texto, la acción principal apagada con el motivo hasta completar y los pasos que llevan a su
 *   bloque.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import StepBar from "./StepBar.tsx";

describe("StepBar", () => {
  it("con algo pendiente: el actual marcado, «Falta: …» y la acción apagada con el motivo", async () => {
    const irPersonal = vi.fn();
    const enviar = vi.fn();
    render(
      <StepBar
        pasos={[
          { id: "h", etiqueta: "Horario", completo: true },
          { id: "p", etiqueta: "Personal", completo: true, onIr: irPersonal },
          { id: "t", etiqueta: "Transporte", completo: false },
        ]}
        falta="punto de encuentro"
        onCancelar={vi.fn()}
        principal={{ texto: "Enviar a aprobación", onClick: enviar }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Falta: punto de encuentro");
    expect(screen.getByText("Transporte").closest("[aria-current]")).toHaveAttribute("aria-current", "step");
    const principal = screen.getByRole("button", { name: "Enviar a aprobación" });
    expect(principal).toHaveAttribute("aria-disabled", "true");
    expect(principal).toHaveAttribute("title", "Falta: punto de encuentro");
    await userEvent.click(principal);
    expect(enviar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /Personal/ }));
    expect(irPersonal).toHaveBeenCalledTimes(1);
  });

  it("completo: la acción se habilita", async () => {
    const enviar = vi.fn();
    render(
      <StepBar
        pasos={[{ id: "h", etiqueta: "Horario", completo: true }]}
        principal={{ texto: "Registrar", onClick: enviar }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Registrar" }));
    expect(enviar).toHaveBeenCalledTimes(1);
  });
});
