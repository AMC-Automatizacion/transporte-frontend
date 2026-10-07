/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y mantenimiento
 * Archivo: usabilidadDaf.spec.tsx
 * Responsabilidad: Verificar «Incompleto» y sus campos señalados, los garajes, y programar mantenimiento desde la fila.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import ModalConductor from "./ModalConductor.tsx";
import ModalMantenimiento, { AVISO_TAREA_TALLER } from "./ModalMantenimiento.tsx";
import PanelUbicaciones from "./PanelUbicaciones.tsx";
import TablaConductores from "./TablaConductores.tsx";
import type { Conductor, VehiculoDeLaFlota } from "../../interfaces/Transporte.ts";
import { faltantesDeConductor } from "../../utils/flota.util.ts";

vi.mock("../../services/transporte.service.ts", () => ({
  TransporteService: {
    consultarVehiculos: vi.fn(),
    listarMantenimientos: vi.fn(),
    registrarMantenimiento: vi.fn(),
    retirarMantenimiento: vi.fn(),
    consultarSemanaMantenimiento: vi.fn(),
  },
}));
vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { listarZonales: vi.fn().mockResolvedValue([]) },
}));
vi.mock("../../services/planificacion.service.ts", () => ({
  PlanificacionService: { cambiarEstadoMantenimiento: vi.fn() },
}));

import MantenimientoFlotaPage from "../../pages/MantenimientoFlotaPage.tsx";
import { TransporteService } from "../../services/transporte.service.ts";

const completo: Conductor = {
  id: 10,
  cedula: "1712345678",
  nombreCompleto: "LOOR ANA",
  telefono: null,
  licenciaTipo: "C",
  vehiculoHabitual: { id: 1, placa: "PBA-1234" },
  activo: true,
  sector: "NORTE",
  parqueaderoAutorizado: false,
  tipoContrato: "NOMBRAMIENTO",
};

describe("Flota · conductor incompleto", () => {
  it("lo que falta sigue la regla del servidor: sector, contrato y acta vigente si guarda en casa", () => {
    expect(faltantesDeConductor(completo, "2026-10-07")).toEqual([]);
    expect(
      faltantesDeConductor(
        { ...completo, sector: null, parqueaderoAutorizado: true, actaParqueaderoNumero: "A-1", actaParqueaderoDesde: "2026-01-01", actaParqueaderoHasta: "2026-06-30" },
        "2026-10-07",
      ),
    ).toEqual(["sector", "parqueadero"]);
  });

  it("muestra Sector, Contrato y Parqueadero, y «⚠ Incompleto» abre la edición", async () => {
    const usuario = userEvent.setup();
    const onEditar = vi.fn();
    const incompleto = { ...completo, id: 11, nombreCompleto: "PÉREZ JUAN", tipoContrato: null };
    render(
      <TablaConductores
        conductores={[completo, incompleto]}
        procesando={false}
        onEditar={onEditar}
        onDarDeBaja={vi.fn()}
        mensajeVacio="Sin datos"
      />,
    );

    expect(screen.getByRole("columnheader", { name: "Sector" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Contrato" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Parqueadero" })).toBeInTheDocument();
    expect(screen.getByText("Sin contrato")).toBeInTheDocument();

    const distintivos = screen.getAllByRole("button", { name: "⚠ Incompleto" });
    expect(distintivos).toHaveLength(1);
    expect(distintivos[0]).toHaveAttribute("title", "Falta: contrato");
    await usuario.click(distintivos[0]);
    expect(onEditar).toHaveBeenCalledWith(incompleto);
  });
});

describe("Flota · garajes", () => {
  const ubicaciones = [
    { id: 1, nombre: "CALDERÓN", activo: true, garajeAutorizado: true, zonalId: 4, zonal: { id: 4, nombre: "Calderón" } },
    { id: 2, nombre: "MATRIZ", activo: true, garajeAutorizado: true, zonalId: null, zonal: null },
  ];

  it("un nombre repetido (sin importar tildes ni mayúsculas) no se envía y lo dice", async () => {
    const usuario = userEvent.setup();
    const onCrear = vi.fn();
    render(
      <PanelUbicaciones ubicaciones={ubicaciones} cargando={false} procesando={false} onCrear={onCrear} onDesactivar={vi.fn()} />,
    );

    const nombre = screen.getByPlaceholderText("Ej.: Eloy Alfaro");
    await usuario.type(nombre, "  calderon {Enter}");

    expect(screen.getByRole("alert")).toHaveTextContent("Ya existe un garaje con ese nombre.");
    expect(screen.getByRole("button", { name: "Agregar garaje" })).toBeDisabled();
    expect(onCrear).not.toHaveBeenCalled();
  });

  it("la columna «Zonal» dice «Sin zonal» para la Matriz", () => {
    render(
      <PanelUbicaciones ubicaciones={ubicaciones} cargando={false} procesando={false} onCrear={vi.fn()} onDesactivar={vi.fn()} />,
    );

    const filaMatriz = screen.getByText("MATRIZ").closest("tr");
    expect(filaMatriz).not.toBeNull();
    expect(within(filaMatriz as HTMLElement).getByText("Sin zonal")).toBeInTheDocument();
    expect(screen.getByText("Calderón")).toBeInTheDocument();
  });

  it("versión consolidada: el alta no ofrece «Garaje autorizado» y todo garaje nace autorizado, aun sin zonal", async () => {
    const usuario = userEvent.setup();
    const onCrear = vi.fn();
    render(
      <PanelUbicaciones ubicaciones={ubicaciones} cargando={false} procesando={false} onCrear={onCrear} onDesactivar={vi.fn()} />,
    );

    expect(screen.queryByRole("checkbox", { name: "Garaje autorizado" })).toBeNull();
    await usuario.type(screen.getByPlaceholderText("Ej.: Eloy Alfaro"), "Quitumbe{Enter}");

    expect(onCrear).toHaveBeenCalledWith("Quitumbe", { garajeAutorizado: true, zonalId: null });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

const VEHICULO: VehiculoDeLaFlota = {
  id: 80,
  placa: "PMA7056",
  descripcion: "Camioneta",
  utilizable: true,
  motivo: null,
};

describe("Mantenimiento · programar", () => {
  it("con hora de la cita avisa que se creará la tarea «Llevar a taller»", async () => {
    const usuario = userEvent.setup();
    render(
      <ModalMantenimiento abierto vehiculo={VEHICULO} guardando={false} aviso={null} onGuardar={vi.fn()} onCancelar={vi.fn()} />,
    );

    expect(screen.queryByText(AVISO_TAREA_TALLER)).toBeNull();
    await usuario.type(screen.getByLabelText(/Hora de la cita/), "08:00");
    expect(screen.getByText(AVISO_TAREA_TALLER)).toBeInTheDocument();
  });

  it("«Programar mantenimiento» es la acción principal: abre el modal y pide elegir la placa", async () => {
    const usuario = userEvent.setup();
    vi.mocked(TransporteService.consultarVehiculos).mockResolvedValue([VEHICULO]);
    vi.mocked(TransporteService.consultarSemanaMantenimiento).mockResolvedValue([
      {
        vehiculoId: 80,
        placa: "PMA7056",
        dias: Array.from({ length: 7 }, (_, i) => ({
          fecha: `2026-10-${String(7 + i).padStart(2, "0")}`,
          estado: i === 1 ? ("EN_TALLER" as const) : null,
        })),
      },
    ]);
    vi.mocked(TransporteService.registrarMantenimiento).mockResolvedValue(
      {} as Awaited<ReturnType<typeof TransporteService.registrarMantenimiento>>,
    );
    render(
      <MemoryRouter initialEntries={["/?fecha=2026-10-07"]}>
        <MantenimientoFlotaPage />
      </MemoryRouter>,
    );

    // La semana: el estado en palabras.
    expect(await screen.findByText("En taller")).toBeInTheDocument();

    await usuario.click(await screen.findByRole("button", { name: "Programar mantenimiento" }));
    const modal = await screen.findByRole("dialog", { name: "Programar mantenimiento" });
    await usuario.click(within(modal).getByRole("button", { name: /Registrar parada/ }));
    expect(await within(modal).findByText("Elija el vehículo que va al taller.")).toBeInTheDocument();
    expect(TransporteService.registrarMantenimiento).not.toHaveBeenCalled();

    await usuario.selectOptions(within(modal).getByLabelText("Vehículo"), "80");
    await usuario.click(within(modal).getByRole("button", { name: /Registrar parada/ }));
    expect(TransporteService.registrarMantenimiento).toHaveBeenCalledWith(
      80,
      expect.objectContaining({ desde: "2026-10-07", hasta: "2026-10-07" }),
    );
  });
});

describe("Flota · «Incompleto» abre la edición con lo que falta señalado (2026-10-06)", () => {
  it("borde de error y «Falta este dato» en cada faltante, foco en el primero; se apaga al completarlo", async () => {
    const usuario = userEvent.setup();
    render(
      <ModalConductor
        abierto
        conductor={{ ...completo, sector: null, tipoContrato: null }}
        vehiculos={[]}
        guardando={false}
        aviso={null}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const sector = screen.getByLabelText("Sector donde vive");
    const contrato = screen.getByLabelText("Tipo de contrato");
    expect(sector).toHaveClass("select-error");
    expect(contrato).toHaveClass("select-error");
    expect(screen.getAllByText("Falta este dato")).toHaveLength(2);
    await waitFor(() => expect(sector).toHaveFocus());

    await usuario.selectOptions(sector, "SUR");
    expect(sector).not.toHaveClass("select-error");
    expect(screen.getAllByText("Falta este dato")).toHaveLength(1);
  });

  it("un conductor completo no señala nada", () => {
    render(
      <ModalConductor abierto conductor={completo} vehiculos={[]} guardando={false} aviso={null} onGuardar={vi.fn()} onCancelar={vi.fn()} />,
    );
    expect(screen.queryByText("Falta este dato")).toBeNull();
  });
});

describe("Flota · garajes autorizados (2026-10-06)", () => {
  const base = { activo: true, zonalId: null, zonal: null };

  it("con todos autorizados la columna se oculta, se dice en palabras y la autorización se quita desde la fila", async () => {
    const usuario = userEvent.setup();
    const onActualizar = vi.fn();
    render(
      <PanelUbicaciones
        ubicaciones={[{ ...base, id: 1, nombre: "MATRIZ", garajeAutorizado: true }]}
        cargando={false}
        procesando={false}
        onCrear={vi.fn()}
        onDesactivar={vi.fn()}
        onActualizar={onActualizar}
      />,
    );

    expect(screen.getByRole("heading", { name: "Garajes autorizados" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Garaje autorizado" })).toBeNull();
    expect(screen.getByText(/Todos los garajes vigentes están autorizados/)).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Quitar autorización" }));
    expect(onActualizar).toHaveBeenCalledWith(1, { garajeAutorizado: false });
  });

  it("si alguno no está autorizado, la columna vuelve", () => {
    render(
      <PanelUbicaciones
        ubicaciones={[
          { ...base, id: 1, nombre: "MATRIZ", garajeAutorizado: true },
          { ...base, id: 2, nombre: "CASA", garajeAutorizado: false },
        ]}
        cargando={false}
        procesando={false}
        onCrear={vi.fn()}
        onDesactivar={vi.fn()}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Garaje autorizado" })).toBeInTheDocument();
  });
});

describe("Mantenimiento · «Programar» desde la fila (2026-10-06)", () => {
  it("abre el formulario con la placa de esa fila ya elegida", async () => {
    const usuario = userEvent.setup();
    const otro: VehiculoDeLaFlota = { ...VEHICULO, id: 81, placa: "PMA7057" };
    vi.mocked(TransporteService.consultarVehiculos).mockResolvedValue([VEHICULO, otro]);
    vi.mocked(TransporteService.consultarSemanaMantenimiento).mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/?fecha=2026-10-07"]}>
        <MantenimientoFlotaPage />
      </MemoryRouter>,
    );

    await usuario.click(
      await screen.findByRole("button", { name: "Programar mantenimiento de PMA7057" }),
    );
    const modal = await screen.findByRole("dialog", { name: "Programar mantenimiento" });
    expect(within(modal).getByLabelText("Vehículo")).toHaveValue("81");
  });

  it("las flechas de semana se leen: «Anterior» y «Siguiente»", async () => {
    vi.mocked(TransporteService.consultarVehiculos).mockResolvedValue([VEHICULO]);
    vi.mocked(TransporteService.consultarSemanaMantenimiento).mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/?fecha=2026-10-07"]}>
        <MantenimientoFlotaPage />
      </MemoryRouter>,
    );

    const anterior = await screen.findByRole("button", { name: "Semana anterior" });
    expect(anterior).toHaveTextContent("Anterior");
    expect(anterior).toHaveClass("btn-sm", "app-modules-panel-action");
    expect(screen.getByRole("button", { name: "Semana siguiente" })).toHaveTextContent("Siguiente");
  });
});
