/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: BulkEditModal.spec.tsx
 * Responsabilidad: Verificar las decisiones de la ventana por filas y de su línea de avance: «Copiar
 *   la primera fila» solo donde se ofrece, el pie que deja cerrar con faltantes y los chips con su
 *   estado en texto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import BulkEditModal from "./BulkEditModal.tsx";
import ProgressSummary from "./ProgressSummary.tsx";

const FILAS = ["A", "B"];

const ventana = (onCopiarPrimera?: () => void, completos = 1) =>
  render(
    <BulkEditModal
      abierto
      onCerrar={vi.fn()}
      kicker="ZONA 1"
      titulo="Datos por fila"
      columnas={[{ clave: "nombre", titulo: "Nombre", obligatorio: true }]}
      filas={FILAS}
      claveFila={(fila) => fila}
      celdas={(fila) => <td>{fila}</td>}
      completos={completos}
      total={FILAS.length}
      onCopiarPrimera={onCopiarPrimera}
    />,
  );

describe("BulkEditModal", () => {
  it("con faltantes, el pie deja cerrar y completar después", () => {
    ventana();
    expect(screen.getByText(/puede cerrar y completar después/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Copiar la primera fila/ })).not.toBeInTheDocument();
  });

  it("«Copiar la primera fila a las vacías» avisa a quien la abre", async () => {
    const copiar = vi.fn();
    ventana(copiar, 2);
    await userEvent.click(screen.getByRole("button", { name: "Copiar la primera fila a las vacías" }));
    expect(copiar).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/puede cerrar y completar después/)).not.toBeInTheDocument();
  });
});

describe("ProgressSummary", () => {
  it("cada chip dice su estado sin depender del color", () => {
    render(
      <ProgressSummary
        titulo="Datos"
        completos={1}
        total={2}
        accion={{ texto: "Editar", onClick: vi.fn() }}
        elementos={[
          { clave: "a", texto: "A", completo: true, estado: "completo" },
          { clave: "b", texto: "B", completo: false, estado: "faltan datos" },
        ]}
        etiquetaBarra="Avance"
        etiquetaLista="Filas"
      />,
    );
    expect(screen.getByText("1 de 2 completos")).toBeInTheDocument();
    expect(screen.getByTitle("B · faltan datos")).toHaveTextContent("faltan datos");
  });
});
