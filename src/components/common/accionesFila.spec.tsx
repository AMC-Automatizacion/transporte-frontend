/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Acciones de fila
 * Archivo: accionesFila.spec.tsx
 * Responsabilidad: Verificar los dos modos de las acciones de fila: el «⋮» de siempre y los botones
 *                  visibles, con la baja solo para lo activo y la reactivación solo para lo de baja.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-15
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import AccionesFila from "./AccionesFila.tsx";

const props = (activo: boolean) => ({
  nombre: "PBA-1235",
  activo,
  procesando: false,
  onEditar: vi.fn(),
  onDarDeBaja: vi.fn(),
  onReactivar: vi.fn(),
});

describe("AccionesFila", () => {
  it("por omisión, Editar visible y la baja dentro del «⋮»", async () => {
    const usuario = userEvent.setup();
    const acciones = props(true);
    render(<AccionesFila {...acciones} />);
    expect(screen.queryByRole("button", { name: "Dar de baja PBA-1235" })).toBeNull();
    await usuario.click(screen.getByTitle("Más acciones de PBA-1235"));
    await usuario.click(screen.getByRole("button", { name: "Dar de baja" }));
    expect(acciones.onDarDeBaja).toHaveBeenCalledTimes(1);
  });

  it("modo botones: activo ofrece Editar y Dar de baja, en rojo y sin partir el rótulo", async () => {
    const usuario = userEvent.setup();
    const acciones = props(true);
    render(<AccionesFila {...acciones} modo="botones" />);
    const baja = screen.getByRole("button", { name: "Dar de baja PBA-1235" });
    expect(baja).toHaveClass("btn-sm", "btn-outline", "btn-error", "whitespace-nowrap", "text-[0.8125rem]");
    expect(screen.getByRole("button", { name: "Editar PBA-1235" })).toHaveClass("btn-outline");
    expect(screen.queryByRole("button", { name: "Reactivar PBA-1235" })).toBeNull();
    expect(screen.queryByTitle("Más acciones de PBA-1235")).toBeNull();
    await usuario.click(baja);
    expect(acciones.onDarDeBaja).toHaveBeenCalledTimes(1);
  });

  it("modo botones: de baja ofrece Reactivar en verde, no la baja", async () => {
    const usuario = userEvent.setup();
    const acciones = props(false);
    render(<AccionesFila {...acciones} modo="botones" />);
    const reactivar = screen.getByRole("button", { name: "Reactivar PBA-1235" });
    expect(reactivar).toHaveClass("btn-success", "text-[var(--app-text-exito)]");
    expect(screen.queryByRole("button", { name: "Dar de baja PBA-1235" })).toBeNull();
    await usuario.click(reactivar);
    expect(acciones.onReactivar).toHaveBeenCalledTimes(1);
  });
});
