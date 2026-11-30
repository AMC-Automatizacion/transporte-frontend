/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · carga del personal
 * Archivo: cargaRing.spec.tsx
 * Responsabilidad: Fijar el anillo de carga: el color del nivel, el índice con coma, el `title` y
 *                  cuánto se llena contra la cuota del puesto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CargaRing from "./CargaRing.tsx";
import { rellenoDeCarga } from "../../utils/cargaPersonal.util.ts";

describe("CargaRing", () => {
  it.each(["baja", "media", "alta"] as const)("lleva el color de carga %s", (nivel) => {
    render(<CargaRing indice={24.5} nivel={nivel} cuota={25.8} />);
    expect(screen.getByRole("img")).toHaveClass("ds-carga-ring", `ds-carga-ring-${nivel}`);
  });

  it("el índice con coma decimal en el centro y «Índice 24,5 · Carga media» en el title", () => {
    render(<CargaRing indice={24.5} nivel="media" cuota={25.8} />);
    const anillo = screen.getByRole("img", { name: "Índice 24,5 · Carga media" });
    expect(anillo).toHaveAttribute("title", "Índice 24,5 · Carga media");
    expect(anillo).toHaveTextContent("24,5");
  });

  it("46 px en el cajón (`lg`)", () => {
    render(<CargaRing indice={10} nivel="baja" tamano="lg" />);
    expect(screen.getByRole("img")).toHaveClass("ds-carga-ring-lg");
  });

  it("se llena contra el doble de la cuota: la cuota es medio anillo", () => {
    expect(rellenoDeCarga(10, 10)).toBe(50);
    expect(rellenoDeCarga(12, 10)).toBe(60);
    expect(rellenoDeCarga(40, 10)).toBe(100);
    expect(rellenoDeCarga(0, 10)).toBe(0);
    render(<CargaRing indice={10} nivel="media" cuota={10} />);
    expect(screen.getByRole("img").style.getPropertyValue("--relleno")).toBe("50%");
  });
});
