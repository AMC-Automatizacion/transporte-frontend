/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: dropdown.spec.tsx
 * Responsabilidad: Fijar las decisiones de `Dropdown`: superficie del DS en un portal, foco en la
 *   primera opción, flechas y Escape que cierra y devuelve el foco al disparador.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import Dropdown from "./Dropdown.tsx";

const montar = () =>
  render(
    <Dropdown
      disparador={{ etiqueta: "Más acciones de PBA-1235" }}
      items={["Editar", "Dar de baja"]}
      renderItem={(opciones) =>
        opciones.map((opcion) => (
          <li key={opcion}>
            <button type="button">{opcion}</button>
          </li>
        ))
      }
    />,
  );

describe("Dropdown", () => {
  it("abre la superficie del DS con el foco en la primera opción y recorre con las flechas", async () => {
    montar();
    await userEvent.click(screen.getByRole("button", { name: "Más acciones de PBA-1235" }));
    const editar = screen.getByRole("button", { name: "Editar" });
    expect(editar).toHaveFocus();
    expect(editar.closest("ul")).toHaveClass("rounded-card", "shadow-pop");
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Dar de baja" })).toHaveFocus();
  });

  it("Escape cierra y devuelve el foco al disparador", async () => {
    montar();
    const disparador = screen.getByRole("button", { name: "Más acciones de PBA-1235" });
    await userEvent.click(disparador);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(disparador).toHaveFocus();
  });
});
