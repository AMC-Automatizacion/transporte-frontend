/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Tooltip.spec.tsx
 * Responsabilidad: Verificar el tooltip: describe al control, abre con el foco y cierra con Escape.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Tooltip, { RETRASO_TOOLTIP_MS } from "./Tooltip.tsx";

describe("Tooltip", () => {
  it("el texto describe al control aunque esté cerrado", () => {
    render(
      <Tooltip texto="Editar PBA-1235">
        <button type="button">✎</button>
      </Tooltip>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleDescription("Editar PBA-1235");
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
  });

  it("con el foco abre al instante con el aspecto del DS; Escape lo cierra", () => {
    render(
      <Tooltip texto="Editar">
        <button type="button">✎</button>
      </Tooltip>,
    );
    fireEvent.focus(screen.getByRole("button"));
    expect(screen.getByRole("tooltip", { hidden: true })).toHaveClass("ds-tooltip");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
  });

  it("con el ratón espera el retraso", () => {
    vi.useFakeTimers();
    try {
      render(
        <Tooltip texto="Editar">
          <button type="button">✎</button>
        </Tooltip>,
      );
      fireEvent.mouseEnter(screen.getByRole("button").parentElement as HTMLElement);
      act(() => {
        vi.advanceTimersByTime(RETRASO_TOOLTIP_MS - 1);
      });
      expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole("tooltip", { hidden: true })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sin texto, el control va solo", () => {
    render(
      <Tooltip texto={null}>
        <button type="button">Algo</button>
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Algo" })).not.toHaveAttribute("aria-describedby");
  });
});
