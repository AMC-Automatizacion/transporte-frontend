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
import { afterEach, describe, expect, it, vi } from "vitest";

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

describe("RowActions conTexto (2026-12-02, acciones con texto en Flota)", () => {
  const acciones = [
    { icono: "editar" as const, etiqueta: "Editar", nombreAccesible: "Editar PBA-1235", onClick: vi.fn() },
    {
      icono: "eliminar" as const,
      etiqueta: "Eliminar",
      nombreAccesible: "Eliminar PBA-1235",
      peligro: true,
      motivo: "No se puede eliminar: tiene 1 traslado. Use «Dar de baja».",
      onClick: vi.fn(),
    },
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** La ventana mide `ancho` px: `matchMedia` responde a «(min-width: N px)». */
  const ventanaDe = (ancho: number) =>
    vi.stubGlobal(
      "matchMedia",
      (consulta: string) => ({
        matches: ancho >= Number(/\d+/.exec(consulta)?.[0] ?? 0),
        media: consulta,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    );

  it("a 1920 px cada botón lleva su rótulo, en una fila; el apagado dice su motivo", () => {
    ventanaDe(1920);
    const { container } = render(<RowActions acciones={acciones} conTexto />);
    expect(container.firstChild).toHaveClass("ds-acciones-linea");
    expect(screen.getByRole("button", { name: "Editar PBA-1235" })).toHaveTextContent("Editar");
    const eliminar = screen.getByRole("button", { name: "Eliminar PBA-1235" });
    expect(eliminar).toHaveTextContent("Eliminar");
    expect(eliminar).toHaveAccessibleDescription("No se puede eliminar: tiene 1 traslado. Use «Dar de baja».");
  });

  it("bajo 1366 px vuelven a iconos con tooltip, también en fila", () => {
    ventanaDe(1280);
    const { container } = render(<RowActions acciones={acciones} conTexto />);
    expect(container.firstChild).toHaveClass("ds-acciones-linea");
    const editar = screen.getByRole("button", { name: "Editar PBA-1235" });
    expect(editar).toHaveTextContent("");
    expect(editar).toHaveAccessibleDescription("Editar");
  });
});
