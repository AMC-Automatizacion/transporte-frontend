/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ModalButton.spec.tsx
 * Responsabilidad: Verificar el botón del pie de modal: color por acción y apagado con motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ModalButton from "./ModalButton.tsx";

describe("ModalButton", () => {
  it.each(["cancelar", "guardar", "firmar", "eliminar", "secundario"] as const)(
    "la acción %s lleva su clase",
    (accion) => {
      render(<ModalButton accion={accion}>Acción</ModalButton>);
      expect(screen.getByRole("button", { name: "Acción" })).toHaveClass(
        "ds-btn-modal",
        `ds-btn-modal-${accion}`,
      );
    },
  );

  it("apagado: no envía y dice el motivo", () => {
    const alEnviar = vi.fn((evento: { preventDefault: () => void }) => evento.preventDefault());
    render(
      <form onSubmit={alEnviar}>
        <ModalButton accion="guardar" type="submit" motivoDeshabilitado="Falta el motivo">
          Guardar
        </ModalButton>
      </form>,
    );
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", "Falta el motivo");
    fireEvent.click(boton);
    expect(alEnviar).not.toHaveBeenCalled();
  });
});
