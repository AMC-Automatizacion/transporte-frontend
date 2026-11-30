/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: dataPanel.spec.tsx
 * Responsabilidad: Fijar las piezas de `DataPanel`: título como `<h2>`, contador, buscador que
 *                  avisa lo escrito, botones de la cabecera con el aspecto de barra, nota y pie.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useContext, type FC } from "react";
import { describe, expect, it, vi } from "vitest";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import DataPanel from "./DataPanel.tsx";

/** Dice si se pinta dentro de una barra azul. */
const SondaBarra: FC = () => <span>{useContext(BarraOscuraContexto) ? "en barra" : "fuera"}</span>;

describe("DataPanel", () => {
  it("pinta el título como encabezado de sección, el contador, la nota y el pie", () => {
    render(
      <DataPanel titulo="Listado de vehículos" contador={12} nota="Ayuda del panel" pie={<span>Pie</span>}>
        <p>Cuerpo</p>
      </DataPanel>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Listado de vehículos" })).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Ayuda del panel")).toBeInTheDocument();
    expect(screen.getByText("Pie")).toBeInTheDocument();
  });

  it("el buscador avisa lo escrito", async () => {
    const usuario = userEvent.setup();
    const cambiar = vi.fn();
    render(
      <DataPanel titulo="Vehículos" buscador={{ valor: "", onCambio: cambiar, placeholder: "Buscar placa…" }}>
        <p>Cuerpo</p>
      </DataPanel>,
    );
    await usuario.type(screen.getByRole("searchbox", { name: "Buscar placa…" }), "P");
    expect(cambiar).toHaveBeenCalledWith("P");
  });

  it("los botones de la cabecera se pintan en barra azul; el cuerpo, no", () => {
    render(
      <DataPanel titulo="Vehículos" acciones={<SondaBarra />}>
        <SondaBarra />
      </DataPanel>,
    );
    expect(screen.getByText("en barra")).toBeInTheDocument();
    expect(screen.getByText("fuera")).toBeInTheDocument();
  });

  it("con `cabecera` (pestañas) no pinta título", () => {
    render(
      <DataPanel cabecera={<div role="tablist" aria-label="Vistas" />}>
        <p>Cuerpo</p>
      </DataPanel>,
    );
    expect(screen.getByRole("tablist", { name: "Vistas" })).toBeInTheDocument();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
