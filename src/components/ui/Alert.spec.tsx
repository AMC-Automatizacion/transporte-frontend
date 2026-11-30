/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Alert.spec.tsx
 * Responsabilidad: Verificar la alerta: familia sólida, rol por gravedad, nombres heredados y acción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Alert from "./Alert.tsx";

describe("Alert", () => {
  it("el error interrumpe (alert); el resto, status", () => {
    const { unmount } = render(<Alert variante="error">No se pudo generar la matriz.</Alert>);
    expect(screen.getByRole("alert")).toHaveClass("ds-alerta", "ds-alerta-error");
    unmount();
    render(<Alert variante="info">DMQ se resuelve con la zonal del punto.</Alert>);
    expect(screen.getByRole("status")).toHaveClass("ds-alerta-info");
  });

  it("los nombres heredados caen en su familia y data-variante conserva el que llegó", () => {
    render(
      <Alert variante="advertencia" rol="alert">
        Falta 00:12 para cerrar.
      </Alert>,
    );
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveClass("ds-alerta-warning");
    expect(alerta).toHaveAttribute("data-variante", "advertencia");
  });

  it("la acción { texto, onClick } es su botón", () => {
    const corregir = vi.fn();
    render(
      <Alert variante="warning" titulo="2 conductores" accion={{ texto: "Corregir descansos", onClick: corregir }}>
        trabajan más de 6 días seguidos.
      </Alert>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Corregir descansos" }));
    expect(corregir).toHaveBeenCalledTimes(1);
  });
});
