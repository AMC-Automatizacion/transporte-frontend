/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: modal.spec.tsx
 * Responsabilidad: Fijar las decisiones de `Modal`: ancho del DS, kicker y pasos en la cabecera, pie
 *   con su nota, Escape/velo/aspa que cierran, `bloqueado` que no deja cerrar y `hayCambios` que
 *   pregunta «¿Descartar los cambios?»; y la conducta de `BotonCapa` apagado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Modal, { BotonCapa } from "./Modal.tsx";

const dialogo = (nombre: string) => screen.getByRole("dialog", { name: nombre });
const velo = () => document.querySelector("[data-velo-modal]") as HTMLElement;

describe("Modal · aspecto del DS", () => {
  it("kicker, título, pasos (hechos con ✓) y el ancho pedido", () => {
    render(
      <Modal
        abierto
        onCerrar={vi.fn()}
        kicker="Flota · nuevo registro"
        titulo="Nuevo vehículo"
        ancho="confirmacion"
        pasos={{ etiquetas: ["Datos", "Confirmación"], actual: 1 }}
      >
        <p>cuerpo</p>
      </Modal>,
    );
    const modal = dialogo("Nuevo vehículo");
    expect(modal).toHaveAttribute("data-ancho", "confirmacion");
    expect(within(modal).getByText("Flota · nuevo registro")).toHaveClass("ds-capa-kicker");
    const pasos = within(modal).getByRole("list", { name: "Pasos" });
    expect(within(pasos).getByText("✓")).toBeInTheDocument();
    expect(within(pasos).getByText("Confirmación").closest("li")).toHaveAttribute("aria-current", "step");
  });

  it("el pie lleva la nota a la izquierda y los botones", () => {
    render(
      <Modal
        abierto
        titulo="Eliminar vehículo"
        notaPie="Esta acción no se puede deshacer"
        pie={<BotonCapa accion="eliminar">Eliminar</BotonCapa>}
      >
        <p>cuerpo</p>
      </Modal>,
    );
    const modal = dialogo("Eliminar vehículo");
    expect(modal.querySelector("[data-nota-modal]")).toHaveTextContent("Esta acción no se puede deshacer");
    expect(within(modal).getByRole("button", { name: "Eliminar" })).toHaveAttribute("data-accion", "eliminar");
  });
});

describe("Modal · cierre", () => {
  it("Escape, el velo y el aspa cierran", async () => {
    const cerrar = vi.fn();
    render(
      <Modal abierto onCerrar={cerrar} titulo="M">
        <p>c</p>
      </Modal>,
    );
    await userEvent.keyboard("{Escape}");
    fireEvent.click(velo());
    await userEvent.click(within(dialogo("M")).getByRole("button", { name: "Cerrar" }));
    expect(cerrar).toHaveBeenCalledTimes(3);
  });

  it("bloqueado: nada cierra y no hay aspa", async () => {
    const cerrar = vi.fn();
    render(
      <Modal abierto bloqueado onCerrar={cerrar} titulo="Firmando">
        <p>c</p>
      </Modal>,
    );
    await userEvent.keyboard("{Escape}");
    fireEvent.click(velo());
    expect(within(dialogo("Firmando")).queryByRole("button", { name: "Cerrar" })).toBeNull();
    expect(cerrar).not.toHaveBeenCalled();
  });

  it("con cambios pregunta antes; «Seguir editando» se queda y «Descartar» cierra", async () => {
    const cerrar = vi.fn();
    render(
      <Modal abierto hayCambios onCerrar={cerrar} titulo="Editar">
        <input aria-label="Nombre" />
      </Modal>,
    );
    await userEvent.keyboard("{Escape}");
    const pregunta = screen.getByRole("alertdialog", { name: "¿Descartar los cambios?" });
    expect(within(pregunta).getByRole("button", { name: "Seguir editando" })).toHaveFocus();
    await userEvent.click(within(pregunta).getByRole("button", { name: "Seguir editando" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(cerrar).not.toHaveBeenCalled();

    fireEvent.click(velo());
    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(cerrar).toHaveBeenCalledTimes(1);
  });
});

describe("BotonCapa", () => {
  it("apagado: `aria-disabled`, el motivo en el title y el clic va a onClickApagado", async () => {
    const clic = vi.fn();
    const apagado = vi.fn();
    render(
      <BotonCapa accion="guardar" motivoDeshabilitado="Complete el nombre" onClick={clic} onClickApagado={apagado}>
        Guardar
      </BotonCapa>,
    );
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", "Complete el nombre");
    await userEvent.click(boton);
    expect(clic).not.toHaveBeenCalled();
    expect(apagado).toHaveBeenCalledTimes(1);
  });
});
