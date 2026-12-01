/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: MultiSelect.spec.tsx
 * Responsabilidad: Verificar la selección múltiple: chips con su texto completo, teclado y quitar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import MultiSelect from "./MultiSelect.tsx";

type Persona = { id: number; nombre: string; cargo: string };

const PERSONAS: Persona[] = [
  { id: 1, nombre: "Juan Pérez", cargo: "Inspector General" },
  { id: 2, nombre: "María Andrade Villacís", cargo: "Inspector Técnico" },
  { id: 3, nombre: "Ana Zamora", cargo: "Inspector General" },
];
const corta = (persona: Persona) => persona.nombre;
const larga = (persona: Persona) => `${persona.cargo} · ${persona.nombre}`;

const Prueba = ({ iniciales = [] as number[] }) => {
  const [elegidas, setElegidas] = useState(iniciales);
  return (
    <MultiSelect
      id="personal"
      etiqueta="Personal asignado"
      opciones={PERSONAS}
      seleccionadas={elegidas}
      onCambio={setElegidas}
      etiquetaCorta={corta}
      etiquetaLarga={larga}
      unaLinea
    />
  );
};

describe("MultiSelect", () => {
  it("cada chip lleva el texto completo en su title y se quita con ✕", async () => {
    render(<Prueba iniciales={[2]} />);
    const chip = screen.getByTitle("Inspector Técnico · María Andrade Villacís");
    expect(chip).toHaveClass("ds-chip");
    await userEvent.click(
      screen.getByRole("button", { name: "Quitar Inspector Técnico · María Andrade Villacís" }),
    );
    expect(screen.queryByTitle("Inspector Técnico · María Andrade Villacís")).toBeNull();
  });

  it("busca sin tildes y Enter agrega la resaltada", async () => {
    render(<Prueba />);
    const campo = screen.getByRole("combobox", { name: /Personal asignado/ });
    await userEvent.type(campo, "villacis{Enter}");
    expect(screen.getByTitle("Inspector Técnico · María Andrade Villacís")).toBeInTheDocument();
  });

  it("Retroceso con el buscador vacío quita el último", async () => {
    render(<Prueba iniciales={[1, 3]} />);
    const campo = screen.getByRole("combobox", { name: /Personal asignado/ });
    campo.focus();
    await userEvent.keyboard("{Backspace}");
    expect(screen.queryByTitle("Inspector General · Ana Zamora")).toBeNull();
    expect(screen.getByTitle("Inspector General · Juan Pérez")).toBeInTheDocument();
  });
});
