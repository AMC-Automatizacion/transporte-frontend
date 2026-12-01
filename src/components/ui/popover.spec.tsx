/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: popover.spec.tsx
 * Responsabilidad: Fijar las decisiones de `Popover`: diálogo nombrado por su título, el foco entra al
 *   abrir, Escape y el clic afuera cierran, y el foco vuelve al ancla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";

import { BotonCapa } from "./Modal.tsx";
import Popover from "./Popover.tsx";

const Prueba = () => {
  const ancla = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button ref={ancla} type="button" onClick={() => setAbierto(true)}>
        🕘 08H00–16H30
      </button>
      <p>afuera</p>
      <Popover
        ancla={ancla}
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        kicker="Horario"
        titulo="Editar horario"
        pie={
          <>
            <BotonCapa accion="cancelar" onClick={() => setAbierto(false)}>
              Cancelar
            </BotonCapa>
            <BotonCapa accion="guardar">Aplicar</BotonCapa>
          </>
        }
      >
        <input aria-label="Inicio" />
      </Popover>
    </>
  );
};

describe("Popover", () => {
  it("abre como diálogo con el foco en su primer campo; Escape cierra y devuelve el foco", async () => {
    render(<Prueba />);
    await userEvent.click(screen.getByRole("button", { name: "🕘 08H00–16H30" }));
    const dialogo = screen.getByRole("dialog", { name: "Editar horario" });
    expect(dialogo).toHaveClass("ds-popover");
    expect(screen.getByLabelText("Inicio")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "🕘 08H00–16H30" })).toHaveFocus();
  });

  it("el clic afuera cierra", async () => {
    render(<Prueba />);
    await userEvent.click(screen.getByRole("button", { name: "🕘 08H00–16H30" }));
    fireEvent.mouseDown(screen.getByText("afuera"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
