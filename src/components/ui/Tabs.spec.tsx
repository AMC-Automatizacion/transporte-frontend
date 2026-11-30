/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Tabs.spec.tsx
 * Responsabilidad: Verificar las pestañas: estado accesible, teclado de tablist y cuenta leída.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import Tabs from "./Tabs.tsx";

type Id = "vehiculos" | "garajes" | "historial";

const Prueba = () => {
  const [activa, setActiva] = useState<Id>("vehiculos");
  return (
    <Tabs<Id>
      etiqueta="Flota"
      activa={activa}
      onElegir={setActiva}
      pestanas={[
        { id: "vehiculos", titulo: "Vehículos", cuenta: 24, etiquetaCuenta: "activos" },
        { id: "garajes", titulo: "Garajes", marca: "Cambios sin guardar" },
        { id: "historial", titulo: "Historial" },
      ]}
    />
  );
};

type Area = "general" | "tecnico" | "instruccion";

const ConApagada = () => {
  const [activa, setActiva] = useState<Area>("general");
  return (
    <Tabs<Area>
      etiqueta="Personal por área"
      activa={activa}
      onElegir={setActiva}
      prefijoId="area-"
      sinPaneles
      pestanas={[
        { id: "general", titulo: "General (5)" },
        { id: "tecnico", titulo: "Técnico (3)", deshabilitada: true, motivo: "Sin cupo" },
        { id: "instruccion", titulo: "Instrucción (2)", marca: "Falta", marcaVisible: true },
      ]}
    />
  );
};

describe("Tabs", () => {
  it("la elegida es la única enfocable y controla su panel", () => {
    render(<Prueba />);
    const elegida = screen.getByRole("tab", { name: /Vehículos/ });
    expect(elegida).toHaveAttribute("aria-selected", "true");
    expect(elegida).toHaveAttribute("tabIndex", "0");
    expect(elegida).toHaveAttribute("aria-controls", "panel-vehiculos");
    expect(screen.getByRole("tab", { name: /Garajes/ })).toHaveAttribute("tabIndex", "-1");
    expect(screen.getByLabelText("24 activos")).toBeInTheDocument();
    expect(screen.getByText("Cambios sin guardar")).toHaveClass("sr-only");
  });

  it("← → recorren en círculo; Inicio y Fin van a los extremos", () => {
    render(<Prueba />);
    const primera = screen.getByRole("tab", { name: /Vehículos/ });
    const ultima = screen.getByRole("tab", { name: /Historial/ });
    fireEvent.keyDown(primera, { key: "ArrowLeft" });
    expect(ultima).toHaveAttribute("aria-selected", "true");
    expect(ultima).toHaveFocus();
    fireEvent.keyDown(ultima, { key: "Home" });
    expect(primera).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(primera, { key: "End" });
    expect(ultima).toHaveAttribute("aria-selected", "true");
  });

  it("la apagada dice su motivo, no se elige con el clic y las flechas la saltan", () => {
    render(<ConApagada />);
    const general = screen.getByRole("tab", { name: /^General/ });
    const tecnico = screen.getByRole("tab", { name: /^Técnico/ });
    const instruccion = screen.getByRole("tab", { name: /^Instrucción/ });
    expect(tecnico).toHaveAttribute("aria-disabled", "true");
    expect(tecnico).toHaveAccessibleDescription("Sin cupo");
    fireEvent.click(tecnico);
    expect(tecnico).toHaveAttribute("aria-selected", "false");
    fireEvent.keyDown(general, { key: "ArrowRight" });
    expect(instruccion).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(instruccion, { key: "ArrowLeft" });
    expect(general).toHaveAttribute("aria-selected", "true");
  });

  it("con prefijo y sin paneles: ids propios, sin aria-controls y la marca visible", () => {
    render(<ConApagada />);
    const general = screen.getByRole("tab", { name: /^General/ });
    expect(general).toHaveAttribute("id", "pestana-area-general");
    expect(general).not.toHaveAttribute("aria-controls");
    const instruccion = screen.getByRole("tab", { name: /^Instrucción/ });
    expect(instruccion).toHaveTextContent("Falta");
    expect(instruccion.querySelector(".sr-only")).toBeNull();
  });
});
