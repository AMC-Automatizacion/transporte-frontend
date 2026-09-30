/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mis operativos
 * Archivo: selectorPersonalCompacto.spec.tsx
 * Responsabilidad: Verificar la LISTA COMPACTA de asignados del cajón de edición (P-02, Fase C).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-30
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * QUÉ SE PRUEBA. La variante `listaCompacta` de `SelectorPersonal` es la que ve el cajón de
 * edición de P-02: una lista de una columna, con el guardado inmediato dicho en palabras, el
 * distintivo de carga tomado de los candidatos, «Cambiar turno» en línea y «Quitar». Se prueban
 * las DECISIONES —qué llama al servidor y con qué—, no el maquetado.
 *
 * NO SE PRUEBA P-01 aquí: su bandeja de distintivos y sus dos columnas de horario viven en
 * `registro.spec`. Esta variante es un añadido por propiedad y no las toca.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";

import SelectorPersonal, { type PersonaAgregada } from "./SelectorPersonal.tsx";
import type { PersonaElegible } from "../../interfaces/Personal.ts";

/** Dos de Instrucción: la primera ya asignada, la segunda disponible y sugerida. */
const CANDIDATOS: PersonaElegible[] = [
  {
    id: 1,
    apellidos: "YUNDA",
    nombres: "JESSICA",
    area: "INSTRUCCION",
    cargo: "Instructora",
    elegible: true,
    motivo: null,
    nivelFatiga: "VERDE",
    sugerido: true,
  },
  {
    id: 2,
    apellidos: "BAUTISTA",
    nombres: "LUIS",
    area: "INSTRUCCION",
    cargo: "Inspector",
    elegible: true,
    motivo: null,
    nivelFatiga: "AMBAR",
    sugerido: true,
  },
];

const AGREGADAS: PersonaAgregada[] = [
  {
    funcionarioId: 1,
    nombre: "YUNDA JESSICA",
    telefono: null,
    horaInicio: "08:00",
    horaFin: "16:00",
  },
];

const HORAS = ["08:00", "08:30", "14:00", "14:30"];

const pintar = (
  props: Partial<ComponentProps<typeof SelectorPersonal>> = {},
) =>
  render(
    <SelectorPersonal
      candidatos={CANDIDATOS}
      cargando={false}
      agregadas={AGREGADAS}
      onAgregar={vi.fn()}
      onRetirar={vi.fn()}
      deshabilitado={false}
      avisoRechazo={null}
      listaCompacta
      guardadoInmediato
      onCambiarHorario={vi.fn()}
      horasHorario={HORAS}
      {...props}
    />,
  );

describe("SelectorPersonal · lista compacta (P-02)", () => {
  it("cuenta los efectivos y avisa del guardado inmediato", () => {
    pintar();

    expect(screen.getByText("1 efectivo")).toBeInTheDocument();
    expect(screen.getByText("Se guarda al instante")).toBeInTheDocument();
    // El distintivo de carga y «Sugerido» salen de los candidatos por id.
    expect(screen.getByText("Carga baja")).toBeInTheDocument();
  });

  it("sin guardado inmediato (adicional) NO promete «Se guarda al instante»", () => {
    pintar({ guardadoInmediato: false });

    expect(screen.getByText("1 efectivo")).toBeInTheDocument();
    expect(screen.queryByText("Se guarda al instante")).toBeNull();
  });

  it("«Asignar visibles» se rotula como sugeridos en la lista compacta", () => {
    pintar();

    // Solo BAUTISTA (id 2) queda disponible y es elegible.
    expect(
      screen.getByRole("button", { name: "Asignar 1 sugeridos" }),
    ).toBeInTheDocument();
  });

  it("«Cambiar turno» despliega las horas y «Guardar turno» las envía", async () => {
    const usuario = userEvent.setup();
    const onCambiarHorario = vi.fn();
    pintar({ onCambiarHorario });

    // Antes de abrir, no hay campos de hora.
    expect(
      screen.queryByLabelText("Hora de inicio de YUNDA JESSICA"),
    ).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Cambiar turno" }));

    const inicio = screen.getByLabelText("Hora de inicio de YUNDA JESSICA");
    const fin = screen.getByLabelText("Hora de fin de YUNDA JESSICA");
    // Arrancan sembrados con el turno actual.
    expect(inicio).toHaveValue("08:00");
    expect(fin).toHaveValue("16:00");

    await usuario.clear(inicio);
    await usuario.type(inicio, "14:00");
    await usuario.clear(fin);
    await usuario.type(fin, "14:30");

    await usuario.click(screen.getByRole("button", { name: "Guardar turno" }));

    // Una sola llamada al servidor, con las dos horas nuevas.
    expect(onCambiarHorario).toHaveBeenCalledTimes(1);
    expect(onCambiarHorario).toHaveBeenCalledWith(1, "14:00", "14:30");
    // El editor se cierra al guardar.
    expect(
      screen.queryByRole("button", { name: "Guardar turno" }),
    ).toBeNull();
  });

  it("«Guardar turno» se apaga si falta alguna de las dos horas", async () => {
    const usuario = userEvent.setup();
    pintar();

    await usuario.click(screen.getByRole("button", { name: "Cambiar turno" }));
    await usuario.clear(screen.getByLabelText("Hora de fin de YUNDA JESSICA"));

    expect(screen.getByRole("button", { name: "Guardar turno" })).toBeDisabled();
  });

  it("«Quitar» retira a la persona", async () => {
    const usuario = userEvent.setup();
    const onRetirar = vi.fn();
    pintar({ onRetirar });

    await usuario.click(
      screen.getByRole("button", { name: "Quitar a YUNDA JESSICA" }),
    );

    expect(onRetirar).toHaveBeenCalledWith(1);
  });

  it("sin `onCambiarHorario` no ofrece cambiar el turno, pero sí quitar", () => {
    pintar({ onCambiarHorario: undefined });

    expect(
      screen.queryByRole("button", { name: "Cambiar turno" }),
    ).toBeNull();
    const lista = screen.getByRole("list");
    expect(
      within(lista).getByRole("button", { name: "Quitar a YUNDA JESSICA" }),
    ).toBeInTheDocument();
  });
});
