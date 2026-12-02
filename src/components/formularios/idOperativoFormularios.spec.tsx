/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Formularios y catálogos
 * Archivo: idOperativoFormularios.spec.tsx
 * Responsabilidad: Fijar la columna «Id Operativo» y la configuración del Id en el cajón de edición.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * «Prefijo fijo: OCF» o «Tipo elegible: OC / IC» con un Id de ejemplo; el cajón pasa un formulario a
 * tipo elegible con su lista de tipos y la regla, y lo guarda por su propio endpoint.
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AdminFormulariosPage from "../../pages/AdminFormulariosPage.tsx";
import type { FormularioAdmin } from "../../interfaces/Formulario.ts";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { FormulariosAdminService } from "../../services/formulariosAdmin.service.ts";

vi.mock("../../services/formulariosAdmin.service.ts", () => ({
  FormulariosAdminService: {
    listar: vi.fn(),
    obtenerPaleta: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    actualizarIdOperativo: vi.fn(),
    darDeBaja: vi.fn(),
  },
}));
vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: {
    obtenerCatalogosAdmin: vi.fn(),
    // El recurso de áreas (2026-12-01): estas pruebas no hablan de áreas.
    obtenerAreas: vi.fn(() => Promise.reject(new Error("sin lectura"))),
    reemplazarAreas: vi.fn(),
  },
}));

const servicio = vi.mocked(FormulariosAdminService);

const formulario = (parcial: Partial<FormularioAdmin>): FormularioAdmin => ({
  id: 1,
  numero: 1,
  codigo: "FIJOS",
  nombre: "OPERATIVOS DE CONTROL FIJOS",
  colorFondo: "#A2C4C9",
  colorAcento: "#000000",
  colorNombre: "Verde azulado",
  rolDueno: "DMIP_OPERATIVOS",
  politicaVehiculo: "NO_APLICA",
  condicionanteNoct: false,
  esPatrulla: false,
  capturaLibrePunto: false,
  capturaLibreTipo: true,
  puntoManual: true,
  filtraPersonalPorRol: true,
  tipoControlMultiple: true,
  variosPorPersona: false,
  cantidadPorPersona: false,
  orden: 1,
  activo: true,
  areas: ["OPERATIVOS"],
  prefijo: "OCF",
  prefijoMostrado: "OCF",
  prefijos: [{ prefijo: "OCF", area: null, predeterminado: true, adicional: false }],
  tipoTransportePorDefecto: "PROPIOS_MEDIOS",
  idOperativo: { modo: "PREFIJO_FIJO", tipos: [], regla: null },
  ...parcial,
});

const FIJOS = formulario({});
const DMIT = formulario({
  id: 7,
  numero: 7,
  codigo: "DMIT",
  nombre: "OPERATIVOS E INTERVENCIONES DMIT-DMIP",
  colorFondo: "#F9CB9C",
  colorNombre: "Naranja",
  rolDueno: "DMIT_INSTRUCTOR",
  prefijo: "OC",
  prefijoMostrado: "OC",
  prefijos: [{ prefijo: "OC", area: null, predeterminado: true, adicional: false }],
  idOperativo: {
    modo: "TIPO_ELEGIBLE",
    tipos: [
      { codigo: "OC", nombre: "Operativo de Control", orden: 1, activo: true },
      { codigo: "IC", nombre: "Intervención de Control", orden: 2, activo: true },
    ],
    regla: {
      criterio: "INSTITUCIONES_EXACTAS",
      institucionIds: [371],
      tipoSiCumple: "IC",
      tipoEnOtroCaso: "OC",
    },
  },
});

const filaDe = (texto: RegExp) => {
  const tabla = screen.getByRole("table", { name: "Formularios del cuadro" });
  const fila = within(tabla).getByText(texto).closest("tr");
  if (!fila) throw new Error(`Sin fila para ${String(texto)}`);
  return fila;
};

const abrirPantalla = async () => {
  render(
    <MemoryRouter>
      <AdminFormulariosPage />
    </MemoryRouter>,
  );
  await screen.findByRole("table", { name: "Formularios del cuadro" });
};

beforeEach(() => {
  servicio.listar.mockResolvedValue([FIJOS, DMIT]);
  servicio.obtenerPaleta.mockResolvedValue([
    { nombre: "Verde azulado", fondo: "#A2C4C9", acento: "#000000" },
  ]);
  vi.mocked(CatalogoCuadroService.obtenerCatalogosAdmin).mockResolvedValue({
    zonales: [],
    puntos: [],
    tiposControl: [],
    instituciones: [
      { id: 371, sigla: "AMC", nombre: "Agencia Metropolitana de Control", formularioId: 7 },
      { id: 374, sigla: "PPNN", nombre: "Policía Nacional", formularioId: 7 },
    ],
    capturaLibrePunto: false,
    capturaLibreTipo: false,
    tipoControlMultiple: false,
    variosPorPersona: false,
    cantidadPorPersona: false,
    puntoManual: false,
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Formularios del cuadro · Id Operativo (2026-11-18)", () => {
  it("la columna «Id Operativo» dice el modo y un Id de ejemplo", async () => {
    await abrirPantalla();

    expect(within(filaDe(/OPERATIVOS DE CONTROL FIJOS/)).getByText("Prefijo fijo: OCF")).toBeInTheDocument();
    expect(within(filaDe(/OPERATIVOS DE CONTROL FIJOS/)).getByText(/^OCF-001-/)).toBeInTheDocument();
    const dmit = filaDe(/OPERATIVOS E INTERVENCIONES DMIT-DMIP/);
    expect(within(dmit).getByText("Tipo elegible: OC / IC")).toBeInTheDocument();
    expect(within(dmit).getByText(/^OC-001-/)).toBeInTheDocument();
    expect(within(dmit).getByText(/^IC-001-/)).toBeInTheDocument();
  });

  it("pasa un formulario a tipo elegible y lo guarda por su propio endpoint, sin tocar lo demás", async () => {
    servicio.actualizarIdOperativo.mockResolvedValue(FIJOS);
    await abrirPantalla();

    await userEvent.click(screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    expect(within(cajon).getByText("Sin cambios pendientes")).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("radio", { name: /Tipo elegible por el usuario/ }));
    // Propone el prefijo actual como primer tipo; falta su nombre.
    expect(within(cajon).getByLabelText("Código del tipo 1")).toHaveValue("OCF");
    await userEvent.type(within(cajon).getByLabelText("Nombre del tipo 1"), "Operativo fijo");
    expect(within(cajon).getByText("Cambios sin guardar")).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar cambios" }));

    expect(servicio.actualizar).not.toHaveBeenCalled();
    expect(servicio.actualizarIdOperativo).toHaveBeenCalledWith("FIJOS", {
      modo: "TIPO_ELEGIBLE",
      tipos: [{ codigo: "OCF", nombre: "Operativo fijo", orden: 1, activo: true }],
      regla: null,
    });
  });

  it("muestra los tipos y la regla del formulario 7, y no deja guardar sin tipos activos", async () => {
    await abrirPantalla();

    await userEvent.click(
      screen.getByRole("button", { name: "Editar 7. OPERATIVOS E INTERVENCIONES DMIT-DMIP" }),
    );
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    expect(within(cajon).getByRole("radio", { name: /Tipo elegible por el usuario/ })).toBeChecked();
    expect(within(cajon).getByLabelText("Código del tipo 2")).toHaveValue("IC");
    expect(within(cajon).getByRole("checkbox", { name: /Regla por defecto/ })).toBeChecked();

    // Apagar los dos tipos deja la configuración inválida: el pie lo dice y no se envía.
    await userEvent.click(within(cajon).getByRole("switch", { name: "Tipo OC activo" }));
    await userEvent.click(within(cajon).getByRole("switch", { name: "Tipo IC activo" }));
    expect(within(cajon).getByRole("alert")).toHaveTextContent("Debe quedar al menos un tipo activo.");
    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar cambios" }));
    expect(servicio.actualizarIdOperativo).not.toHaveBeenCalled();
  });

  it("un formulario que numera por área no ofrece el tipo elegible", async () => {
    servicio.listar.mockResolvedValue([
      formulario({
        codigo: "INSP",
        numero: 8,
        nombre: "INSPECCIONES",
        variosPorPersona: true,
        prefijo: null,
        prefijoMostrado: "IG",
        prefijos: [{ prefijo: "IG", area: "GENERAL", predeterminado: false, adicional: false }],
      }),
    ]);
    await abrirPantalla();

    await userEvent.click(screen.getByRole("button", { name: "Editar 8. INSPECCIONES" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    expect(within(cajon).getByRole("radio", { name: /Tipo elegible por el usuario/ })).toBeDisabled();
  });
});
