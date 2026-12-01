/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: toastContainer.spec.tsx
 * Responsabilidad: Fijar las decisiones de `ToastContainer`: lee el servicio `toast.*`, la familia en
 *   la tarjeta, el rol según la gravedad, 3 s (errores 5 s) y el ✕ que lo quita. La pausa, el tope de
 *   tres y «Ver» los fija `common/mensajes.spec.tsx`. No se monta aquí: la preparación común de las
 *   pruebas (`pruebas/configuracion.ts`) ya monta el único `MensajeHost`, que pinta este contenedor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DURACION_TOAST_ERROR_MS, DURACION_TOAST_MS, reiniciarMensajes, toast } from "../../utils/mensaje.ts";

afterEach(() => {
  act(() => reiniciarMensajes());
  vi.useRealTimers();
});

describe("ToastContainer", () => {
  it("pinta el aviso con su familia y el rol según la gravedad", () => {
    act(() => {
      toast.exito("Vehículo registrado");
      toast.error("No se pudo guardar");
    });
    expect(screen.getByRole("status")).toHaveAttribute("data-familia", "exito");
    expect(screen.getByRole("alert")).toHaveAttribute("data-familia", "error");
    expect(screen.getByRole("region", { name: "Avisos" })).toHaveClass("ds-toasts");
  });

  it("3 s los rutinarios y 5 s los de error", () => {
    vi.useFakeTimers();
    act(() => {
      toast.info("Matriz en proceso");
      toast.error("No se pudo guardar");
    });
    act(() => vi.advanceTimersByTime(DURACION_TOAST_MS));
    expect(screen.queryByText("Matriz en proceso")).toBeNull();
    expect(screen.getByText("No se pudo guardar")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(DURACION_TOAST_ERROR_MS - DURACION_TOAST_MS));
    expect(screen.queryByText("No se pudo guardar")).toBeNull();
  });

  it("el ✕ lo quita", async () => {
    act(() => {
      toast.exito("Reparto guardado");
    });
    await userEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(screen.queryByText("Reparto guardado")).toBeNull();
  });
});
