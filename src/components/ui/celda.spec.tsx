/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · tablas completas
 * Archivo: celda.spec.tsx
 * Responsabilidad: Fijar las partes de las celdas: id en mono, línea secundaria con su rótulo,
 *                  horario en dos líneas fijas, persona con su cargo, cifras tabulares y el punto
 *                  del formulario. Nada se recorta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CeldaHorario, CeldaId, CeldaNumero, CeldaPersona, LineaSecundaria, PuntoDeColor } from "./Celda.tsx";

describe("Celda", () => {
  it("CeldaId: monoespaciada en una línea", () => {
    render(<CeldaId>OCPMO-001-27-NOV-2026</CeldaId>);
    expect(screen.getByText("OCPMO-001-27-NOV-2026")).toHaveClass("ds-celda-id");
  });

  it("LineaSecundaria: 12,5 px muted, con su rótulo («Tel.»)", () => {
    render(<LineaSecundaria rotulo="Tel.">0989801469</LineaSecundaria>);
    const linea = screen.getByText("0989801469");
    expect(linea).toHaveClass("ds-celda-sub");
    expect(screen.getByText("Tel.")).toHaveClass("ds-celda-rotulo");
  });

  it("CeldaHorario: «8:00 AM –» / «4:00 PM» en dos líneas fijas", () => {
    const { container } = render(<CeldaHorario horario="8:00 AM – 4:00 PM" />);
    expect(screen.getByText("8:00 AM –")).toHaveClass("block");
    expect(screen.getByText("4:00 PM")).toHaveClass("block");
    expect(container.firstChild).toHaveClass("ds-sin-salto");
  });

  it("CeldaHorario: sin raya, el texto tal cual", () => {
    render(<CeldaHorario horario="Todo el día" />);
    expect(screen.getByText("Todo el día")).toBeInTheDocument();
  });

  it("CeldaPersona: el nombre y, debajo, el cargo, sin recortes", () => {
    render(<CeldaPersona nombre="ABAD MOLINA VERONICA GABRIELA" cargo="Agente de control" />);
    expect(screen.getByText("ABAD MOLINA VERONICA GABRIELA")).toHaveClass("block");
    expect(screen.getByText("Agente de control")).toHaveClass("ds-celda-sub");
  });

  it("CeldaPersona: sin cargo, solo el nombre", () => {
    const { container } = render(<CeldaPersona nombre="ANA" cargo={null} />);
    expect(container.querySelector(".ds-celda-sub")).toBeNull();
  });

  it("CeldaNumero: cifras tabulares", () => {
    render(<CeldaNumero>0991234567</CeldaNumero>);
    expect(screen.getByText("0991234567")).toHaveClass("ds-celda-num");
  });

  it("PuntoDeColor: el color del servidor, oculto para lectores de pantalla", () => {
    const { container } = render(<PuntoDeColor color="#fce5cd" />);
    const punto = container.querySelector(".ds-celda-punto");
    expect(punto).toHaveAttribute("aria-hidden", "true");
    expect(punto).toHaveStyle({ backgroundColor: "#fce5cd" });
  });
});
