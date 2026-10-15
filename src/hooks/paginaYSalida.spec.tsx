/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Paginado y cambios sin guardar
 * Archivo: paginaYSalida.spec.tsx
 * Responsabilidad: Verificar que la página local vuelve a la primera y salta a la fila resaltada,
 *                  y que salir con cambios sin guardar pregunta antes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-15
 */

import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAvisoAlSalir } from "./useAvisoAlSalir.ts";
import { usePaginaLocal } from "./usePaginaLocal.ts";

const filas = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1 }));

describe("usePaginaLocal", () => {
  it("de a 10, y vuelve a la primera página si cambia el número de filas", () => {
    const { result, rerender } = renderHook(
      ({ lista }) => usePaginaLocal(lista, null, (fila: { id: number }) => fila.id),
      { initialProps: { lista: filas(23) } },
    );
    expect(result.current.filas).toHaveLength(10);
    act(() => result.current.irA(2));
    expect(result.current.pagina).toBe(2);
    expect(result.current.filas).toHaveLength(3);

    rerender({ lista: filas(19) });
    expect(result.current.pagina).toBe(0);
  });

  it("salta a la página de la fila resaltada", () => {
    const lista = filas(23);
    const { result, rerender } = renderHook(
      ({ resaltado }) => usePaginaLocal(lista, resaltado, (fila) => fila.id),
      { initialProps: { resaltado: null as number | null } },
    );
    rerender({ resaltado: 15 });
    expect(result.current.pagina).toBe(1);
    expect(result.current.filas.map((fila) => fila.id)).toContain(15);
  });
});

const Pantalla = ({ cambios, alNavegar }: { cambios: boolean; alNavegar?: () => void }) => {
  useAvisoAlSalir(cambios);
  // Hace las veces del <Link> del router: navega en su propio clic.
  return (
    <a
      href="/otra"
      onClick={(evento) => {
        evento.preventDefault();
        alNavegar?.();
      }}
    >
      Ir a otra pantalla
    </a>
  );
};

describe("useAvisoAlSalir", () => {
  afterEach(() => vi.restoreAllMocks());

  it("con cambios, un enlace interno pregunta: si se cancela no navega; si se acepta, sí", async () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    const navegar = vi.fn();
    render(
      <Pantalla
        cambios
        alNavegar={navegar}
      />,
    );
    const enlace = screen.getByRole("link", { name: "Ir a otra pantalla" });

    await userEvent.click(enlace);
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(navegar).not.toHaveBeenCalled();

    confirmar.mockReturnValue(true);
    await userEvent.click(enlace);
    expect(navegar).toHaveBeenCalledTimes(1);
  });

  it("sin cambios no pregunta, y cerrar la pestaña tampoco avisa", async () => {
    const confirmar = vi.spyOn(window, "confirm");
    render(<Pantalla cambios={false} />);
    const evento = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(false);
    expect(confirmar).not.toHaveBeenCalled();
  });

  it("con cambios, cerrar o recargar la pestaña pide el aviso del navegador", () => {
    render(<Pantalla cambios />);
    const evento = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
  });
});
