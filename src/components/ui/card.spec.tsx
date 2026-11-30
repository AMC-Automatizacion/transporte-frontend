/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: card.spec.tsx
 * Responsabilidad: Fijar las decisiones de `Card`: es una región con su título, la marca de
 *   obligatoria, el borde de lo que falta, la rejilla y la variante abierta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Card from "./Card.tsx";

describe("Card", () => {
  it("es una región nombrada por su título, con la marca de obligatoria y lo que falta", () => {
    render(
      <Card titulo="Resumen" obligatoria conFalta descripcion="Lo que se registrará">
        <p>x</p>
      </Card>,
    );
    const tarjeta = screen.getByRole("region", { name: "Resumen" });
    expect(tarjeta).toHaveClass("ds-card");
    expect(tarjeta).toHaveAttribute("data-con-falta", "true");
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Lo que se registrará")).toBeInTheDocument();
  });

  it("columna por omisión; con rejilla, dos columnas desde md", () => {
    const { rerender } = render(
      <Card titulo="S">
        <p>x</p>
      </Card>,
    );
    expect(screen.getByText("x").parentElement).not.toHaveClass("grid");
    rerender(
      <Card titulo="S" rejilla>
        <p>x</p>
      </Card>,
    );
    expect(screen.getByText("x").parentElement).toHaveClass("md:grid-cols-2");
  });

  it("abierta: un grupo con nombre, sin recuadro ni título visible", () => {
    render(
      <Card titulo="Control" abierta separada>
        <p>x</p>
      </Card>,
    );
    expect(screen.getByRole("group", { name: "Control" })).not.toHaveClass("ds-card");
    expect(screen.queryByRole("heading", { name: "Control" })).toBeNull();
  });
});
