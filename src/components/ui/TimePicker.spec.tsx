/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución · selector de hora
 * Archivo: TimePicker.spec.tsx
 * Responsabilidad: Fijar el selector de hora: sin lista nativa, escritura libre en 12 h, el popover
 *   (accesos rápidos, columnas, Limpiar/Listo), el teclado y la duración con «+1 día» en el Fin.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import TimePicker, { type TimePickerProps } from "./TimePicker.tsx";

/** El campo con su propio estado, como lo usa una pantalla. `alCambiar` ve lo que sube. */
const ConEstado = ({
  inicial = "",
  alCambiar,
  ...resto
}: Partial<TimePickerProps> & { inicial?: string; alCambiar?: (valor: string) => void }) => {
  const [valor, setValor] = useState(inicial);
  return (
    <TimePicker
      aria-label="Hora de fin"
      {...resto}
      valor={valor}
      onCambio={(nuevo) => {
        setValor(nuevo);
        alCambiar?.(nuevo);
      }}
    />
  );
};

/** Inicio y Fin juntos, como el paso 1 del registro. */
const Horario = () => {
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  return (
    <>
      <TimePicker aria-label="Hora de inicio" valor={inicio} onCambio={setInicio} pasoMinutos={30} />
      <TimePicker aria-label="Hora de fin" valor={fin} onCambio={setFin} pasoMinutos={30} horaInicio={inicio} />
    </>
  );
};

const selector = () => screen.getByRole("dialog");
const columna = (nombre: string) => within(selector()).getByRole("listbox", { name: nombre });
const opcion = (columnaNombre: string, texto: string) =>
  within(columna(columnaNombre)).getByRole("option", { name: texto });

describe("TimePicker", () => {
  it("no usa la lista nativa: sin <datalist>, sin `list` y sin `type=\"time\"`", () => {
    const { container } = render(<ConEstado inicial="13:49" />);
    const campo = screen.getByLabelText("Hora de fin");
    expect(container.querySelector("datalist")).toBeNull();
    expect(document.querySelector("datalist")).toBeNull();
    expect(campo).not.toHaveAttribute("list");
    expect(campo).toHaveAttribute("type", "text");
    expect(campo).toHaveValue("1:49 PM");
  });

  it("escribir «830p» guarda 20:30 y muestra 8:30 PM", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "830p");
    await userEvent.tab();
    expect(alCambiar).toHaveBeenLastCalledWith("20:30");
    expect(campo).toHaveValue("8:30 PM");
  });

  it("lo que no es una hora marca el borde, lo dice y sube tal cual", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "25");
    await userEvent.tab();
    expect(alCambiar).toHaveBeenLastCalledWith("25");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Hora no válida (ej. 8:30 AM)");
  });

  it("el clic abre el popover con los accesos rápidos y la hora elegida resaltada", async () => {
    render(<ConEstado inicial="16:30" />);
    await userEvent.click(screen.getByLabelText("Hora de fin"));
    const atajos = within(selector()).getByRole("group", { name: "Accesos rápidos" });
    expect(within(atajos).getAllByRole("button").map((boton) => boton.textContent)).toEqual([
      "6:00 AM",
      "8:00 AM",
      "4:00 PM",
      "4:30 PM",
      "8:00 PM",
      "12:30 AM",
    ]);
    expect(opcion("Hora", "4")).toHaveAttribute("aria-selected", "true");
    expect(opcion("Minutos", "30")).toHaveAttribute("aria-selected", "true");
    expect(opcion("AM o PM", "PM")).toHaveAttribute("aria-selected", "true");
    expect(within(columna("Minutos")).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "00",
      "15",
      "30",
      "45",
    ]);
  });

  it("las columnas arman la hora y un acceso rápido la pone y cierra", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.click(campo);
    await userEvent.click(opcion("Hora", "9"));
    expect(alCambiar).toHaveBeenLastCalledWith("09:00");
    await userEvent.click(opcion("Minutos", "45"));
    await userEvent.click(opcion("AM o PM", "PM"));
    expect(alCambiar).toHaveBeenLastCalledWith("21:45");
    expect(campo).toHaveValue("9:45 PM");

    await userEvent.click(within(selector()).getByRole("button", { name: "12:30 AM" }));
    expect(alCambiar).toHaveBeenLastCalledWith("00:30");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(campo).toHaveFocus();
  });

  it("«Limpiar» vacía y «Listo» cierra con el foco en el campo", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado inicial="08:00" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.click(campo);
    await userEvent.click(within(selector()).getByRole("button", { name: "Limpiar" }));
    expect(alCambiar).toHaveBeenLastCalledWith("");
    expect(campo).toHaveValue("");
    await userEvent.click(within(selector()).getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(campo).toHaveFocus();
  });

  it("teclado: flecha abajo abre y entra, las flechas eligen, Esc cierra y vuelve al campo", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado inicial="08:00" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    campo.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(selector()).toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}");
    expect(opcion("Hora", "8")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(alCambiar).toHaveBeenLastCalledWith("09:00");
    expect(opcion("Hora", "9")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(opcion("Minutos", "00")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(alCambiar).toHaveBeenLastCalledWith("21:00");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(campo).toHaveFocus();
  });

  it("Enter con el campo vacío abre el popover; Esc lo cierra sin salir del campo", async () => {
    render(<ConEstado />);
    const campo = screen.getByLabelText("Hora de fin");
    campo.focus();
    await userEvent.keyboard("{Enter}");
    expect(selector()).toBeInTheDocument();
    expect(campo).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(campo).toHaveFocus();
  });

  it("un minuto fuera del paso se ofrece ya elegido", async () => {
    render(<ConEstado inicial="13:49" />);
    await userEvent.click(screen.getByLabelText("Hora de fin"));
    expect(opcion("Minutos", "49")).toHaveAttribute("aria-selected", "true");
  });

  it("elegir 8:00 PM a 4:00 AM muestra «+1 día» y «8 h»", async () => {
    render(<Horario />);
    await userEvent.click(screen.getByLabelText("Hora de inicio"));
    await userEvent.click(within(selector()).getByRole("button", { name: "8:00 PM" }));
    const fin = screen.getByLabelText("Hora de fin");
    await userEvent.click(fin);
    expect(within(columna("Minutos")).getAllByRole("option")).toHaveLength(2);
    await userEvent.click(opcion("Hora", "4"));
    await userEvent.click(within(selector()).getByRole("button", { name: "Listo" }));
    expect(fin).toHaveValue("4:00 AM");
    expect(screen.getByText("+1 día")).toBeInTheDocument();
    expect(fin).toHaveAccessibleDescription(/Duración: 8 h/);
  });

  it("dentro del mismo día no hay «+1 día» y la duración lleva los minutos", async () => {
    render(<Horario />);
    await userEvent.type(screen.getByLabelText("Hora de inicio"), "8");
    await userEvent.type(screen.getByLabelText("Hora de fin"), "4:30 pm");
    await userEvent.tab();
    expect(screen.getByText("8 h 30 min")).toBeInTheDocument();
    expect(screen.queryByText("+1 día")).toBeNull();
  });

  it("con etiqueta va en el campo del DS y el error del formulario se dice debajo", () => {
    render(<TimePicker etiqueta="Hora de la cita" valor="" onCambio={vi.fn()} error="Indique la hora." />);
    const campo = screen.getByLabelText("Hora de la cita");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Indique la hora.");
  });

  it("deshabilitado no abre", async () => {
    render(<TimePicker aria-label="Hora" valor="08:00" onCambio={vi.fn()} deshabilitado />);
    await userEvent.click(screen.getByLabelText("Hora"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
