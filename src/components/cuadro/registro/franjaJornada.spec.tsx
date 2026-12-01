/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: franjaJornada.spec.tsx
 * Responsabilidad: Fijar lo que decide la franja de la jornada: el tono y la línea de cada fecha,
 *   que el bloqueo manda en la roja y qué fecha pide cada botón.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-registro-franja-jornada.md`.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import FranjaJornada from "./FranjaJornada.tsx";

const HOY = "2026-12-01";

const montar = (fecha: string, motivoBloqueo: string | null = null) => {
  const onCambiar = vi.fn();
  render(<FranjaJornada fecha={fecha} hoy={HOY} motivoBloqueo={motivoBloqueo} onCambiar={onCambiar} />);
  return { onCambiar, franja: document.querySelector("[data-franja-jornada]") as HTMLElement };
};

describe("FranjaJornada (2026-12-01)", () => {
  it("mañana: verde, «Mañana», la fecha en palabras y sin «Volver a mañana»", () => {
    const { franja } = montar("2026-12-02");
    expect(franja).toHaveAttribute("data-tono", "manana");
    expect(franja).toHaveTextContent("REGISTRANDO PARA LA JORNADA DEL");
    expect(franja).toHaveTextContent("Miércoles 2 de diciembre de 2026");
    expect(screen.getByText("Mañana")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Volver a mañana" })).toBeNull();
  });

  it("posterior: naranja con «En N días» y su línea", () => {
    const { franja } = montar("2026-12-04");
    expect(franja).toHaveAttribute("data-tono", "posterior");
    expect(screen.getByText("En 3 días")).toBeInTheDocument();
    expect(franja).toHaveTextContent("Planificación anticipada: no es la jornada de mañana.");
  });

  it("hoy o antes: rojo; si está bloqueada, la línea es el motivo del bloqueo", () => {
    const { franja } = montar("2026-11-30", "La ventana de carga está cerrada desde la 1:46 PM.");
    expect(franja).toHaveAttribute("data-tono", "pasada");
    expect(screen.getByText("Ayer")).toBeInTheDocument();
    expect(franja).toHaveTextContent("La ventana de carga está cerrada desde la 1:46 PM.");
  });

  it("hoy sin bloqueo: «Es la jornada de hoy, ya en curso.»", () => {
    const { franja } = montar(HOY);
    expect(screen.getByText("Hoy")).toBeInTheDocument();
    expect(franja).toHaveTextContent("Es la jornada de hoy, ya en curso.");
  });

  it("cada botón pide su fecha: el día anterior, el siguiente y mañana", async () => {
    const usuario = userEvent.setup();
    const { onCambiar } = montar("2026-12-05");
    await usuario.click(screen.getByRole("button", { name: "‹ Día anterior" }));
    await usuario.click(screen.getByRole("button", { name: "Día siguiente ›" }));
    await usuario.click(screen.getByRole("button", { name: "Volver a mañana" }));
    expect(onCambiar.mock.calls.map(([fecha]) => fecha)).toEqual(["2026-12-04", "2026-12-06", "2026-12-02"]);
  });
});
