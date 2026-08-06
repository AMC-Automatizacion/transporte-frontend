/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: personal.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz, y el filtrado.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * LOS CASOS 3 Y 4 SON LA MISMA REGLA VISTA DOS VECES: ninguna información depende solo
 * del color. Una fila atenuada y un distintivo naranja son indistinguibles de lo normal
 * para quien no percibe bien el contraste, y en un maestro de personal confundir activo
 * con inactivo significa convocar a alguien que ya no trabaja aquí.
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import TablaPersonal from "./TablaPersonal.tsx";
import { esquemaAusencia } from "../../config/validationSchemas.ts";
import type { Disponibilidad, Funcionario } from "../../interfaces/Personal.ts";
import {
  SITUACIONES_DE_AUSENCIA,
  ausenciaVigente,
  filtrarPersonal,
  hayFiltrosDePersonal,
} from "../../utils/personal.util.ts";

const HOY = "2026-07-31";

const funcionario = (parcial: Partial<Funcionario> = {}): Funcionario => ({
  id: 1,
  cedula: "1712345678",
  apellidos: "YUNDA",
  nombres: "JESSICA",
  telefono: "0987150000",
  cargo: "Agente de control metropolitano",
  area: "GENERAL",
  tipoContrato: "OCASIONAL",
  direccion: "DMIP_OPERATIVOS",
  activo: true,
  ...parcial,
});

const ausencia = (parcial: Partial<Disponibilidad> = {}): Disponibilidad => ({
  id: 10,
  estado: "VACACIONES",
  desde: "2026-07-28",
  hasta: "2026-08-08",
  motivo: null,
  registradoPor: 1,
  ...parcial,
});

const propiedades = {
  hoy: HOY,
  seleccionadoId: null,
  onSeleccionar: vi.fn(),
  onEditar: vi.fn(),
  onDarDeBaja: vi.fn(),
  mensajeVacio: "Sin registros",
};

describe("caso 3 · la ausencia vigente se lee, no solo se ve", () => {
  it("el distintivo dice la situación y hasta cuándo", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [ausencia()] }}
      />,
    );

    const distintivo = screen.getByText("Vacaciones hasta el 2026-08-08");

    expect(distintivo.className).toContain("badge-warning");
  });

  it("el motivo, que puede ser de salud, va en el texto emergente y no en la fila", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{
          1: [ausencia({ estado: "REPOSO_MEDICO", motivo: "Cirugía programada" })],
        }}
      />,
    );

    expect(
      screen.getByText("Reposo médico hasta el 2026-08-08"),
    ).toHaveAttribute("title", "Cirugía programada");
    // No se imprime en la celda: la fila la puede ver cualquiera que pase por detrás.
    expect(screen.queryByText("Cirugía programada")).toBeNull();
  });

  it("sin ausencias consultadas todavía, no se afirma que esté activo", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{}}
      />,
    );

    expect(screen.getByText("Consultando…")).toBeInTheDocument();
    expect(screen.queryByText("Activo")).toBeNull();
  });

  it("consultadas y sin periodo vigente, dice «Activo»", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(screen.getByText("Activo")).toBeInTheDocument();
  });
});

describe("caso 4 · el funcionario inactivo se atenúa Y se rotula", () => {
  it("la fila lleva `opacity-60` y además el distintivo «Inactivo»", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ activo: false })]}
        ausencias={{ 1: [] }}
      />,
    );

    const fila = screen.getAllByRole("row")[1];

    expect(fila.className).toContain("opacity-60");
    expect(within(fila).getByText("Inactivo")).toBeInTheDocument();
  });

  it("no se puede volver a dar de baja a quien ya lo está, y se dice por qué", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ activo: false })]}
        ausencias={{ 1: [] }}
      />,
    );

    const boton = screen.getByRole("button", { name: "Dar de baja" });

    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute(
      "title",
      "Esta ficha ya está fuera del maestro.",
    );
  });

  it("la cédula y el teléfono se muestran: es la única pantalla que los tiene", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(screen.getByText("1712345678")).toBeInTheDocument();
    expect(screen.getByText("0987150000")).toBeInTheDocument();
  });

  it("cada fila ofrece editar, ausencias y baja", async () => {
    const editar = vi.fn();

    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
        onEditar={editar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(editar).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });
});

describe("ausenciaVigente · los extremos entran", () => {
  it("el primer día cuenta", () => {
    expect(ausenciaVigente([ausencia()], "2026-07-28")).not.toBeNull();
  });

  it("el último día también: quien está de permiso lo está el día entero", () => {
    expect(ausenciaVigente([ausencia()], "2026-08-08")).not.toBeNull();
  });

  it("el día siguiente ya no", () => {
    expect(ausenciaVigente([ausencia()], "2026-08-09")).toBeNull();
  });

  it("una ausencia de un solo día se reconoce", () => {
    const unDia = ausencia({ desde: "2026-07-31", hasta: "2026-07-31" });

    expect(ausenciaVigente([unDia], HOY)).not.toBeNull();
  });
});

describe("los filtros del maestro", () => {
  const maestro = [
    funcionario({ id: 1, apellidos: "YUNDA", area: "GENERAL", activo: true }),
    funcionario({
      id: 2,
      cedula: "1798765432",
      apellidos: "REDROVÁN",
      nombres: "CARLA",
      area: "TECNICO",
      tipoContrato: "NOMBRAMIENTO",
      activo: false,
    }),
  ];

  it("la búsqueda ignora las tildes", () => {
    expect(filtrarPersonal(maestro, { busqueda: "redrovan" })).toHaveLength(1);
  });

  it("busca también por cédula y por cargo", () => {
    expect(filtrarPersonal(maestro, { busqueda: "1798765" })).toHaveLength(1);
    expect(filtrarPersonal(maestro, { busqueda: "agente" })).toHaveLength(2);
  });

  it("los filtros se acumulan", () => {
    expect(
      filtrarPersonal(maestro, { area: "TECNICO", estado: "activos" }),
    ).toHaveLength(0);
    expect(
      filtrarPersonal(maestro, { area: "TECNICO", estado: "inactivos" }),
    ).toHaveLength(1);
  });

  it("el filtro de contrato distingue nombramiento de ocasional", () => {
    expect(
      filtrarPersonal(maestro, { contrato: "NOMBRAMIENTO" }),
    ).toHaveLength(1);
  });

  it("sin filtros no se descarta nada", () => {
    expect(filtrarPersonal(maestro, {})).toHaveLength(2);
    expect(hayFiltrosDePersonal({ busqueda: "  " })).toBe(false);
    expect(hayFiltrosDePersonal({ area: "TECNICO" })).toBe(true);
  });
});

describe("el esquema de la ausencia", () => {
  const motivoDeRechazo = async (
    valores: Record<string, unknown>,
  ): Promise<string | null> => {
    try {
      await esquemaAusencia.validate(valores);
      return null;
    } catch (error: unknown) {
      return (error as { message: string }).message;
    }
  };

  const VALIDA = {
    estado: "VACACIONES",
    desde: "2026-08-01",
    hasta: "2026-08-15",
    motivo: "",
  };

  it("admite un rango correcto", async () => {
    expect(await motivoDeRechazo(VALIDA)).toBeNull();
  });

  it("rechaza que termine antes de empezar", async () => {
    const motivo = await motivoDeRechazo({
      ...VALIDA,
      desde: "2026-08-15",
      hasta: "2026-08-01",
    });

    expect(motivo).toContain("no puede terminar antes de empezar");
  });

  it("admite el mismo día de inicio y fin: es una ausencia de un día", async () => {
    expect(
      await motivoDeRechazo({
        ...VALIDA,
        desde: "2026-08-01",
        hasta: "2026-08-01",
      }),
    ).toBeNull();
  });

  it("MANTENIMIENTO no se ofrece: es de vehículos, no de personas", () => {
    expect(SITUACIONES_DE_AUSENCIA).not.toContain("MANTENIMIENTO");
    // Tampoco DISPONIBLE: quien vuelve al servicio **retira** el periodo.
    expect(SITUACIONES_DE_AUSENCIA).not.toContain("DISPONIBLE");
  });

  it("el solape NO está en el esquema: lo decide el servidor", async () => {
    // INV-14 depende de los demás periodos de esa persona, incluidos los que otro
    // administrador acabe de registrar. Llega como 409 y se muestra tal cual.
    const campos = Object.keys(esquemaAusencia.fields);

    expect(campos).not.toContain("funcionarioId");
    expect(campos).toEqual(["estado", "desde", "hasta", "motivo"]);
  });
});
