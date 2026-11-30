/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Combobox.spec.tsx
 * Responsabilidad: Verificar la lista desplegable con explicación: ARIA, teclado, opción apagada y medidas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import Combobox, { type OpcionCombobox } from "./Combobox.tsx";

type Id = "uno" | "dos" | "tres";

const OPCIONES: OpcionCombobox<Id>[] = [
  { valor: "uno", nombre: "Uno", descripcion: "La primera." },
  { valor: "dos", nombre: "Dos", descripcion: "La segunda.", marca: "(sugerido)" },
  { valor: "tres", nombre: "Tres", descripcion: "La tercera.", motivoApagada: "No permitido" },
];

const Prueba = ({ onCambiar = vi.fn() }: { onCambiar?: (valor: Id) => void }) => {
  const [valor, setValor] = useState<Id>("uno");
  return (
    <>
      <span id="rotulo">Número</span>
      <Combobox<Id>
        opciones={OPCIONES}
        valor={valor}
        onCambiar={(nuevo) => {
          setValor(nuevo);
          onCambiar(nuevo);
        }}
        idEtiqueta="rotulo"
        obligatorio
        anchoMinimoLista={200}
        anchoMaximoExplicacion={300}
        className="min-w-56"
      />
    </>
  );
};

const combo = () => screen.getByRole("combobox", { name: "Número" });
const explicacion = () => document.querySelector<HTMLElement>("[data-explicacion-opcion]");

describe("Combobox", () => {
  it("abre un listbox con una opción por valor, cada una descrita, y medidas propias", async () => {
    render(<Prueba />);
    expect(combo()).toHaveAttribute("aria-required", "true");
    expect(combo()).toHaveClass("select", "min-w-56");

    await userEvent.click(combo());
    const lista = screen.getByRole("listbox");
    expect(lista.style.minWidth).toBe("200px");
    const opciones = screen.getAllByRole("option");
    expect(opciones).toHaveLength(3);
    expect(opciones[0]).toHaveAccessibleDescription("La primera.");
    expect(opciones[1]).toHaveTextContent("(sugerido)");
    expect(explicacion()?.style.maxWidth).toBe("300px");
  });

  it("↓ recorre, la activa se anuncia y se explica al lado; Enter elige y cierra", async () => {
    const onCambiar = vi.fn();
    render(<Prueba onCambiar={onCambiar} />);
    combo().focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    const activa = document.getElementById(combo().getAttribute("aria-activedescendant") ?? "");
    expect(activa).toHaveTextContent("Dos");
    expect(explicacion()).toHaveTextContent("La segunda.");
    await userEvent.keyboard("{Enter}");
    expect(onCambiar).toHaveBeenCalledWith("dos");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
  });

  it("la opción apagada dice su motivo y no se elige; Escape cierra sin cambiar", async () => {
    const onCambiar = vi.fn();
    render(<Prueba onCambiar={onCambiar} />);
    await userEvent.click(combo());
    const apagada = screen.getByRole("option", { name: /^Tres/ });
    expect(apagada).toHaveAttribute("aria-disabled", "true");
    expect(apagada).toHaveTextContent("No permitido");
    await userEvent.click(apagada);
    expect(onCambiar).not.toHaveBeenCalled();

    combo().focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
