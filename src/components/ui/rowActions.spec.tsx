/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: rowActions.spec.tsx
 * Responsabilidad: Fijar las decisiones de `RowActions`: el nombre accesible con el registro, la
 *                  acción apagada que dice su motivo y no se ejecuta, y el «⋮» al final.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import RowActions from "./RowActions.tsx";

describe("RowActions", () => {
  it("sin texto, cada botón se nombra con el registro y su tooltip dice la acción", async () => {
    const usuario = userEvent.setup();
    const editar = vi.fn();
    render(
      <RowActions
        acciones={[{ icono: "editar", etiqueta: "Editar", nombreAccesible: "Editar PBA-1235", onClick: editar }]}
      />,
    );
    const boton = screen.getByRole("button", { name: "Editar PBA-1235" });
    expect(boton).toHaveTextContent("");
    expect(boton).toHaveAccessibleDescription("Editar");
    await usuario.click(boton);
    expect(editar).toHaveBeenCalledTimes(1);
  });

  it("apagada, dice su motivo y no se ejecuta", async () => {
    const usuario = userEvent.setup();
    const eliminar = vi.fn();
    render(
      <RowActions
        acciones={[
          {
            icono: "eliminar",
            etiqueta: "Eliminar",
            peligro: true,
            conTexto: true,
            motivo: "No se puede eliminar: asignado hoy",
            onClick: eliminar,
          },
        ]}
      />,
    );
    const boton = screen.getByRole("button", { name: "Eliminar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAccessibleDescription("No se puede eliminar: asignado hoy");
    await usuario.click(boton);
    expect(eliminar).not.toHaveBeenCalled();
  });

  it("`procesando` apaga todas y el menú va al final", () => {
    render(
      <RowActions
        procesando
        acciones={[
          { icono: "editar", etiqueta: "Editar", onClick: vi.fn() },
          { icono: "ver", etiqueta: "Ver", onClick: vi.fn() },
        ]}
        menu={<button type="button">Más</button>}
      />,
    );
    const botones = screen.getAllByRole("button");
    expect(botones.map((boton) => boton.getAttribute("aria-label") ?? boton.textContent)).toEqual([
      "Editar",
      "Ver",
      "Más",
    ]);
    expect(botones[0]).toHaveAttribute("aria-disabled", "true");
    expect(botones[1]).toHaveAttribute("aria-disabled", "true");
  });
});
