/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · estructura
 * Archivo: headerPage.spec.tsx
 * Responsabilidad: Fijar las piezas de `HeaderPage`
 *                  como antetítulo y el contexto como acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HeaderPage from "./HeaderPage.tsx";

describe("HeaderPage", () => {
  it("pinta antetítulo, título como h1, subtítulo, chips y acciones", () => {
    render(
      <HeaderPage
        kicker="Operativos"
        titulo="Registro de operativo"
        subtitulo="Complete los datos."
        perfil="Dirección"
        chips={<span>25/11/2026</span>}
        acciones={<button type="button">Nuevo</button>}
      />,
    );
    expect(screen.getByText("Operativos")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Registro de operativo" })).toBeInTheDocument();
    expect(screen.getByText("Complete los datos.")).toBeInTheDocument();
    expect(screen.getByText("Perfil: Dirección")).toBeInTheDocument();
    expect(screen.getByText("25/11/2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo" })).toBeInTheDocument();
  });

});
