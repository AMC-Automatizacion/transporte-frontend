/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución · selector de hora
 * Archivo: TimePicker.spec.tsx
 * Responsabilidad: Fijar el selector de hora: sin lista nativa, escritura libre en 12 h, el popover
 *   (solo las tres columnas; AM/PM cierra), la «✕», el teclado y la duración en el Fin (sin «+1 día» desde el 2026-12-04).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import TimePicker, { type TimePickerProps } from "./TimePicker.tsx";
import { FormatoHora } from "../../context/FormatoHoraContext.tsx";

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

  it("el popover solo tiene las tres columnas, con la hora elegida resaltada", async () => {
    render(<ConEstado inicial="16:30" />);
    await userEvent.click(screen.getByLabelText("Hora de fin"));
    // Sin accesos rápidos ni pie («Limpiar» / «Listo»): solo Hora · Min · AM/PM.
    expect(within(selector()).getAllByRole("listbox").map((lista) => lista.getAttribute("aria-label"))).toEqual([
      "Hora",
      "Minutos",
      "AM o PM",
    ]);
    expect(within(selector()).queryAllByRole("button")).toHaveLength(0);
    expect(within(selector()).queryByRole("group")).toBeNull();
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

  it("elegir hora o minutos no cierra; elegir AM/PM cierra y guarda la hora", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.click(campo);
    await userEvent.click(opcion("Hora", "9"));
    expect(alCambiar).toHaveBeenLastCalledWith("09:00");
    await userEvent.click(opcion("Minutos", "45"));
    expect(selector()).toBeInTheDocument();
    await userEvent.click(opcion("AM o PM", "PM"));
    expect(alCambiar).toHaveBeenLastCalledWith("21:45");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(campo).toHaveValue("9:45 PM");
    expect(campo).toHaveFocus();
  });

  it("la «✕» borra la hora sin abrir el popover y sin hora no aparece", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado inicial="08:00" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.click(screen.getByRole("button", { name: "Borrar la hora" }));
    expect(alCambiar).toHaveBeenLastCalledWith("");
    expect(campo).toHaveValue("");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Borrar la hora" })).toBeNull();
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

  it("elegir 8:00 PM a 4:00 AM muestra «8 h» (cruza la medianoche) sin «+1 día»", async () => {
    render(<Horario />);
    await userEvent.click(screen.getByLabelText("Hora de inicio"));
    await userEvent.click(opcion("Hora", "8"));
    await userEvent.click(opcion("AM o PM", "PM"));
    const fin = screen.getByLabelText("Hora de fin");
    await userEvent.click(fin);
    expect(within(columna("Minutos")).getAllByRole("option")).toHaveLength(2);
    await userEvent.click(opcion("Hora", "4"));
    await userEvent.click(opcion("AM o PM", "AM"));
    expect(fin).toHaveValue("4:00 AM");
    expect(screen.queryByText("+1 día")).toBeNull();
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

/*
  EN 24 H (2026-12-03, formularios de crear y editar operativo): dos columnas, «HH:mm» en el campo,
  escritura sin AM/PM y Tab que pasa de Inicio a Fin. Sin `formato` ni contexto, sigue en 12 h.
*/
describe("TimePicker en 24 h", () => {
  /** Inicio y Fin en 24 h por el contexto, como en `FormOperativo`. */
  const Horario24 = ({ alCambiar }: { alCambiar?: (inicio: string, fin: string) => void }) => {
    const [inicio, setInicio] = useState("");
    const [fin, setFin] = useState("");
    return (
      <FormatoHora formato="24h">
        <TimePicker
          aria-label="Hora de inicio"
          valor={inicio}
          onCambio={(valor) => {
            setInicio(valor);
            alCambiar?.(valor, fin);
          }}
        />
        <TimePicker
          aria-label="Hora de fin"
          valor={fin}
          onCambio={(valor) => {
            setFin(valor);
            alCambiar?.(inicio, valor);
          }}
          horaInicio={inicio}
        />
      </FormatoHora>
    );
  };

  it("elegir 22 y 30 guarda «22:30» sin AM/PM y cierra; dos columnas, 00–23 y 00/30", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado formato="24h" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    expect(campo).toHaveAttribute("placeholder", "ej. 08H00");

    await userEvent.click(campo);
    expect(selector()).toHaveClass("ds-popover-hora-24");
    expect(within(selector()).getAllByRole("listbox").map((l) => l.getAttribute("aria-label"))).toEqual(["Hora", "Minutos"]);
    expect(within(columna("Hora")).getAllByRole("option")).toHaveLength(24);
    expect(within(columna("Minutos")).getAllByRole("option").map((o) => o.textContent)).toEqual(["00", "30"]);
    // Ninguna opción entra con Tab.
    expect(within(selector()).getAllByRole("option").every((o) => o.getAttribute("tabindex") === "-1")).toBe(true);

    await userEvent.click(opcion("Hora", "22"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(opcion("Minutos", "30"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(alCambiar).toHaveBeenLastCalledWith("22:30");
    expect(campo).toHaveValue("22H30");
  });

  it.each([
    ["8", "08:00"],
    ["830", "08:30"],
    ["1830", "18:30"],
    ["18:30", "18:30"],
    ["18.30", "18:30"],
  ])("escribir «%s» guarda %s", async (texto, esperado) => {
    const alCambiar = vi.fn();
    render(<ConEstado formato="24h" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, texto);
    await userEvent.tab();
    expect(alCambiar).toHaveBeenLastCalledWith(esperado);
    expect(campo).toHaveValue(esperado.replace(":", "H"));
  });

  it("una hora con AM/PM o fuera de rango no vale: borde y «Hora no válida (ej. 18H30)»", async () => {
    render(<ConEstado formato="24h" />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "8p");
    await userEvent.tab();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Hora no válida (ej. 18H30)")).toBeInTheDocument();
  });

  it("20:00 a 04:00 muestra «8 h» sin «+1 día»; Tab pasa de Inicio a Fin y guarda lo escrito", async () => {
    const alCambiar = vi.fn();
    render(<Horario24 alCambiar={alCambiar} />);
    await userEvent.click(screen.getByLabelText("Hora de inicio"));
    await userEvent.keyboard("2000");
    await userEvent.tab();
    expect(screen.getByLabelText("Hora de fin")).toHaveFocus();
    await userEvent.keyboard("4");
    await userEvent.tab();

    expect(alCambiar).toHaveBeenLastCalledWith("20:00", "04:00");
    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("20H00");
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("04H00");
    expect(screen.getByText("8 h")).toBeInTheDocument();
    expect(screen.queryByText("+1 día")).toBeNull();
  });

  it("sin formato ni contexto sigue en 12 h: AM/PM en el campo y en el popover", async () => {
    render(<ConEstado inicial="18:30" />);
    const campo = screen.getByLabelText("Hora de fin");
    expect(campo).toHaveValue("6:30 PM");
    await userEvent.click(campo);
    expect(within(selector()).getByRole("listbox", { name: "AM o PM" })).toBeInTheDocument();
  });
});

/*
  BUSCADOR EN 24 H (2026-12-04): con el campo vacío, las columnas; al escribir, la lista filtrada con
  «N coincidencias» y su franja. Enter, Tab y salir confirman la activa; «99» no vale; al borrar
  vuelven las columnas.
*/
describe("TimePicker en 24 h · buscador al escribir", () => {
  const opciones = () => within(screen.getByRole("listbox", { name: "Horas que coinciden" })).getAllByRole("option");

  it("vacío muestra las columnas; «8» cambia a la lista con 4 coincidencias, franjas y dígitos resaltados", async () => {
    render(<ConEstado formato="24h" />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.click(campo);
    expect(columna("Hora")).toBeInTheDocument();

    await userEvent.type(campo, "8");
    expect(screen.getByText("4 coincidencias")).toBeInTheDocument();
    expect(opciones().map((o) => o.textContent)).toEqual([
      "08H00mañana",
      "08H30mañana",
      "18H00tarde",
      "18H30tarde",
    ]);
    expect(opciones()[0]).toHaveAttribute("aria-selected", "true");
    expect(opciones()[2].querySelector("mark")).toHaveTextContent("8");
    expect(screen.queryByRole("listbox", { name: "Hora" })).toBeNull();
  });

  it("las flechas mueven la activa y Enter la elige", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado formato="24h" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "8");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(opciones()[2]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");

    expect(alCambiar).toHaveBeenLastCalledWith("18:00");
    expect(campo).toHaveValue("18H00");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("«20:3» deja solo 20:30 y Tab la confirma; «2015» ofrece primero 20:15", async () => {
    const alCambiar = vi.fn();
    render(<ConEstado formato="24h" alCambiar={alCambiar} />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "20:3");
    expect(screen.getByText("1 coincidencia")).toBeInTheDocument();
    await userEvent.tab();
    expect(alCambiar).toHaveBeenLastCalledWith("20:30");

    await userEvent.clear(campo);
    await userEvent.type(campo, "2015");
    expect(opciones()[0]).toHaveTextContent("20H15noche");
  });

  it("«99» no vale: lo dice y marca el campo; al borrar vuelven las columnas", async () => {
    render(<ConEstado formato="24h" />);
    const campo = screen.getByLabelText("Hora de fin");
    await userEvent.type(campo, "99");
    expect(within(selector()).getByText("Hora no válida · usa 00H00 a 23H59")).toBeInTheDocument();
    expect(campo).toHaveAttribute("aria-invalid", "true");

    await userEvent.clear(campo);
    await userEvent.click(campo);
    expect(columna("Hora")).toBeInTheDocument();
    expect(campo).not.toHaveAttribute("aria-invalid");
  });

  it("en 12 h escribir no cambia el popover a la lista", async () => {
    render(<ConEstado />);
    await userEvent.type(screen.getByLabelText("Hora de fin"), "8");
    expect(screen.queryByRole("listbox", { name: "Horas que coinciden" })).toBeNull();
  });
});
