/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: resumenTramiteZona.spec.tsx
 * Responsabilidad: Fijar la línea de resumen de la zona y su ventana: «N de M completos» en verde o
 *   rojo, «Completar» / «Editar», chips verde/rojo con su estado en texto, la tabla de la ventana
 *   (con trámite no pide datos, selector apagado sin Inspección), «Copiar la primera fila a las
 *   vacías», el pegado de varias filas desde Excel y el pie.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 */

import { createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import type { TramiteInspeccion } from "../../interfaces/TramiteInspeccion.ts";
import { filaSinTramite, type FilaTramite } from "../../utils/tramitePorIdentificador.util.ts";
import ResumenTramiteZona from "./ResumenTramiteZona.tsx";

const IDS = ["IG-001-11-DIC-2026", "IG-002-11-DIC-2026", "IG-003-11-DIC-2026"];
const tramite = (codigo: string): TramiteInspeccion => ({
  codigoTramite: codigo,
  nroSitra: null,
  predio: null,
  zonal: null,
  materia: `Materia ${codigo}`,
  tipoTramite: null,
});
const sin = (memorando = "", motivo = ""): FilaTramite => ({
  ...filaSinTramite(),
  memorandoOficio: memorando,
  motivoSinTramite: motivo,
});

/** Con estado, como la zona: la ventana edita las filas y la línea se actualiza al instante. */
const Arnes = ({ inicial, disponible = true }: { inicial: FilaTramite[]; disponible?: boolean }) => {
  const [filas, setFilas] = useState(inicial);
  return (
    <ResumenTramiteZona
      numeroFormulario={8}
      numeroZona={1}
      filas={filas}
      ids={IDS.slice(0, filas.length)}
      onCambiar={setFilas}
      tramites={disponible ? [tramite("T-1")] : []}
      inspeccionDisponible={disponible}
      usados={new Map()}
      intentado={false}
      deshabilitado={false}
    />
  );
};

const chip = (id: string) => document.querySelector(`[data-chip-id="${id}"]`) as HTMLElement;

describe("ResumenTramiteZona", () => {
  it("sin datos: «0 de 3 completos» en rojo, «Completar» y chips rojos con su estado", () => {
    render(<Arnes inicial={[sin(), sin(), sin()]} />);
    const conteo = screen.getByText("0 de 3 completos");
    expect(conteo.closest("[data-conteo-tramite]")?.className ?? conteo.className).toMatch(/error/);
    expect(screen.getByRole("button", { name: "Completar" })).toBeInTheDocument();
    expect(chip("IG-001")).toHaveAttribute("data-completo", "no");
    expect(chip("IG-001")).toHaveTextContent("IG-001 · falta memorando y motivo");
  });

  it("con trámite o memorando y motivo cuenta como completo; todos completos va en verde y dice «Editar»", () => {
    render(<Arnes inicial={[{ ...sin(), codigoTramite: "T-1" }, sin("M-2", "Motivo")]} />);
    const conteo = screen.getByText("2 de 2 completos");
    expect(conteo.closest("[data-conteo-tramite]")?.className ?? conteo.className).toMatch(/success/);
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(chip("IG-001")).toHaveAttribute("data-completo", "si");
    expect(chip("IG-002")).toHaveAttribute("data-completo", "si");
  });

  it("la ventana: kicker, id completo, con trámite no pide datos y lo escrito se refleja al instante", async () => {
    const usuario = userEvent.setup();
    render(<Arnes inicial={[{ ...sin(), codigoTramite: "T-1" }, sin(), sin()]} />);
    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    const ventana = screen.getByRole("dialog");
    expect(within(ventana).getByText("FORMULARIO 8 · ZONA 1")).toBeInTheDocument();
    expect(within(ventana).getByText("Memorando u oficio y motivo por operativo")).toBeInTheDocument();
    expect(within(ventana).getByText("IG-002-11-DIC-2026")).toBeInTheDocument();
    expect(within(ventana).getByText("Con trámite: no requiere datos manuales")).toBeInTheDocument();
    const memorando = within(ventana).getByLabelText("Memorando u oficio de IG-002-11-DIC-2026");
    expect(memorando).toHaveAttribute("maxLength", "60");
    expect(memorando.className).toMatch(/border-error-borde/);
    expect(within(ventana).getByLabelText("Motivo de IG-002-11-DIC-2026")).toHaveAttribute("maxLength", "250");
    expect(within(ventana).getByText(/puede cerrar y completar después/)).toBeInTheDocument();

    await usuario.type(memorando, "M-2");
    await usuario.type(within(ventana).getByLabelText("Motivo de IG-002-11-DIC-2026"), "Motivo 2");
    expect(chip("IG-002")).toHaveAttribute("data-completo", "si");
    expect(screen.getAllByText("2 de 3 completos").length).toBeGreaterThan(0);

    await usuario.click(within(ventana).getByRole("button", { name: "Listo" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("copiar la primera fila completa llena solo las vacías", async () => {
    const usuario = userEvent.setup();
    render(<Arnes inicial={[sin("M-1", "Motivo 1"), sin("Propio", ""), sin()]} />);
    await usuario.click(screen.getByRole("button", { name: "Editar" }));
    await usuario.click(screen.getByRole("button", { name: "Copiar la primera fila a las vacías" }));
    const ventana = screen.getByRole("dialog");
    expect(within(ventana).getByLabelText("Memorando u oficio de IG-002-11-DIC-2026")).toHaveValue("Propio");
    expect(within(ventana).getByLabelText("Motivo de IG-002-11-DIC-2026")).toHaveValue("Motivo 1");
    expect(within(ventana).getByLabelText("Memorando u oficio de IG-003-11-DIC-2026")).toHaveValue("M-1");
    expect(within(ventana).getByText("3 de 3 completos")).toBeInTheDocument();
  });

  it("pegar varias filas de Excel en Memorando llena hacia abajo", async () => {
    const usuario = userEvent.setup();
    render(<Arnes inicial={[sin(), sin(), sin()]} />);
    await usuario.click(screen.getByRole("button", { name: "Completar" }));
    const ventana = screen.getByRole("dialog");
    const celda = within(ventana).getByLabelText("Memorando u oficio de IG-001-11-DIC-2026");
    const pegado = createEvent.paste(celda, {
      clipboardData: { getData: () => "M-1\tMotivo 1\nM-2\tMotivo 2\nM-3\tMotivo 3" },
    });
    fireEvent(celda, pegado);
    expect(pegado.defaultPrevented).toBe(true);
    expect(within(ventana).getByLabelText("Memorando u oficio de IG-003-11-DIC-2026")).toHaveValue("M-3");
    expect(within(ventana).getByLabelText("Motivo de IG-002-11-DIC-2026")).toHaveValue("Motivo 2");
    expect(chip("IG-003")).toHaveAttribute("data-completo", "si");
  });

  it("sin Inspección el selector de la ventana se apaga y los campos siguen", async () => {
    const usuario = userEvent.setup();
    render(<Arnes inicial={[sin()]} disponible={false} />);
    await usuario.click(screen.getByRole("button", { name: "Completar" }));
    const ventana = screen.getByRole("dialog");
    expect(within(ventana).getByLabelText("Trámite de IG-001-11-DIC-2026")).toBeDisabled();
    expect(within(ventana).getByLabelText("Memorando u oficio de IG-001-11-DIC-2026")).toBeEnabled();
  });
});
