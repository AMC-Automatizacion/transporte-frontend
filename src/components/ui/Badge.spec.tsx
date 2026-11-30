/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Badge.spec.tsx
 * Responsabilidad: Verificar el badge: variantes del DS, nombres heredados y barra azul.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import Badge from "./Badge.tsx";

describe("Badge", () => {
  it.each([
    ["success", "badge-success"],
    ["warning", "badge-warning"],
    ["info", "badge-info"],
    ["error", "badge-error"],
    ["primary", "badge-primary"],
    ["outline", "badge-outline"],
    ["ghost", "badge-ghost"],
    ["exito", "badge-success"],
    ["aviso", "badge-warning"],
    ["neutro", "badge-ghost"],
    ["suave", "badge-outline"],
  ] as const)("la variante %s es %s", (variante, clase) => {
    render(<Badge variante={variante}>Etiqueta</Badge>);
    expect(screen.getByText("Etiqueta")).toHaveClass("badge", clase);
  });

  it("sobre una barra azul toma el aspecto de la barra", () => {
    render(
      <BarraOscuraContexto.Provider value>
        <Badge variante="success">Activa</Badge>
      </BarraOscuraContexto.Provider>,
    );
    expect(screen.getByText("Activa")).toHaveClass("app-insignia-barra");
  });

  it("con onClick es un chip de filtro: botón con aria-pressed y su nombre", () => {
    const alPulsar = vi.fn();
    render(
      <Badge variante="warning" onClick={alPulsar} presionado aria-label="Quitar el filtro «Sin fechas»: 3">
        Sin fechas 3
      </Badge>,
    );
    const chip = screen.getByRole("button", { name: "Quitar el filtro «Sin fechas»: 3" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip).toHaveClass("badge", "badge-warning");
    fireEvent.click(chip);
    expect(alPulsar).toHaveBeenCalledTimes(1);
  });

  it("sin onClick sigue siendo una etiqueta, no un botón", () => {
    render(<Badge variante="info">Nueva</Badge>);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
