/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: NumberStepper.spec.tsx
 * Responsabilidad: Verificar el contador: límites, flechas del teclado y lo escrito acotado al salir.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NumberStepper from "./NumberStepper.tsx";

describe("NumberStepper", () => {
  it("en el mínimo «Restar» se apaga y «Sumar» suma", () => {
    const alCambiar = vi.fn();
    render(<NumberStepper id="c" etiqueta="Cantidad" valor={1} maximo={5} onCambio={alCambiar} />);
    expect(screen.getByRole("button", { name: "Restar" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Sumar" }));
    expect(alCambiar).toHaveBeenCalledWith(2);
  });

  it("↑ suma y lo escrito fuera de rango se acota al salir", () => {
    const alCambiar = vi.fn();
    render(<NumberStepper id="c" etiqueta="Cantidad" valor={3} maximo={5} onCambio={alCambiar} />);
    const campo = screen.getByLabelText("Cantidad");
    fireEvent.keyDown(campo, { key: "ArrowUp" });
    expect(alCambiar).toHaveBeenLastCalledWith(4);
    fireEvent.change(campo, { target: { value: "80" } });
    fireEvent.blur(campo);
    expect(alCambiar).toHaveBeenLastCalledWith(5);
  });

  it("con etiquetas propias y soloBotones: la cifra se lee y no se escribe", () => {
    const alCambiar = vi.fn();
    render(
      <NumberStepper
        id="c"
        etiqueta="Cantidad de operativos de ANA"
        etiquetaRestar="Un operativo menos para ANA"
        etiquetaSumar="Un operativo más para ANA"
        valor={50}
        maximo={50}
        onCambio={alCambiar}
        soloBotones
      />,
    );
    expect(screen.getByLabelText("Cantidad de operativos de ANA")).toHaveTextContent("50");
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.getByRole("button", { name: "Un operativo más para ANA" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Un operativo menos para ANA" }));
    expect(alCambiar).toHaveBeenCalledWith(49);
  });
});
