/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: SearchSelect.spec.tsx
 * Responsabilidad: Verificar las decisiones del buscador único: la lista dependiente, el campo apagado
 *   sin padre, el valor que se limpia al quitar el padre y la búsqueda sin tildes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { valorDependienteVigente, type OpcionSearchSelect } from "../../utils/searchSelect.util.ts";
import SearchSelect from "./SearchSelect.tsx";

const PUNTOS: OpcionSearchSelect[] = [
  { clave: "10", texto: "TERMINAL QUITUMBE", grupo: "Zonal Quitumbe", padre: 1 },
  { clave: "20", texto: "PMO CHAQUIÑAN", grupo: "Zonal Calderón", padre: 2 },
];

const punto = (padres: number[], alCambiar = vi.fn()) =>
  render(
    <SearchSelect
      modo="single"
      id="punto"
      etiqueta="Puntos de encuentro"
      opciones={PUNTOS}
      valor=""
      onCambio={alCambiar}
      marcador="Buscar punto…"
      dependsOn={{ padres, marcadorSinPadre: "Elija primero una zonal" }}
    />,
  );

describe("SearchSelect", () => {
  it("sin zonal elegida, el punto se apaga y dice por qué", () => {
    punto([]);
    const campo = screen.getByRole("combobox");
    expect(campo).toBeDisabled();
    expect(campo).toHaveAttribute("placeholder", "Elija primero una zonal");
  });

  it("solo ofrece los puntos de las zonales elegidas", async () => {
    punto([2]);
    await userEvent.click(screen.getByRole("combobox"));
    expect(screen.getByRole("option", { name: "PMO CHAQUIÑAN" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "TERMINAL QUITUMBE" })).not.toBeInTheDocument();
  });

  it("busca sin tildes ni mayúsculas", async () => {
    const alCambiar = vi.fn();
    punto([1, 2], alCambiar);
    await userEvent.type(screen.getByRole("combobox"), "chaquinan");
    await userEvent.keyboard("{Enter}");
    expect(alCambiar).toHaveBeenCalledWith("20");
  });

  it("quitar la zonal limpia el punto que le pertenecía, y solo ese", () => {
    expect(valorDependienteVigente("20", PUNTOS, [1])).toBe("");
    expect(valorDependienteVigente("10", PUNTOS, [1])).toBe("10");
  });

  it("en modo múltiple, Retroceso con el campo vacío quita el último chip", async () => {
    const alCambiar = vi.fn();
    render(
      <SearchSelect
        modo="multi"
        id="zonales"
        etiqueta="Zonales"
        opciones={[
          { id: 1, nombre: "Zonal Quitumbe" },
          { id: 2, nombre: "Zonal Calderón" },
        ]}
        seleccionadas={[1, 2]}
        onCambio={alCambiar}
        etiquetaCorta={(zonal) => zonal.nombre}
        etiquetaLarga={(zonal) => zonal.nombre}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.keyboard("{Backspace}");
    expect(alCambiar).toHaveBeenCalledWith([1]);
  });
});
