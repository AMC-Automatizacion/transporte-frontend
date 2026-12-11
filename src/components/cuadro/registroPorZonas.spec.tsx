/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro por zonas del formulario 8
 * Archivo: registroPorZonas.spec.tsx
 * Responsabilidad: Verificar las decisiones del bloque «3 · Zonas» dentro de `FormOperativo`.
 * Fecha: 2026-10-28
 *
 * QUÉ SE PRUEBA. Con `cantidadPorZona` en el catálogo (hoy el 8): sin persona, la derecha solo
 * invita a elegirla; al elegirla, la Zona 1 toma su zonal del Maestro y se marca como principal;
 * «Agregar zona» copia instituciones y tipo de control; una zonal no se repite; el pie dice lo que
 * falta y Registrar queda apagado; completo, «Listo para registrar · 1 persona · … · N
 * identificadores». Sin `cantidadPorZona`, el formulario sigue como siempre.
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import FormOperativo from "./FormOperativo.tsx";
import type { PersonaAgregada } from "./SelectorPersonal.tsx";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import { nombreDePersona, type PersonaElegible } from "../../interfaces/Personal.ts";
import { mensaje } from "../../utils/mensaje.ts";
import { conPersonaReemplazada } from "../../utils/personal.util.ts";

// Inspección no responde en las pruebas: las filas van sin trámite (2026-12-10).
vi.mock("../../hooks/useTramitesInspeccion.ts", () => ({
  useTramitesInspeccion: () => ({
    cargando: false,
    disponible: false,
    motivo: "El sistema de Inspección no respondió.",
    porPersona: new Map(),
  }),
}));

const DELICIA = 4;
const CALDERON = 7;

const CATALOGOS: CatalogosFormulario = {
  zonales: [
    { id: DELICIA, codigo: "ZD", nombre: "La Delicia" },
    { id: CALDERON, codigo: "ZC", nombre: "Calderón" },
  ],
  puntos: [
    { id: 40, formularioId: 8, nombre: "AMC La Delicia", zonalId: DELICIA },
    { id: 70, formularioId: 8, nombre: "AMC Calderón", zonalId: CALDERON },
  ],
  tiposControl: [{ id: 30, nombre: "CCF / ITCC", formularioId: 8 }],
  instituciones: [{ id: 9, formularioId: 8, sigla: "AMC", nombre: "AMC" }],
  capturaLibrePunto: false,
  capturaLibreTipo: false,
  tipoControlMultiple: true,
  variosPorPersona: true,
  cantidadPorPersona: true,
  puntoManual: false,
  maxPersonas: 1,
  elegirUnaArea: true,
  cantidadPorZona: true,
  prefijosPorArea: [
    { area: "GENERAL", prefijo: "IG" },
    { area: "TECNICO", prefijo: "IT" },
  ],
};

const NICOLE: PersonaElegible = {
  id: 1,
  apellidos: "SALTOS VISCARRA",
  nombres: "NICOLE ESTEFANY",
  area: "GENERAL",
  cargo: "Inspector General",
  elegible: true,
  motivo: null,
  zonalId: DELICIA,
};

/** La página en pequeño: guarda la persona y monta el formulario del alta. */
const Arnes = ({
  catalogos = CATALOGOS,
  onGuardar = vi.fn(),
}: {
  catalogos?: CatalogosFormulario;
  onGuardar?: () => void;
}) => {
  const [agregadas, setAgregadas] = useState<PersonaAgregada[]>([]);
  const comoAgregada = (persona: PersonaElegible): PersonaAgregada => ({
    funcionarioId: persona.id,
    nombre: nombreDePersona(persona),
    telefono: null,
    area: persona.area,
    horaInicio: "08:00",
    horaFin: "16:30",
    cantidad: 1,
  });
  return (
    <FormOperativo
      variante="drawer"
      formularioCodigo="INSP"
      catalogos={catalogos}
      puntos={[]}
      cargandoPuntos={false}
      onZonalesElegidas={vi.fn()}
      candidatos={[NICOLE]}
      cargandoPersonal={false}
      personalAgregado={agregadas}
      onAgregarPersona={(persona) => setAgregadas([comoAgregada(persona)])}
      onRetirarPersona={() => setAgregadas([])}
      onReemplazarPersona={(salienteId, entrante) =>
        setAgregadas((antes) => conPersonaReemplazada(antes, salienteId, entrante))
      }
      onCambiarHorarioPersona={vi.fn()}
      avisoPersonal={null}
      bloqueado={false}
      guardando={false}
      onGuardar={onGuardar}
      vistaPrevia={{ prefijo: "IG", siguiente: 30 }}
      tipoTransportePorDefecto="COMPLETO"
    />
  );
};

const elegirANicole = async (usuario: ReturnType<typeof userEvent.setup>) => {
  await usuario.click(screen.getByRole("radio", { name: /Inspector General/ }));
  await usuario.click(screen.getAllByRole("button", { name: /Agregar/ })[0]);
};

describe("registro por zonas del formulario 8 (2026-10-28)", () => {
  it("sin persona, la derecha solo invita a elegir el tipo y la persona", () => {
    render(<Arnes />);
    expect(
      screen.getByText("Elija primero el tipo de personal y la persona."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Zona 1" })).toBeNull();
  });

  it("al elegir la persona, la Zona 1 toma su zonal del Maestro y es la principal", async () => {
    const usuario = userEvent.setup();
    render(<Arnes />);
    await elegirANicole(usuario);

    const zona1 = screen.getByRole("region", { name: "Zona 1" });
    expect(zona1.querySelector(`[data-elegida="${DELICIA}"]`)).toHaveTextContent("La Delicia");
    // Su único punto se propone solo.
    expect(zona1.querySelector('[data-elegida="40"]')).toHaveTextContent("AMC La Delicia");
    expect(
      within(zona1).getByText("✓ Su zonal (del Maestro) · principal para transporte"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Zonal en el Maestro: La Delicia/)).toBeInTheDocument();
    expect(within(zona1).getByText("IG-030")).toBeInTheDocument();
  });

  it("«Agregar zona» suma una tarjeta con cantidad 1 que copia instituciones y tipo, y no repite la zonal", async () => {
    const usuario = userEvent.setup();
    render(<Arnes />);
    await elegirANicole(usuario);
    const zona1 = screen.getByRole("region", { name: "Zona 1" });
    await usuario.click(within(zona1).getByLabelText(/Instituciones/));
    await usuario.click(screen.getByRole("option", { name: /^AMC$/ }));

    await usuario.click(screen.getByRole("button", { name: "Agregar zona" }));

    const zona2 = screen.getByRole("region", { name: "Zona 2" });
    expect(within(zona2).getByLabelText("Cantidad de la zona 2")).toHaveValue(1);
    expect(within(zona2).getByText("AMC")).toBeInTheDocument();
    // La Delicia ya es de la Zona 1: el buscador de la Zona 2 no la ofrece.
    await usuario.click(within(zona2).getByRole("combobox", { name: /^Zonal/ }));
    expect(screen.queryByRole("option", { name: "La Delicia" })).toBeNull();
  });

  it("el pie dice lo que falta y Registrar queda apagado; completo, dice persona, zonas e identificadores", async () => {
    const usuario = userEvent.setup();
    render(<Arnes />);
    expect(screen.getByText(/Falta: tipo de personal y persona/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar operativo" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await elegirANicole(usuario);
    expect(screen.getByText(/Zona 1: instituciones, tipo de control/)).toBeInTheDocument();

    const zona1 = screen.getByRole("region", { name: "Zona 1" });
    await usuario.click(within(zona1).getByLabelText(/Instituciones/));
    await usuario.click(screen.getByRole("option", { name: /^AMC$/ }));
    await usuario.click(within(zona1).getByLabelText(/Tipo de control/));
    await usuario.click(screen.getByRole("option", { name: /CCF \/ ITCC/ }));

    expect(
      screen.getByText(
        "Listo para registrar · 1 persona · Completo · 1 zona · 1 identificador",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar operativo" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("los demás formularios siguen con Zonales, Punto e Instituciones de siempre", () => {
    render(<Arnes catalogos={{ ...CATALOGOS, cantidadPorZona: false }} />);
    expect(screen.queryByText(/3 · Zonas/)).toBeNull();
    expect(screen.queryByText("Elija primero el tipo de personal y la persona.")).toBeNull();
    expect(screen.getByLabelText(/Punto de encuentro/)).toBeInTheDocument();
  });
});

describe("trámite por operativo del formulario 8 en una ventana (2026-12-10)", () => {
  const completarZona1 = async (usuario: ReturnType<typeof userEvent.setup>) => {
    await elegirANicole(usuario);
    const zona1 = screen.getByRole("region", { name: "Zona 1" });
    await usuario.click(within(zona1).getByLabelText(/Instituciones/));
    await usuario.click(screen.getByRole("option", { name: /^AMC$/ }));
    await usuario.click(within(zona1).getByLabelText(/Tipo de control/));
    await usuario.click(screen.getByRole("option", { name: /CCF \/ ITCC/ }));
    for (let i = 0; i < 4; i += 1) await usuario.click(within(zona1).getByRole("button", { name: "Sumar" }));
    return zona1;
  };

  it("una línea de resumen por zona; lo escrito en la ventana cambia al instante la línea y la barra", async () => {
    const usuario = userEvent.setup();
    render(<Arnes catalogos={{ ...CATALOGOS, tramitePorIdentificador: true }} />);
    const zona1 = await completarZona1(usuario);

    expect(within(zona1).getByText("0 de 5 completos")).toBeInTheDocument();
    expect(screen.getAllByText("El sistema de Inspección no respondió.", { exact: false })).toHaveLength(1);
    expect(screen.getByText(/falta memorando\/motivo en IG-030, IG-031, IG-032 y 2 más/)).toBeInTheDocument();

    await usuario.click(within(zona1).getByRole("button", { name: "Completar" }));
    const ventana = screen.getByRole("dialog");
    await usuario.type(within(ventana).getByLabelText("Memorando u oficio de IG-030"), "M-1");
    await usuario.type(within(ventana).getByLabelText("Motivo de IG-030"), "Motivo 1");

    expect(within(zona1).getByText("1 de 5 completos")).toBeInTheDocument();
    expect(screen.getByText(/falta memorando\/motivo en IG-031, IG-032, IG-033 y 1 más/)).toBeInTheDocument();

    await usuario.click(within(ventana).getByRole("button", { name: "Copiar la primera fila a las vacías" }));
    expect(within(zona1).getByText("5 de 5 completos")).toBeInTheDocument();
    expect(screen.queryByText(/falta memorando\/motivo/)).toBeNull();
  });

  it("bajar la cantidad con datos en los ids que salen pide confirmar; cancelar no quita nada", async () => {
    const usuario = userEvent.setup();
    const confirmar = vi.spyOn(mensaje, "confirmar").mockResolvedValue(false);
    render(<Arnes catalogos={{ ...CATALOGOS, tramitePorIdentificador: true }} />);
    const zona1 = await completarZona1(usuario);

    // Sin datos en el último, baja sin preguntar.
    await usuario.click(within(zona1).getByRole("button", { name: "Restar" }));
    expect(confirmar).not.toHaveBeenCalled();
    expect(within(zona1).getByText("0 de 4 completos")).toBeInTheDocument();

    await usuario.click(within(zona1).getByRole("button", { name: "Completar" }));
    const ventana = screen.getByRole("dialog");
    await usuario.type(within(ventana).getByLabelText("Memorando u oficio de IG-033"), "M-4");
    await usuario.click(within(ventana).getByRole("button", { name: "Listo" }));

    await usuario.click(within(zona1).getByRole("button", { name: "Restar" }));
    expect(confirmar).toHaveBeenCalledWith(expect.objectContaining({ titulo: "¿Quitar operativos con datos?" }));
    expect(within(zona1).getByText("0 de 4 completos")).toBeInTheDocument();
    confirmar.mockRestore();
  });
});
