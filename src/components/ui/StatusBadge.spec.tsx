/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: StatusBadge.spec.tsx
 * Responsabilidad: Verificar que el estado lleva símbolo y palabra, y la variante del diccionario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import StatusBadge from "./StatusBadge.tsx";

describe("StatusBadge", () => {
  it("dice el estado en palabras, con su símbolo decorativo y su variante", () => {
    const { container } = render(<StatusBadge estado="Rechazado" />);
    const badge = screen.getByText("Rechazado").closest(".badge");
    expect(badge).toHaveClass("badge-error");
    expect(container.querySelector("[data-icono-estado]")).toHaveAttribute("aria-hidden", "true");
  });

  it("un estado nunca tiene aspecto de enlace", () => {
    render(<StatusBadge estado="Aprobado" />);
    const badge = screen.getByText("Aprobado").closest(".badge");
    expect(badge?.tagName).toBe("SPAN");
    expect(badge?.className).not.toMatch(/link|underline/);
  });
});
