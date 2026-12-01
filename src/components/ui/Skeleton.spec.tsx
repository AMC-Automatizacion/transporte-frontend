/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Skeleton.spec.tsx
 * Responsabilidad: Verificar la carga: filas × columnas de barras y un solo aviso «Cargando…».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Skeleton from "./Skeleton.tsx";

describe("Skeleton", () => {
  it("pinta filas × columnas y se anuncia una vez", () => {
    const { container } = render(<Skeleton filas={3} columnas={2} />);
    expect(container.querySelectorAll("[data-skeleton]")).toHaveLength(6);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Cargando…")).toHaveClass("sr-only");
    expect(screen.getByRole("status")).toHaveClass("grid-cols-2");
  });
});
