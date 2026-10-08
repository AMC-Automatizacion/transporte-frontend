/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: modalVentana.spec.tsx
 * Responsabilidad: Fijar el comportamiento del modal «Editar ventana de carga» (2026-10-07).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * Se prueban DECISIONES: qué pide confirmación, qué se deshabilita, qué se muestra al funcionario
 * y qué viaja al servidor. El centrado y el ancho se comprueban mirando (`MarcoModal` ya tiene los
 * suyos en `marcoModal.spec.tsx`); aquí se fija que es ese marco: diálogo modal y nombrado.
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../hooks/useCatalogoRoles.ts", () => ({
  useCatalogoRoles: () => ({
    nombreDe: (rol: string) =>
      rol === "DMIP_OPERATIVOS" ? "DMIP · Unidad de Operativos" : rol,
  }),
}));

import ModalVentana from "./ModalVentana.tsx";
import type { VentanaCarga } from "../../interfaces/Administracion.ts";

const ventana = (parcial: Partial<VentanaCarga> = {}): VentanaCarga => ({
  rol: "DMIP_OPERATIVOS",
  tipo: "DIARIO",
  diaApertura: null,
  horaApertura: null,
  diaCierre: null,
  horaCierre: "19:25",
  zonaHoraria: "America/Guayaquil",
  mensajeCierre: "La carga cerró a las {cierre}. Vuelve a abrirse mañana.",
  activo: true,
  ...parcial,
});

const pintar = (parcial: Partial<VentanaCarga> = {}) => {
  const onGuardar = vi.fn();
  const onCancelar = vi.fn();
  render(
    <ModalVentana
      ventana={ventana(parcial)}
      guardando={false}
      aviso={null}
      onGuardar={onGuardar}
      onCancelar={onCancelar}
    />,
  );
  return { onGuardar, onCancelar };
};

/** Cambia el valor de un campo como lo haría el navegador (los `type="time"` incluidos). */
const escribir = (etiqueta: string, valor: string) =>
  act(() => {
    fireEvent.change(screen.getByLabelText(etiqueta), {
      target: { value: valor },
    });
  });

describe("«Editar ventana de carga» · apertura y cierre", () => {
  it("abre como diálogo modal nombrado por su título, con el foco en el primer campo", () => {
    pintar();

    const dialogo = screen.getByRole("dialog", { name: "Editar ventana de carga" });
    expect(dialogo).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByText("DMIP · Unidad de Operativos · Hora local America/Guayaquil"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Tipo de ventana")).toHaveFocus();
  });

  it("sin cambios, Esc y ✕ cierran sin preguntar", async () => {
    const { onCancelar } = pintar();

    await userEvent.keyboard("{Escape}");
    expect(onCancelar).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onCancelar).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveAttribute(
      "title",
      "Cerrar (Esc)",
    );
  });

  it("con cambios, ✕ pregunta «¿Descartar los cambios?» y «Descartar» cierra", async () => {
    const { onCancelar } = pintar();
    await escribir("Hora de cierre", "18:00");

    expect(screen.getByText("Cambios sin guardar")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(screen.getByText("¿Descartar los cambios?")).toBeInTheDocument();
    expect(onCancelar).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it("con cambios, Esc pregunta; Esc sobre la pregunta vuelve a la edición", async () => {
    const { onCancelar } = pintar();
    await escribir("Hora de cierre", "18:00");

    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("¿Descartar los cambios?")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("¿Descartar los cambios?")).toBeNull();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(onCancelar).not.toHaveBeenCalled();
  });

  it("con cambios, el clic en el fondo también pregunta", async () => {
    const { onCancelar } = pintar();
    await escribir("Hora de cierre", "18:00");

    fireEvent.mouseDown(screen.getByRole("dialog"));

    expect(screen.getByText("¿Descartar los cambios?")).toBeInTheDocument();
    expect(onCancelar).not.toHaveBeenCalled();
  });
});

describe("«Editar ventana de carga» · lo que verá el funcionario", () => {
  it("la vista previa reemplaza {cierre} por la hora real", () => {
    pintar();

    expect(screen.getByText("Así lo verá el funcionario")).toBeInTheDocument();
    expect(
      screen.getByText("La carga cerró a las 19H25. Vuelve a abrirse mañana."),
    ).toBeInTheDocument();
  });

  it("avisa de una hora fija que no coincide, y «Usar {cierre}» la corrige", async () => {
    pintar({ mensajeCierre: "La carga cerró a las 18H25. Vuelve a abrirse mañana." });

    expect(
      screen.getByText("El mensaje dice 18H25 pero la hora de cierre es 19H25."),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Usar {cierre}" }));

    expect(screen.getByLabelText("Mensaje que verá el funcionario")).toHaveValue(
      "La carga cerró a las {cierre}. Vuelve a abrirse mañana.",
    );
    expect(screen.queryByText(/El mensaje dice 18H25/)).toBeNull();
  });

  it("la ayuda de las horas dice el horario real, o qué significa la apertura vacía", async () => {
    pintar();
    expect(
      screen.getByText("Apertura vacía = puede cargar desde las 00H00 hasta el cierre."),
    ).toBeInTheDocument();

    await escribir("Hora de apertura", "07:00");
    expect(screen.getByText("Se puede cargar de 07H00 a 19H25.")).toBeInTheDocument();
  });
});

describe("«Editar ventana de carga» · validaciones y guardado", () => {
  it("una apertura igual o posterior al cierre lo dice y deshabilita «Guardar»", async () => {
    pintar();
    await escribir("Hora de apertura", "20:00");

    expect(
      await screen.findByText("La hora de cierre debe ser posterior a la de apertura."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Hora de cierre")).toHaveClass("input-error");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("sin cierre pide «Indique la hora de cierre.»", async () => {
    pintar();
    await escribir("Hora de cierre", "");

    expect(await screen.findByText("Indique la hora de cierre.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("sin cambios, «Guardar» está deshabilitado y el pie dice «Sin cambios»", () => {
    pintar();

    expect(screen.getByText("Sin cambios")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("«Sin restricción» deshabilita horas y mensaje, y no muestra mensaje", async () => {
    pintar();
    await userEvent.selectOptions(screen.getByLabelText("Tipo de ventana"), "SIN_RESTRICCION");

    expect(screen.getByLabelText("Hora de cierre")).toBeDisabled();
    expect(screen.getByLabelText("Mensaje que verá el funcionario")).toBeDisabled();
    expect(screen.getByText("Sin restricción: no se muestra mensaje.")).toBeInTheDocument();
    expect(
      screen.getByText("El rol puede cargar a cualquier hora; no se usan horas ni mensaje."),
    ).toBeInTheDocument();
  });

  it("no hay casilla «Ventana vigente»: lo dice el tipo", () => {
    pintar();

    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("guardar envía el tipo, las horas y el mensaje", async () => {
    const { onGuardar } = pintar();
    await escribir("Hora de cierre", "18:00");

    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onGuardar).toHaveBeenCalledWith({
      tipo: "DIARIO",
      horaApertura: null,
      horaCierre: "18:00",
      mensajeCierre: "La carga cerró a las {cierre}. Vuelve a abrirse mañana.",
    });
  });

  it("el rechazo del servidor se muestra tal cual, sin cerrar", () => {
    render(
      <ModalVentana
        ventana={ventana()}
        guardando={false}
        aviso="La hora de cierre debe ser posterior a la de apertura."
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    expect(
      screen.getByText("La hora de cierre debe ser posterior a la de apertura."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
