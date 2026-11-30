/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ButtonLink.spec.tsx
 * Responsabilidad: Verificar que el enlace con aspecto de botón sigue siendo un enlace.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import ButtonLink from "./ButtonLink.tsx";

describe("ButtonLink", () => {
  it("navega con un enlace y toma las clases del botón", () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/home/cuadro/jornada" variante="primary" tamano="sm">
          Ver la Jornada del Día
        </ButtonLink>
      </MemoryRouter>,
    );
    const enlace = screen.getByRole("link", { name: "Ver la Jornada del Día" });
    expect(enlace).toHaveAttribute("href", "/home/cuadro/jornada");
    expect(enlace).toHaveClass("btn", "btn-primary", "btn-sm");
  });
});
