/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: pagination.spec.tsx
 * Responsabilidad: Fijar las decisiones del paginador (D4): el texto «Mostrando», los extremos
 *                  apagados, la página escrita, el tamaño que vuelve a la 1 y cuándo se ocultan
 *                  los controles.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import Pagination from "./Pagination.tsx";

/** El paginador con su estado, como lo usa una pantalla. */
const ConEstado = ({ total, inicial = 0 }: { total: number; inicial?: number }) => {
  const [pagina, setPagina] = useState(inicial);
  const [tamano, setTamano] = useState(10);
  return (
    <Pagination
      pagina={pagina}
      tamano={tamano}
      total={total}
      onPagina={setPagina}
      onTamano={setTamano}
      etiqueta="vehículos"
    />
  );
};

describe("Pagination", () => {
  it("dice qué filas se ven y apaga los extremos en la primera página", () => {
    render(<ConEstado total={23} />);
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent(
      "Mostrando 1–10 de 23 vehículos",
    );
    expect(screen.getByRole("button", { name: "Primera página" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Página anterior" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Página siguiente" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("‹ › y « » cambian de página; en la última se apagan los de avanzar", async () => {
    const usuario = userEvent.setup();
    render(<ConEstado total={23} />);
    await usuario.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(screen.getByLabelText("Página")).toHaveValue(2);
    await usuario.click(screen.getByRole("button", { name: "Última página" }));
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("Mostrando 21–23 de 23");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
  });

  it("la página escrita se aplica si es válida; fuera de rango vuelve a la actual al salir", async () => {
    const usuario = userEvent.setup();
    render(<ConEstado total={23} />);
    const campo = screen.getByLabelText("Página");
    await usuario.clear(campo);
    await usuario.type(campo, "3");
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("Mostrando 21–23");

    await usuario.clear(campo);
    await usuario.type(campo, "9");
    await usuario.tab();
    expect(campo).toHaveValue(3);
  });

  it("cambiar el tamaño vuelve a la página 1", async () => {
    const usuario = userEvent.setup();
    render(<ConEstado total={60} inicial={2} />);
    await usuario.selectOptions(screen.getByLabelText("Filas por página"), "25");
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("Mostrando 1–25 de 60");
  });

  it("con una sola página sale completo, con « ‹ › » deshabilitados (ajustes 2026-11-27)", () => {
    render(<Pagination pagina={0} tamano={10} total={7} onPagina={vi.fn()} onTamano={vi.fn()} />);
    for (const nombre of ["Primera página", "Página anterior", "Página siguiente", "Última página"]) {
      expect(screen.getByRole("button", { name: nombre })).toHaveAttribute("aria-disabled", "true");
    }
    expect(screen.getByLabelText("Página")).toHaveValue(1);
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("de 1");
    expect(screen.getByLabelText("Filas por página")).toHaveValue("10");
  });

  it("`sinTamano` quita el selector aunque haya varias páginas", () => {
    render(<Pagination pagina={0} tamano={3} total={6} onPagina={vi.fn()} onTamano={vi.fn()} sinTamano />);
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Filas por página")).toBeNull();
  });

  it("sin registros dice «Sin resultados», o nada con `ocultarSinRegistros`", () => {
    const { rerender, container } = render(<Pagination pagina={0} tamano={10} total={0} onPagina={vi.fn()} />);
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    rerender(<Pagination pagina={0} tamano={10} total={0} onPagina={vi.fn()} ocultarSinRegistros />);
    expect(container).toBeEmptyDOMElement();
  });
});
