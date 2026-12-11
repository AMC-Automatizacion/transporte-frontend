/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: jornadaFranja.spec.tsx
 * Responsabilidad: Fijar la Jornada del Día rediseñada: la franja con la fecha elegida, «N pendientes»
 *   que lista y filtra, el estado de la pestaña, «Sin enviar» en borrador, los filtros y el buscador.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-jornada-dia-franja.md`.
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import type { EstadoAprobacion, EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, Jornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { JornadaService } from "../../services/jornada.service.ts";
import { desplegarEstadoJornada } from "../../pruebas/panelEstado.ts";
import { filtrarSecciones } from "../../utils/alertasJornada.util.ts";

const sesion = vi.hoisted(() => ({
  user: {
    rolCodes: ["DMIP_OPERATIVOS"] as string[],
    apruebaDepartamentos: [] as string[],
    rolName: "Lider Franklin",
    displayName: "Lider Franklin",
    permisos: [] as string[],
  },
}));
vi.mock("../../hooks/useUser.ts", () => ({ useUser: () => ({ user: sesion.user }) }));
vi.mock("../../services/jornada.service.ts", () => ({
  JornadaService: { consultarJornada: vi.fn(), exportarJornada: vi.fn() },
}));
vi.mock("../../services/aprobacion.service.ts", () => ({
  AprobacionService: { ejecutar: vi.fn(), observar: vi.fn(), resolver: vi.fn(), historial: vi.fn().mockResolvedValue([]) },
}));
vi.mock("../../hooks/useVentanaJornada.ts", async () => {
  const { usoDeJornadaDePrueba } = await import("../../pruebas/jornadaDePrueba.ts");
  return { useVentanaJornada: (fecha: string) => usoDeJornadaDePrueba(fecha, true) };
});

const fila = (parcial: Partial<FilaJornada>): FilaJornada => ({
  id: 1,
  identificador: "OCF-001-02-DIC-2026",
  grupoRegistro: "r-1",
  esLote: false,
  esAdicional: false,
  origen: null,
  horario: "08H00 A 16H00",
  personal: [
    {
      funcionarioId: 1,
      nombre: "ALBAN BARRERA PABLO ANDRES",
      telefono: null,
      cargo: "Operativo",
      esResponsable: false,
      horaInicio: "08:00",
      horaFin: "16:00",
    },
  ],
  zonales: ["Zonal Eugenio Espejo"],
  puntoEncuentro: "Estación Río Coca",
  tipoControl: "CONTROL ESPACIO PÚBLICO",
  instituciones: ["AMC"],
  conductor: null,
  placa: null,
  observaciones: [],
  estadoTransporte: "PROPIOS_MEDIOS",
  tipoTransporte: "PROPIOS_MEDIOS",
  esNocturno: false,
  areasPendientesDelRol: [],
  composicionPorInformar: [],
  alertas: [],
  ...parcial,
});

const FIJOS = fila({});
const PMO = fila({
  id: 2,
  identificador: "OCPMO-001-02-DIC-2026",
  grupoRegistro: "r-2",
  personal: [
    {
      funcionarioId: 2,
      nombre: "BARRAGAN PEREZ ALFONSO NIKOLAI",
      telefono: "0984438105",
      cargo: "Inspector Notificador",
      esResponsable: false,
      horaInicio: "08:00",
      horaFin: "16:00",
    },
  ],
  zonales: ["Zonal Calderón"],
  estadoTransporte: "PENDIENTE",
  tipoTransporte: "COMPLETO",
  observaciones: ["Pruebas"],
  alertas: [{ codigo: "ALV-02", campo: "conductor", mensaje: "Sin conductor asignado", critica: false }],
});

const seccion = (parcial: Partial<SeccionJornada>): SeccionJornada => ({
  numero: 1,
  codigo: "FIJOS",
  nombre: "OPERATIVOS DE CONTROL FIJOS",
  colorFondo: "#A2C4C9",
  colorAcento: "#000000",
  colorNombre: "Verde azulado",
  responsable: "DMIP · Unidad de Operativos",
  acceso: "ESCRITURA",
  puedeEditarPersonal: false,
  totalOperativos: 1,
  filas: [FIJOS],
  evidencia: null,
  ...parcial,
});

const SECCIONES = [seccion({}), seccion({ numero: 2, codigo: "PMO", nombre: "CONTROL DE PUNTO DE MANDO (PMO)", filas: [PMO] })];

const aprobacion = (estado: EstadoAprobacion): EstadoAprobacionVista => ({
  departamento: "DMIP_OPERATIVOS",
  departamentoNombre: "DMIP · Unidad de Operativos",
  estado,
  estadoNombre: estado,
  aprobadores: ["Osorio Chiriboga"],
  aprobadoPor: null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo: estado === "EN_REVISION" ? "En revisión: use «Retirar envío» para editar." : null,
});

const jornada = (estado: EstadoAprobacion = "BORRADOR"): Jornada => ({
  cabecera: {
    ordenTrabajo: "AMC-2026-12-02",
    fecha: "2026-12-02",
    fechaNatural: "miércoles 2 de diciembre de 2026",
    nroSemana: 49,
    anioSemana: 2026,
    estado: "BORRADOR",
    totalOperativos: 2,
    totalAlertas: 1,
    formulariosSinCarga: 0,
  },
  secciones: SECCIONES,
  aprobacion: aprobacion(estado),
  departamento: "DMIP_OPERATIVOS",
  departamentos: [
    { departamento: "DMIP_OPERATIVOS", nombre: "DMIP · Unidad de Operativos", papel: "LLENA", conAprobador: true, estado, aprobadores: ["Osorio Chiriboga"] },
    { departamento: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción", papel: "LLENA", conAprobador: false, estado: null },
  ],
});

const Ubicacion = () => <p data-testid="ubicacion">{useLocation().search}</p>;

const montar = async (datos: Jornada = jornada(), entrada = "/jornada?fecha=2026-12-02") => {
  vi.mocked(JornadaService.consultarJornada).mockResolvedValue(datos);
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <Routes>
        <Route
          path="/jornada"
          element={
            <>
              <JornadaDiaPage />
              <Ubicacion />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText(/AMC-2026-12-02 · Semana 49/);
};

const filasVisibles = () => document.querySelectorAll("[data-operativo-id]").length;

afterEach(() => {
  vi.clearAllMocks();
});

describe("la franja de la jornada", () => {
  it("muestra la fecha elegida con el código y la semana, sin los chips de antes", async () => {
    await montar();
    const franja = document.querySelector("[data-franja-jornada]") as HTMLElement;

    expect(franja).toHaveTextContent("JORNADA DEL");
    expect(within(franja).getByText("Miércoles 2 de diciembre de 2026")).toBeInTheDocument();
    expect(franja).toHaveTextContent("AMC-2026-12-02 · Semana 49");
    expect(franja).toHaveTextContent("2 operativos");
    expect(screen.queryByLabelText("Fecha del cuadro")).toBeNull();
    expect(screen.queryByText(/formularios editables/)).toBeNull();
  });

  it("‹ › cambian la fecha, piden esa jornada y la escriben en la URL", async () => {
    await montar();

    fireEvent.click(screen.getByRole("button", { name: "Día siguiente ›" }));

    await waitFor(() => expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith("2026-12-03", expect.anything()));
    expect(screen.getByTestId("ubicacion")).toHaveTextContent("fecha=2026-12-03");
  });
});

describe("«N alertas» y el panel «Estado de la jornada»", () => {
  it("el chip cuenta solo lo que bloquea o depende de otros, despliega el panel y «Ver» filtra la tabla", async () => {
    await montar();
    expect(filasVisibles()).toBe(2);

    // ALV-02 depende de la DAF; «sin aprobador» es informativo y no suma.
    expect(document.querySelector("[data-alertas-jornada]")).toHaveAttribute("data-alertas-jornada", "1");
    // Sin bloqueos, el panel arranca plegado en una línea.
    const panel = screen.getByRole("region", { name: "Estado de la jornada" });
    expect(panel).toHaveAttribute("data-plegado", "1");
    expect(within(panel).getByText(/Sin bloqueos · 2 avisos/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /1 pendiente: ver el estado de la jornada/ }));
    await waitFor(() => expect(panel).toHaveAttribute("data-plegado", "0"));
    const linea = panel.querySelector('[data-alerta="daf-sin-conductor"]') as HTMLElement;
    expect(linea).toHaveTextContent("La DAF no ha asignado conductor");

    fireEvent.click(within(linea).getByRole("button", { name: /Ver en la tabla/ }));

    await waitFor(() => expect(filasVisibles()).toBe(1));
    expect(screen.getByText("OCPMO-001-02-DIC-2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar el filtro de la alerta" })).toHaveTextContent(
      "Alerta: La DAF no ha asignado conductor (1)",
    );

    fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    await waitFor(() => expect(filasVisibles()).toBe(2));
  });

  /*
    2026-12-09: «Ver» pliega el panel y desplaza solo el contenedor con scroll propio (`scrollTo`).
    Con `scrollIntoView` se movía también el marco del armazón y la barra superior salía de la vista.
    Quitar el filtro no vuelve a abrir el panel.
  */
  it("«Ver» pliega el panel, desplaza con scrollTo y quitar el filtro no lo reabre", async () => {
    const originales = { scrollTo: Element.prototype.scrollTo, scrollIntoView: Element.prototype.scrollIntoView };
    const scrollTo = vi.fn();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      await montar();
      const panel = await desplegarEstadoJornada();
      expect(panel).toHaveAttribute("data-plegado", "0");
      const linea = panel.querySelector('[data-alerta="daf-sin-conductor"]') as HTMLElement;

      fireEvent.click(within(linea).getByRole("button", { name: /Ver en la tabla/ }));

      await waitFor(() => expect(filasVisibles()).toBe(1));
      expect(panel).toHaveAttribute("data-plegado", "1");
      await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: expect.any(Number) })));
      expect(scrollIntoView).not.toHaveBeenCalled();

      // La X del chip quita el filtro; el panel sigue plegado.
      fireEvent.click(screen.getByRole("button", { name: "Quitar el filtro de la alerta" }));
      await waitFor(() => expect(filasVisibles()).toBe(2));
      expect(panel).toHaveAttribute("data-plegado", "1");

      // «Limpiar filtros» tampoco lo reabre.
      await desplegarEstadoJornada();
      fireEvent.click(
        within(panel.querySelector('[data-alerta="daf-sin-conductor"]') as HTMLElement).getByRole("button", {
          name: /Ver en la tabla/,
        }),
      );
      await waitFor(() => expect(filasVisibles()).toBe(1));
      fireEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      await waitFor(() => expect(filasVisibles()).toBe(2));
      expect(panel).toHaveAttribute("data-plegado", "1");
    } finally {
      Element.prototype.scrollTo = originales.scrollTo;
      Element.prototype.scrollIntoView = originales.scrollIntoView;
    }
  });
});

describe("pestañas, estado y tabla", () => {
  it("la pestaña dice el estado de cada departamento; la sin aprobador, «No pasa por aprobación»", async () => {
    await montar();
    const pestanas = screen.getByRole("tablist", { name: "Jornada de" });

    expect(within(pestanas).getByRole("tab", { name: /Unidad de Operativos/ })).toHaveTextContent("✎ Borrador");
    const sinAprobador = within(pestanas).getByRole("tab", { name: /Instrucción/ });
    expect(sinAprobador).toHaveTextContent("Sin aprobador");
    expect(sinAprobador).toHaveTextContent("No pasa por aprobación");
  });

  it("en borrador los operativos dicen «Sin enviar», sin «Validación»", async () => {
    await montar();
    await desplegarEstadoJornada();

    expect(document.querySelectorAll("[data-sin-enviar]")).toHaveLength(2);
    expect(screen.queryByText(/Validación:/)).toBeNull();
    expect(screen.getByText("Borrador · sin enviar")).toBeInTheDocument();
  });

  it("enviada, la celda vuelve al estado del flujo", async () => {
    await montar(jornada("EN_REVISION"));
    await desplegarEstadoJornada();

    expect(document.querySelectorAll("[data-sin-enviar]")).toHaveLength(0);
    expect(screen.getByText("Enviado a aprobación")).toBeInTheDocument();
  });

  it("transporte como distintivo y «Sin teléfono» en aviso", async () => {
    await montar();

    expect(document.querySelector('[data-transporte="propios"]')).toHaveTextContent("No pide vehículo a la DAF");
    expect(document.querySelector('[data-transporte="sinConductor"]')).toHaveTextContent("La DAF asigna el conductor");
    expect(document.querySelector("[data-sin-telefono]")).toHaveTextContent("Sin teléfono");
  });
});

describe("filtros y buscador", () => {
  it("«Sin conductor» y «Con observaciones» filtran; «Limpiar filtros» solo aparece con filtros", async () => {
    await montar();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sin conductor" }));
    await waitFor(() => expect(filasVisibles()).toBe(1));
    expect(screen.getByText("OCPMO-001-02-DIC-2026")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Con observaciones" }));
    await waitFor(() => expect(filasVisibles()).toBe(1));

    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    await waitFor(() => expect(filasVisibles()).toBe(2));
  });

  it("el buscador encuentra por identificador, persona y zonal, sin tildes", async () => {
    await montar();
    const buscador = screen.getByRole("searchbox", { name: "Buscar por identificador, persona o zonal" });

    fireEvent.change(buscador, { target: { value: "barragan" } });
    await waitFor(() => expect(filasVisibles()).toBe(1));

    fireEvent.change(buscador, { target: { value: "calderon" } });
    await waitFor(() => expect(filasVisibles()).toBe(1));

    fireEvent.change(buscador, { target: { value: "OCF-001" } });
    await waitFor(() => expect(filasVisibles()).toBe(1));
    expect(screen.getByText("OCF-001-02-DIC-2026")).toBeInTheDocument();
  });

  it("las reglas puras del filtro dejan fuera las secciones vacías", () => {
    expect(filtrarSecciones(SECCIONES, { busqueda: "", estado: "sinConductor", alerta: null }).map((s) => s.codigo)).toEqual([
      "PMO",
    ]);
    expect(filtrarSecciones(SECCIONES, { busqueda: "", estado: "todos", alerta: null })).toHaveLength(2);
  });
});

/*
  LA DAF ESPERA LA JORNADA APROBADA (2026-12-09, plan `PLAN-daf-tras-aprobacion.md`). Antes de que
  todas las áreas aprueben, la falta de conductor no es de nadie: ni panel, ni chip, ni filtro, y la
  celda dice «Vehículo DAF». El servidor ya oculta ALV-02; la fila la conserva para probar la defensa.
*/
describe("la DAF solo cuenta con la jornada aprobada por todas las áreas", () => {
  const sinAprobar = (estado: EstadoAprobacion): Jornada => {
    const datos = jornada(estado);
    return { ...datos, cabecera: { ...datos.cabecera, jornadaAprobada: false } };
  };

  it.each<EstadoAprobacion>(["BORRADOR", "EN_REVISION", "DEVUELTO"])(
    "%s: sin alerta de la DAF en el panel ni en el chip, Transporte neutro y «Sin conductor» vacío",
    async (estado) => {
      await montar(sinAprobar(estado));
      const panel = await desplegarEstadoJornada();

      expect(panel.querySelector('[data-alerta="daf-sin-conductor"]')).toBeNull();
      expect(document.querySelector("[data-alertas-jornada]")).toHaveAttribute("data-alertas-jornada", "0");
      const celda = document.querySelector('[data-transporte="vehiculoDaf"]') as HTMLElement;
      expect(celda).toHaveTextContent("Vehículo DAF");
      expect(celda).toHaveTextContent("Se asigna cuando se apruebe la jornada");
      expect(document.querySelector('[data-transporte="sinConductor"]')).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: "Sin conductor" }));
      await waitFor(() => expect(filasVisibles()).toBe(0));
    },
  );

  it("aprobada a medias (este departamento aprobó, otro no): igual que sin aprobar", async () => {
    await montar(sinAprobar("APROBADO"));
    const panel = await desplegarEstadoJornada();

    expect(panel.querySelector('[data-alerta="daf-sin-conductor"]')).toBeNull();
    expect(document.querySelector('[data-transporte="vehiculoDaf"]')).not.toBeNull();
  });

  it("aprobada por completo: «La DAF no ha asignado conductor» en Dependen de otros y el badge «Sin conductor»", async () => {
    const datos = jornada("APROBADO");
    await montar({ ...datos, cabecera: { ...datos.cabecera, jornadaAprobada: true } });
    const panel = await desplegarEstadoJornada();

    const linea = panel.querySelector('[data-alerta="daf-sin-conductor"]') as HTMLElement;
    expect(linea).toHaveAttribute("data-gravedad", "depende_de_otros");
    expect(linea).toHaveTextContent("La DAF no ha asignado conductor");
    const celda = document.querySelector('[data-transporte="sinConductor"]') as HTMLElement;
    expect(within(celda).getByText("Sin conductor").closest(".badge")).toHaveClass("badge-warning");
    expect(celda).toHaveTextContent("La DAF asigna el conductor");

    fireEvent.click(screen.getByRole("button", { name: "Sin conductor" }));
    await waitFor(() => expect(filasVisibles()).toBe(1));
  });
});
