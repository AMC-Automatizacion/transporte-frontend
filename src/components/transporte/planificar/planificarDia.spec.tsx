/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: planificarDia.spec.tsx
 * Responsabilidad: Verificar las decisiones de los cuatro pasos y del stepper.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * Se prueban DECISIONES, no maquetado: qué bloquea «Continuar», qué se envía al servidor y con qué,
 * qué se ofrece a cada candidato según su categoría, cuándo se exige el acta y cuándo una hoja de
 * ruta vuelve a quedar pendiente. Los textos del servidor se pintan tal cual (regla 7).
 */

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type FC } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import DrawerCandidatos from "./DrawerCandidatos.tsx";
import PasoAsignar, { type VistaConductores } from "./PasoAsignar.tsx";
import PasoEmitir from "./PasoEmitir.tsx";
import PasoFinDelDia from "./PasoFinDelDia.tsx";
import PasoPreparar from "./PasoPreparar.tsx";
import { RESUMEN_REAL_HOJAS_EMITIDAS } from "./resumenReal.fixture.ts";
import { FechaDafProvider } from "../../../context/FechaDafContext.tsx";
import type {
  ConductorJornada,
  OperativoJornada,
  RespuestaCandidatos,
  ResumenJornadaDaf,
  SugerenciaGuarda,
} from "../../../interfaces/JornadaDaf.ts";
import type { Planificacion } from "../../../interfaces/Planificacion.ts";
import AsignacionTransportePage from "../../../pages/AsignacionTransportePage.tsx";
import { mensaje, toast } from "../../../utils/mensaje.ts";
import {
  envioDeAsignacion,
  motivoEsperaDaf,
  motivoSinCuadro,
  TITULO_SIN_CUADRO,
  proponerRotacion,
  reasignarPorTaller,
} from "../../../utils/planificarDia.util.ts";

const permisos = vi.hoisted(() => ({ concedidos: new Set<string>(["flota:capacidad:declarar"]) }));
vi.mock("../../../hooks/usePermiso.ts", () => ({
  usePermiso: (...requeridos: string[]) => requeridos.some((p) => permisos.concedidos.has(p)),
}));

vi.mock("../../../hooks/useVentanaCarga.ts", () => ({
  useVentanaCarga: () => ({
    ventana: null,
    cargando: false,
    error: null,
    puedeEscribir: true,
    mensaje: "",
    horaCierre: null,
    cuentaAtras: null,
    recargar: vi.fn(),
  }),
}));

vi.mock("../../../services/jornadaDaf.service.ts", () => ({
  JornadaDafService: {
    resumen: vi.fn(),
    candidatos: vi.fn(),
    simular: vi.fn(),
    vehiculos: vi.fn(),
    confirmarVehiculos: vi.fn(),
    emitir: vi.fn(),
    finalizar: vi.fn().mockResolvedValue(undefined),
    huecos: vi.fn(),
  },
}));

vi.mock("../../../services/planificacion.service.ts", () => ({
  PlanificacionService: {
    consultar: vi.fn(),
    asignar: vi.fn(),
    evaluarVehiculos: vi.fn(),
    asignarTarea: vi.fn(),
    quitar: vi.fn(),
    compartir: vi.fn(),
    compartibles: vi.fn(),
    activar: vi.fn(),
    desactivar: vi.fn(),
    optimizar: vi.fn(),
    confirmar: vi.fn(),
    pedirPriorizacion: vi.fn(),
    guardarFinDelDia: vi.fn(),
    hojaDeRuta: vi.fn(),
    registrarChecklist: vi.fn(),
    registrarKilometraje: vi.fn(),
    registrarVale: vi.fn(),
    cambiarEstadoMantenimiento: vi.fn(),
  },
}));

vi.mock("../../../services/traslados.service.ts", () => ({
  TrasladosService: { obtener: vi.fn(), guardar: vi.fn() },
}));

vi.mock("../../../services/transporte.service.ts", () => ({
  TransporteService: {
    declararPropiosMedios: vi.fn(),
    marcarSinCubrir: vi.fn().mockResolvedValue(undefined),
    quitarSinCubrir: vi.fn().mockResolvedValue(undefined),
    impactoMantenimiento: vi.fn(),
    registrarMantenimiento: vi.fn(),
    retirarMantenimiento: vi.fn(),
    listarMantenimientos: vi.fn(),
  },
}));

vi.mock("../../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { listarZonales: vi.fn().mockResolvedValue([]) },
}));

vi.mock("../../../utils/banner.util.ts", () => ({ descargarArchivo: vi.fn() }));

vi.mock("../../../services/turnosConductores.service.ts", () => ({
  TurnosConductoresService: { obtenerMatriz: vi.fn() },
}));

import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { TrasladosService } from "../../../services/traslados.service.ts";
import { TransporteService } from "../../../services/transporte.service.ts";
import { TurnosConductoresService } from "../../../services/turnosConductores.service.ts";

const FECHA = "2026-10-09";

const operativo = (parcial: Partial<OperativoJornada> = {}): OperativoJornada => ({
  id: 1,
  identificador: "OCDMIT-001",
  formulario: "7. Operativos DMIT/UO",
  horaInicio: "14:00",
  horaFin: "18:00",
  zonal: "Quitumbe",
  zonalId: 4,
  tipoTransporte: "COMPLETO",
  esMacrooperativo: false,
  transporteLiberado: false,
  personas: 2,
  cubierto: false,
  parcial: false,
  tramos: [],
  conductores: [],
  placas: [],
  ...parcial,
});

const conductor = (parcial: Partial<ConductorJornada> = {}): ConductorJornada => ({
  id: 10,
  nombre: "ESCALERAS KEVIN",
  turno: "DIA",
  activado: false,
  ausente: false,
  vehiculoId: 100,
  placa: "PMA7056",
  vehiculoIds: [100],
  tramoIds: [500],
  avisos: [],
  hojaRuta: { estado: "PENDIENTE", emitidaEn: null },
  ...parcial,
});

/**
 * Vehículos de hoy con su conductor del día (2026-12-02): Kevin (día) en la 100, Marco (noche) en la
 * 101 y Luis libre (sin turno con servicio, no se ofrece).
 */
const conConductoresDelDia = (datos: ResumenJornadaDaf): ResumenJornadaDaf => ({
  ...datos,
  conductores: [
    conductor({ tramoIds: [], vehiculoIds: [], hojaRuta: null }),
    conductor({ id: 11, nombre: "TOAPANTA MARCO", turno: "NOCHE", vehiculoId: null, placa: null, vehiculoIds: [], tramoIds: [], hojaRuta: null }),
    conductor({ id: 12, nombre: "PEREZ LUIS", turno: "LIBRE", vehiculoId: null, placa: null, vehiculoIds: [], tramoIds: [], hojaRuta: null }),
  ],
  vehiculos: {
    ...datos.vehiculos,
    lista: datos.vehiculos.lista.map((v) => ({
      ...v,
      conductorDelDia:
        v.id === 100 ? { id: 10, nombre: "ESCALERAS KEVIN" } : v.id === 101 ? { id: 11, nombre: "TOAPANTA MARCO" } : null,
    })),
  },
});

const guarda = (parcial: Partial<SugerenciaGuarda> = {}): SugerenciaGuarda => ({
  vehiculoId: 100,
  placa: "PMA7056",
  tipo: "GARAJE",
  ubicacionId: 3,
  ubicacion: "Garaje Centro",
  conductorId: 10,
  conductor: "ESCALERAS KEVIN",
  tarde: false,
  motivo: "Garaje autorizado más cercano a su último operativo.",
  continuidad: "",
  avisoCombustible: false,
  ultimoOperativo: { identificador: "OCFIJ-002", horaFin: "17:00", lugar: "Centro" },
  parqueadero: { autorizado: true, actaVigente: true },
  declarada: null,
  ...parcial,
});

const resumen = (parcial: Partial<ResumenJornadaDaf> = {}): ResumenJornadaDaf => ({
  fecha: FECHA,
  pasos: { pasoInicial: 2, completos: { 1: true, 2: false, 3: false, 4: false } },
  preparacion: {
    requisitos: [
      {
        clave: "CUADRO",
        estado: "OK",
        titulo: "Cuadro del día aprobado",
        detalle: "8 operativos de 7 formularios necesitan transporte.",
        accion: null,
      },
      {
        clave: "VEHICULOS",
        estado: "OK",
        titulo: "Vehículos confirmados: 2 salen hoy",
        detalle: "PMA7058 queda en taller.",
        accion: null,
      },
      {
        clave: "VENTANA",
        estado: "OK",
        titulo: "Ventana de asignación abierta",
        detalle: "Abierta hasta las 16H50.",
        accion: null,
      },
    ],
    listos: true,
    pendientes: 0,
    conductoresIncompletos: [],
  },
  ventana: {
    abierta: true,
    horaApertura: "15:55",
    horaCierre: "16:50",
    mensaje: "",
    zonaHoraria: "America/Guayaquil",
  },
  totales: {
    operativos: 2,
    cubiertos: 0,
    sinConductor: 2,
    propiosMedios: 0,
    conductoresEnUso: 0,
    libresEnUso: 0,
    vehiculosDisponibles: 2,
    vehiculosEnUso: 0,
    enTaller: 1,
    avisos: 0,
  },
  operativos: [operativo(), operativo({ id: 2, identificador: "OCPMO-001" })],
  conductores: [conductor({ hojaRuta: null, tramoIds: [], vehiculoIds: [] })],
  vehiculos: {
    flota: 3,
    confirmada: true,
    confirmadaEn: null,
    lista: [
      { id: 100, placa: "PMA7056", tipo: "Camioneta", enTaller: false, sale: true },
      { id: 101, placa: "PMA3375", tipo: "Camioneta", enTaller: false, sale: true },
      { id: 102, placa: "PMA7058", tipo: "Camioneta", enTaller: true, sale: false },
    ],
  },
  finDelDia: [],
  garajes: [
    { id: 3, nombre: "Garaje Centro" },
    { id: 4, nombre: "Garaje Sur" },
  ],
  ...parcial,
});

const PLAN: Planificacion = {
  fecha: FECHA,
  inicioJornada: "05:00",
  ventanasTurno: {
    DIA: { inicio: 60, fin: 780 },
    NOCHE: { inicio: 780, fin: 1500 },
    ECU_NOCHE: { inicio: 900, fin: 1440 },
  },
  operativos: [],
  bloques: [],
  tramos: [],
  conductores: [
    {
      id: 10,
      nombre: "ESCALERAS KEVIN",
      sector: "CENTRO",
      jornada: { nombre: "Lunes a Domingo 24/7", dias: [1, 2, 3, 4, 5, 6, 7], ventana: null },
      parqueaderoAutorizado: false,
      actaVigente: false,
      turno: "DIA",
      activado: false,
      ausente: false,
      ultimoFinAyer: null,
      vehiculoHabitualId: 100,
    },
  ],
  vehiculos: [],
};

const enRouter = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  permisos.concedidos = new Set(["flota:capacidad:declarar"]);
  vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN);
  vi.mocked(TrasladosService.obtener).mockRejectedValue(new Error("sin permiso"));
  vi.mocked(JornadaDafService.simular).mockRejectedValue(new Error("423"));
  vi.mocked(JornadaDafService.huecos).mockRejectedValue(new Error("sin huecos"));
  // Paso 1 (2026-11-25): sin la matriz de Turnos no hay aviso de días seguidos.
  vi.mocked(TurnosConductoresService.obtenerMatriz).mockRejectedValue(new Error("sin matriz"));
  // Paso 2 (2026-11-27): los candidatos del operativo elegido; sin ellos, las filas no ofrecen «Asignar».
  vi.mocked(JornadaDafService.candidatos).mockRejectedValue(new Error("423"));
  // Paso 2 (2026-11-25): la vista previa de la propuesta; sin ella, las filas no traen sugerencia.
  vi.mocked(PlanificacionService.optimizar).mockRejectedValue(new Error("423"));
  // Compartir unidad (2026-10-19): sin anfitriones, la sección no aparece.
  vi.mocked(PlanificacionService.compartibles).mockResolvedValue({
    operativoId: 0,
    identificador: "",
    solicitado: null,
    anfitriones: [],
  });
});

// ─────────────────────────── Paso 1 ───────────────────────────

describe("Paso 1 · Preparar", () => {
  const pendiente = resumen({
    preparacion: {
      requisitos: [
        {
          clave: "CUADRO",
          estado: "PENDIENTE",
          titulo: "Cuadro del día sin aprobar",
          detalle: "La Dirección aún no aprueba el cuadro.",
          accion: { tipo: "VER_MATRIZ" },
        },
        {
          clave: "VEHICULOS",
          estado: "PENDIENTE",
          titulo: "¿Salen hoy estos 2 vehículos?",
          detalle: "Flota 3 · 1 en taller (PMA7058)",
          accion: { tipo: "CONFIRMAR_VEHICULOS" },
        },
      ],
      listos: false,
      pendientes: 2,
      conductoresIncompletos: [],
    },
  });

  it("bloquea «Continuar» hasta completar los requisitos, sin distintivo de pendientes", () => {
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={pendiente}
        onRecargar={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Continuar a asignar →" })).toHaveAttribute("aria-disabled", "true");
    // Plantilla visual (2026-10-24): la cabecera ya no cuenta los pendientes; lo dice el pie.
    expect(screen.queryByText("2 pendientes")).not.toBeInTheDocument();
    // 2026-11-26: el pie dice qué falta, con la clave de cada requisito que bloquea.
    expect(document.querySelector("[data-pie-paso]")).toHaveTextContent(
      "Falta: operativos que pidan transporte en el cuadro · confirmar los vehículos de hoy",
    );
    // Lo que no está OK bloquea (rojo, «bloquea»); la fila de vehículos reemplaza a la del servidor.
    const cuadro = document.querySelector('[data-requisito="CUADRO"]') as HTMLElement;
    expect(cuadro).toHaveAttribute("data-nivel", "bloquea");
    expect(within(cuadro).getByText("bloquea")).toHaveAttribute("data-distintivo", "bloquea");
    const fila = document.querySelector('[data-requisito="VEHICULOS"]') as HTMLElement;
    expect(within(fila).getByText("Vehículos de hoy")).toBeInTheDocument();
    expect(within(fila).getByText("pendiente · bloquea")).toBeInTheDocument();
    expect(screen.queryByText("¿Salen hoy estos 2 vehículos?")).not.toBeInTheDocument();
    expect(within(fila).getByRole("button", { name: "Gestionar vehículos" })).toBeInTheDocument();
    // 2026-12-03: por conductor; Kevin (el único con turno) lleva la disponible menos usada.
    expect(within(fila).getByRole("button", { name: "Confirmar · 1 sale" })).toBeInTheDocument();
    expect(document.querySelector("[data-capacidad]")).toBeNull();
  });

  it("el título del paso va en la cabecera azul, en mayúsculas, y la ventana sale de la lista", () => {
    const { container } = enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={resumen()}
        onRecargar={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    const titulo = screen.getByRole("heading", { level: 2, name: "Paso 1 · Preparar la jornada" });
    // Las mayúsculas las pone `app-section-heading` (Design System de Ejecución, 2026-11-26).
    expect(titulo).toHaveClass("app-section-heading");
    expect(container.querySelector(".app-section-header")).toContainElement(titulo);
    // El requisito `VENTANA` lo pinta la página bajo su encabezado, no la lista del paso.
    expect(screen.queryByText("Ventana de asignación abierta")).not.toBeInTheDocument();
    expect(screen.getByText("Cuadro del día aprobado")).toBeInTheDocument();
  });

  it("con todo listo, «Continuar» lleva al paso 2", async () => {
    const usuario = userEvent.setup();
    const onContinuar = vi.fn();
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={resumen()}
        onRecargar={vi.fn()}
        onContinuar={onContinuar}
        onAviso={vi.fn()}
      />,
    );

    expect(screen.queryByText("Listo para asignar")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar a asignar →" })).toHaveClass("btn-primary");
    await usuario.click(screen.getByRole("button", { name: "Continuar a asignar →" }));
    expect(onContinuar).toHaveBeenCalled();
  });

  it("sin `matriz:ver` no ofrece el enlace a la matriz: dice quién aprueba", () => {
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={pendiente}
        onRecargar={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    expect(screen.queryByRole("link", { name: "Ver Matriz Consolidada" })).not.toBeInTheDocument();
    expect(screen.getByText("Pendiente de aprobación por la Dirección")).toBeInTheDocument();
  });

  it("«Ver o corregir» abre el modal, vuelve la fila a pendiente y confirma lo corregido", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.confirmarVehiculos).mockResolvedValue({
      fecha: FECHA,
      confirmada: true,
      vehiculos: [],
    });
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={conConductoresDelDia(resumen())}
        onRecargar={vi.fn().mockResolvedValue(undefined)}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    const fila = () => document.querySelector('[data-requisito="VEHICULOS"]') as HTMLElement;
    expect(within(fila()).getByText("Vehículos confirmados")).toBeInTheDocument();
    expect(fila()).toHaveAttribute("data-nivel", "ok");
    expect(within(fila()).getByText(/2 salen/)).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Ver o corregir" }));
    const modal = screen.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" });
    expect(within(fila()).getByText("Vehículos de hoy")).toBeInTheDocument();
    expect(document.querySelector("[data-pie-paso]")).toHaveTextContent("Falta: confirmar los vehículos de hoy");
    expect(screen.getByRole("button", { name: "Continuar a asignar →" })).toHaveAttribute("aria-disabled", "true");

    // 2026-12-03: lo confirmado vuelve tal cual (Kevin en la 100, Marco en la 101).
    await usuario.click(within(modal).getByRole("button", { name: "Confirmar · 2 salen" }));
    expect(JornadaDafService.confirmarVehiculos).toHaveBeenCalledWith(FECHA, [100, 101], [
      { vehiculoId: 100, conductorId: 10 },
      { vehiculoId: 101, conductorId: 11 },
    ]);
  });

  it("«Confirmar · N salen» de la fila confirma sin abrir el modal", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    vi.mocked(JornadaDafService.confirmarVehiculos).mockResolvedValue({
      fecha: FECHA,
      confirmada: true,
      vehiculos: [],
    });
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={conConductoresDelDia(pendiente)}
        onRecargar={vi.fn().mockResolvedValue(undefined)}
        onContinuar={vi.fn()}
        onAviso={onAviso}
      />,
    );

    expect(document.querySelector("[data-resumen-vehiculos]")).toHaveTextContent("2 salen · 1 en taller");
    await usuario.click(screen.getByRole("button", { name: "Confirmar · 2 salen" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(JornadaDafService.confirmarVehiculos).toHaveBeenCalledWith(FECHA, [100, 101], [
      { vehiculoId: 100, conductorId: 10 },
      { vehiculoId: 101, conductorId: 11 },
    ]);
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("Vehículos confirmados: 2 salen hoy · 1 en taller."));
  });

  it("con un conductor sin vehículo, «Confirmar» de la fila va apagado con el motivo (2026-12-03)", () => {
    // Tres conductores de día y dos vehículos disponibles: Luis queda sin vehículo.
    const tres = conConductoresDelDia(pendiente);
    enRouter(
      <PasoPreparar
        fecha={FECHA}
        resumen={{
          ...tres,
          conductores: tres.conductores.map((c) => (c.id === 12 ? { ...c, turno: "DIA" as const } : c)),
        }}
        onRecargar={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );
    const boton = screen.getByRole("button", { name: "Confirmar · 2 salen" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", expect.stringContaining("1 conductor queda sin vehículo"));
  });
});

// ─────────────────────────── Paso 2 ───────────────────────────

const pasoAsignar = (
  datos: ResumenJornadaDaf,
  props: Partial<React.ComponentProps<typeof PasoAsignar>> = {},
) =>
  enRouter(
    <PasoAsignar
      fecha={FECHA}
      resumen={datos}
      soloLectura={false}
      motivoBloqueo={null}
      vista="linea"
      onVista={vi.fn()}
      onRecargar={vi.fn().mockResolvedValue(datos)}
      onVolver={vi.fn()}
      onContinuar={vi.fn()}
      onAviso={vi.fn()}
      {...props}
    />,
  );

/** Espera a que la barra diga si hay conductores libres: entonces «Dejar sin conductor» ya no cambia de sitio. */
const esperarLibres = () =>
  waitFor(() =>
    expect(document.querySelector("[data-libres-elegido], [data-sin-libres]")).not.toBeNull(),
  );

describe("Paso 2 · Asignar", () => {
  it("«Asignar automáticamente» propone y confirma, y avisa cuántos cubrió", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    const propuesta = {
      estrategia: "DIFICULTAD",
      cubiertos: 2,
      total: 2,
      avisos: 0,
      asignaciones: [
        {
          tramoIds: [1],
          operativoIds: [1],
          identificadores: ["OCDMIT-001"],
          conductorId: 10,
          conductor: "ESCALERAS KEVIN",
          vehiculoId: 100,
          placa: "PMA7056",
          avisos: [],
        },
      ],
      activaciones: [],
      compartidos: [],
      sinRecurso: [],
    };
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue(propuesta);
    vi.mocked(PlanificacionService.confirmar).mockResolvedValue({
      aplicadas: 1,
      omitidas: [],
      activados: [],
      compartidos: 0,
      compartidosOmitidos: [],
      correlacionId: "c0ffee00-0000-4000-8000-000000000001",
    });
    const despues = resumen({ totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 } });

    pasoAsignar(resumen(), { onAviso, onRecargar: vi.fn().mockResolvedValue(despues) });
    await usuario.click(screen.getByRole("button", { name: /Asignar sugeridos/ }));

    // Solo pendientes: el optimizador ya deja fijo lo asignado a mano. Libres apagado por defecto.
    expect(PlanificacionService.optimizar).toHaveBeenCalledWith(FECHA, false, true);
    await waitFor(() =>
      expect(PlanificacionService.confirmar).toHaveBeenCalledWith(FECHA, propuesta),
    );
    await waitFor(() =>
      expect(onAviso).toHaveBeenCalledWith("2 operativos asignados automáticamente."),
    );
  });

  it("la descripción es fija y la franja de resumen dice cubiertos, sin conductor, turnos y vehículos", () => {
    pasoAsignar(
      resumen({
        totales: {
          ...resumen().totales,
          cubiertos: 1,
          sinConductor: 1,
          conductoresEnUso: 1,
          conductoresConTurno: 3,
        },
      }),
    );

    expect(
      screen.getByText("El sistema reparte los operativos y usted ajusta lo que haga falta."),
    ).toBeInTheDocument();
    const franja = document.querySelector("[data-franja-resumen]") as HTMLElement;
    expect(franja).toHaveTextContent("1 de 2 operativos cubiertos");
    // Número grande y la etiqueta debajo (2026-11-30); «Sin conductor» en el color de aviso.
    expect(franja.querySelector("[data-dato='sin-conductor']")).toHaveTextContent("1Sin conductor");
    expect(franja.querySelector("[data-dato='sin-conductor'] b")).toHaveClass("text-aviso-texto");
    expect(franja.querySelector("[data-dato='con-turno']")).toHaveTextContent("3Conductores con turno");
    expect(franja.querySelector("[data-dato='vehiculos']")).toHaveTextContent("2Vehículos disponibles");
    // El detalle de siempre va en el title de la barra.
    expect(within(franja).getByLabelText("1 de 2 operativos cubiertos").parentElement).toHaveAttribute(
      "title",
      "1 conductor en uso · 2 vehículos disponibles · sin avisos",
    );
    expect(within(franja).getByRole("link", { name: "Ver turnos del mes" })).toHaveAttribute(
      "href",
      `/home/administracion/turnos-conductores?fecha=${FECHA}`,
    );
  });

  it("sin pendientes, «Asignar automáticamente» está deshabilitado", () => {
    pasoAsignar(
      resumen({
        totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 },
        operativos: [operativo({ cubierto: true })],
      }),
    );

    expect(screen.getByRole("button", { name: /Asignar sugeridos/ })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("✓ Todos los operativos tienen conductor.")).toBeInTheDocument();
  });

  it("sugiere los libres solo si la simulación cubre más, y al aceptarla reasigna con libres", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.simular).mockResolvedValue({
      simulacion: true,
      total: 2,
      cubiertosSinLibres: 1,
      cubiertosConLibres: 2,
      sugerencia: {
        aplica: true,
        pendientesSinLibres: 1,
        operativosExtra: 1,
        libres: [{ conductorId: 11, nombre: "QUISHPE JORGE" }],
      },
    });
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue({
      estrategia: "HORA",
      cubiertos: 0,
      total: 0,
      avisos: 0,
      asignaciones: [],
      activaciones: [],
      compartidos: [],
      sinRecurso: [],
    });

    pasoAsignar(resumen());

    expect(await screen.findByText(/No alcanzan los conductores de turno para 1 operativo/))
      .toHaveTextContent("QUISHPE JORGE");
    await usuario.click(screen.getByRole("button", { name: "Usar conductor de libre" }));
    expect(PlanificacionService.optimizar).toHaveBeenCalledWith(FECHA, true, true);
  });

  it("si la simulación no mejora la cobertura, no muestra la sugerencia", async () => {
    vi.mocked(JornadaDafService.simular).mockResolvedValue({
      simulacion: true,
      total: 2,
      cubiertosSinLibres: 1,
      cubiertosConLibres: 1,
      sugerencia: { aplica: false, pendientesSinLibres: 1, operativosExtra: 0, libres: [] },
    });

    pasoAsignar(resumen());

    await waitFor(() => expect(JornadaDafService.simular).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Usar conductor de libre" })).not.toBeInTheDocument();
  });

  it("la tarjeta «Por asignar» marca el macrooperativo y el transporte liberado, con sus chips", () => {
    pasoAsignar(
      resumen({
        operativos: [operativo({ esMacrooperativo: true, transporteLiberado: true })],
      }),
    );

    const tarjeta = screen.getByTestId("por-asignar-1");
    expect(within(tarjeta).getByText("MACRO")).toHaveAttribute(
      "title",
      expect.stringContaining("Prioritario"),
    );
    expect(within(tarjeta).getByText("Transporte liberado")).toBeInTheDocument();
    expect(within(tarjeta).getByText("7. Operativos DMIT/UO")).toBeInTheDocument();
    expect(within(tarjeta).getByText("14H00 a 18H00")).toHaveAttribute("title", "Completo");
    expect(within(tarjeta).getByText("2 pers.")).toBeInTheDocument();
    expect(within(tarjeta).getByText("Quitumbe")).toBeInTheDocument();
    // Por omisión queda seleccionado el primer pendiente.
    expect(tarjeta).toHaveAttribute("aria-pressed", "true");
  });

  it("un registro por zonas del 8 es UNA tarjeta con el rango y la otra zona como chip (2026-10-28, chip 2026-11-30)", () => {
    pasoAsignar(
      resumen({
        operativos: [
          operativo({
            identificador: "IG-030-28-OCT-2026",
            registro: {
              grupoRegistro: "registro-nicole",
              identificadores: [
                ...Array.from({ length: 13 }, (_, i) => `IG-0${30 + i}-28-OCT-2026`),
                "IG-043-28-OCT-2026",
              ],
              tambienAtiende: [{ zonal: "Calderón", punto: "AMC Calderón" }],
            },
          }),
        ],
      }),
    );

    const tarjeta = screen.getByTestId("por-asignar-1");
    expect(within(tarjeta).getByText("IG-030 a IG-043-28-OCT-2026")).toBeInTheDocument();
    const chip = within(tarjeta).getByText("+ Calderón (AMC Calderón)");
    expect(chip).toHaveAttribute("data-chip-zona");
    expect(chip).toHaveAttribute("title", "También atiende");
    expect(tarjeta).not.toHaveTextContent("También atiende:");
    expect(screen.getAllByTestId(/^por-asignar-/)).toHaveLength(1);
  });

  it("la patrulla 5/6 es UNA tarjeta con sus códigos, la fecha una vez y sus personas (2026-11-04)", () => {
    pasoAsignar(
      resumen({
        operativos: [
          operativo({
            identificador: "IGECU-001-05-NOV-2026",
            personas: 2,
            registro: {
              grupoRegistro: "63fc0e1c-0000-4000-8000-000000000000",
              identificadores: ["IGECU-001-05-NOV-2026", "ITECU-001-05-NOV-2026"],
              tambienAtiende: [],
              personas: 2,
              avisos: [],
            },
          }),
        ],
      }),
    );

    const tarjeta = screen.getByTestId("por-asignar-1");
    expect(within(tarjeta).getByText("IGECU-001 · ITECU-001-05-NOV-2026")).toBeInTheDocument();
    // Solo el chip «2 pers.»: la línea «2 personas» se retiró (2026-11-30).
    expect(within(tarjeta).getByText("2 pers.")).toBeInTheDocument();
    expect(tarjeta).not.toHaveTextContent("2 personas");
    expect(tarjeta).not.toHaveTextContent("63fc0e1c");
  });

  it("los avisos del registro llegan a la DAF en la tabla (2026-11-04)", () => {
    pasoAsignar(
      resumen({
        operativos: [
          operativo({
            identificador: "IGECU-001-05-NOV-2026",
            registro: {
              grupoRegistro: "g",
              identificadores: ["IGECU-001-05-NOV-2026", "ITECU-001-05-NOV-2026"],
              tambienAtiende: [],
              personas: 3,
              avisos: ["No caben: el registro tiene 3 personas y la PMA-7895 tiene 2 asientos."],
            },
          }),
        ],
      }),
      { vista: "tabla" },
    );
    expect(screen.getByTestId("aviso-registro-1")).toHaveTextContent(
      "No caben: el registro tiene 3 personas y la PMA-7895 tiene 2 asientos.",
    );
  });

  it("los avisos del conductor van como chips bajo su nombre en la línea de tiempo", async () => {
    pasoAsignar(
      resumen({
        conductores: [
          conductor({
            avisos: [
              {
                codigo: "FUERA_DE_TURNO",
                mensaje: "Fuera de su turno (Día 06H00–18H00)",
                tipo: "AVISO",
              },
            ],
          }),
        ],
      }),
    );

    const avisos = await screen.findByRole("list", { name: "Avisos de ESCALERAS KEVIN" });
    expect(within(avisos).getByText(/Fuera de su turno/)).toBeInTheDocument();
    expect(screen.getByText("Turno día · PMA7056")).toBeInTheDocument();
  });

  it("con la ventana cerrada no se asigna: modo lectura", async () => {
    pasoAsignar(resumen(), { soloLectura: true, motivoBloqueo: "Disponible a las 3:55 PM" });

    const asignar = screen.getByRole("button", { name: /Asignar sugeridos/ });
    expect(asignar).toHaveAttribute("aria-disabled", "true");
    expect(asignar).toHaveAttribute("title", "Disponible a las 3:55 PM");
    expect(document.querySelector("[data-solo-lectura]")).toHaveTextContent("🔒 Solo lectura hasta las 3:55 PM");
    // Sin el banner duplicado.
    expect(screen.queryByText(/Modo lectura/)).toBeNull();
    // «Asignar» de cada conductor también se apaga con el mismo motivo.
    const fila = await screen.findByTestId("fila-conductor-10");
    const asignarFila = within(fila).getByRole("button", { name: "Asignar OCDMIT-001 a ESCALERAS KEVIN" });
    expect(asignarFila).toHaveAttribute("aria-disabled", "true");
    expect(asignarFila).toHaveAttribute("title", "Disponible a las 3:55 PM");
    // En lectura no se consultan candidatos.
    expect(JornadaDafService.candidatos).not.toHaveBeenCalled();
  });

  // ── Tarea de taller en su cajón (2026-10-16): era un MarcoModal con el error DETRÁS ──
  const TAREA = {
    id: 50,
    operativoId: null,
    identificador: null,
    tipo: "TAREA" as const,
    horaInicio: "09:00",
    horaFin: "10:00",
    cruzaMedianoche: false,
    conductorId: null,
    conductor: null,
    vehiculoId: 100,
    placa: "PMA7056",
    zonalOrigen: null,
    zonalDestino: null,
    compartidoConTramoId: null,
    descripcion: "Llevar PMA7056 a taller",
  };

  it("la tarea de taller abre su cajón, exige el conductor y el error del servidor queda en el cajón", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue({ ...PLAN, tramos: [TAREA] });
    vi.mocked(PlanificacionService.asignarTarea).mockRejectedValue({
      status: 409,
      originalError: {
        response: {
          data: { codigo: "SOLAPAMIENTO_HORARIO", mensaje: "ESCALERAS KEVIN ya tiene un tramo a esa hora." },
        },
      },
    });
    pasoAsignar(resumen());

    const tarjeta = (await screen.findByText("Llevar PMA7056 a taller")).closest("li")!;
    await usuario.click(within(tarjeta as HTMLElement).getByRole("button", { name: "Asignar conductor" }));

    const cajon = screen.getByRole("dialog", { name: "Llevar PMA7056 a taller" });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    // Sin conductor, «Asignar» valida: no envía nada y dice qué falta.
    await usuario.click(within(cajon).getByRole("button", { name: "Asignar" }));
    expect(PlanificacionService.asignarTarea).not.toHaveBeenCalled();
    expect(within(cajon).getByText("Falta: conductor")).toBeInTheDocument();

    await usuario.selectOptions(within(cajon).getByRole("combobox", { name: /Conductor/ }), "10");
    await usuario.click(within(cajon).getByRole("button", { name: "Asignar" }));

    expect(PlanificacionService.asignarTarea).toHaveBeenCalledWith(50, 10);
    expect(await within(cajon).findByText("ESCALERAS KEVIN ya tiene un tramo a esa hora.")).toBeInTheDocument();
  });

  it("quitar el conductor de una tarea confirma antes y avisa al terminar", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue({
      ...PLAN,
      tramos: [{ ...TAREA, conductorId: 10, conductor: "ESCALERAS KEVIN" }],
    });
    vi.mocked(PlanificacionService.quitar).mockResolvedValue({ liberados: [], aviso: null });
    pasoAsignar(resumen(), { onAviso });

    // Asignada, la tarea se abre desde su tramo en la línea de tiempo.
    await usuario.click(await screen.findByRole("button", { name: /Llevar PMA7056 a taller/ }));
    const cajon = screen.getByRole("dialog", { name: "Llevar PMA7056 a taller" });
    expect(within(cajon).getByText("Asignada a ESCALERAS KEVIN.")).toBeInTheDocument();

    await usuario.click(within(cajon).getByRole("button", { name: "Quitar asignación" }));
    expect(PlanificacionService.quitar).not.toHaveBeenCalled();
    await usuario.click(
      within(screen.getByRole("alertdialog", { name: "¿Quitar el conductor de la tarea?" })).getByRole(
        "button",
        { name: "Sí, quitar" },
      ),
    );

    await waitFor(() => expect(PlanificacionService.quitar).toHaveBeenCalledWith(50));
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("Se quitó el conductor de la tarea."));
  });

  it("el pie dice cuántos quedan y solo deja continuar con al menos uno cubierto", () => {
    pasoAsignar(resumen());
    expect(screen.getByRole("button", { name: "Continuar con 2 sin cubrir →" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(/Quedan 2 sin conductor/)).toBeInTheDocument();
    // El pie va fijo al borde inferior (D4).
    expect(document.querySelector("[data-pie-fijo]")).toHaveClass("ds-panel-pie-fijo");
  });

  it("sin pendientes, el pie dice «Continuar a Fin del día →»", () => {
    pasoAsignar(
      resumen({
        totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 },
        operativos: [operativo({ cubierto: true })],
      }),
    );
    expect(screen.getByRole("button", { name: "Continuar a Fin del día →" })).not.toHaveAttribute("aria-disabled");
    expect(screen.queryByText(/sin conductor$/)).toBeNull();
  });

  it("la línea pinta las horas libres del servidor, y las de horas extra lo dicen en palabras", async () => {
    vi.mocked(JornadaDafService.huecos).mockResolvedValue({
      fecha: FECHA,
      inicioJornada: "05:00",
      minimoMin: 60,
      zonalDestino: null,
      conductores: [
        {
          conductorId: 10,
          nombre: "ESCALERAS KEVIN",
          turno: "DIA",
          ventana: { inicio: 0, fin: 1440 },
          ventanaTurno: { inicio: 60, fin: 780 },
          huecos: [
            {
              horaInicio: "08:30",
              horaFin: "14:30",
              franja: { inicio: 210, fin: 570 },
              brutoMin: 360,
              utilMinimoMin: 300,
              aprovechableMin: null,
              desde: null,
              hacia: null,
              horasExtra: false,
            },
            {
              horaInicio: "18:00",
              horaFin: "20:00",
              franja: { inicio: 780, fin: 900 },
              brutoMin: 120,
              utilMinimoMin: 105,
              aprovechableMin: null,
              desde: null,
              hacia: null,
              horasExtra: true,
            },
          ],
        },
      ],
      vehiculos: [],
    });

    pasoAsignar(resumen());

    await waitFor(() => expect(screen.getAllByTestId("banda-hueco")).toHaveLength(2));
    // Sin chips «Libre…» bajo el nombre: van en el tooltip del conductor (y de cada banda).
    expect(screen.queryByRole("list", { name: /Horas libres de/ })).toBeNull();
    expect(screen.getByText("ESCALERAS KEVIN", { selector: "span[title]" })).toHaveAttribute(
      "title",
      "Libre 8:30 AM a 2:30 PM (útil 5 h) · Libre 6:00 PM a 8:00 PM (útil 1 h 45 min) · horas extra",
    );
    expect(JornadaDafService.huecos).toHaveBeenCalledWith(FECHA);
    const leyenda = screen.getByRole("list", { name: "Leyenda" });
    expect(within(leyenda).getByText(/Turno del conductor/)).toBeInTheDocument();
    expect(within(leyenda).getByText(/Operativo asignado/)).toBeInTheDocument();
    expect(within(leyenda).getByText(/Horario del operativo seleccionado/)).toBeInTheDocument();
    // La fila «Sin conductor» se retiró de la línea: los pendientes están en «Por asignar».
    expect(within(leyenda).queryByText(/Sin conductor/)).toBeNull();
    expect(within(leyenda).queryByText(/Hora libre/)).toBeNull();
  });

  it("si las horas libres no se pueden leer, la línea se dibuja igual, sin ellas", async () => {
    pasoAsignar(resumen());

    expect(await screen.findByTestId("fila-conductor-10")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /Horas libres de/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Hora libre \(desde/)).not.toBeInTheDocument();
  });
});

// ─────────────────────── Diálogo de candidatos ───────────────────────

const CANDIDATOS: RespuestaCandidatos = {
  operativo: {
    id: 1,
    identificador: "OCDMIT-001",
    formulario: "7. Operativos DMIT/UO",
    horaInicio: "14:00",
    horaFin: "18:00",
    zonal: "Quitumbe",
    tipoTransporte: "COMPLETO",
    esMacrooperativo: false,
  },
  actual: null,
  candidatos: [
    {
      conductorId: 10,
      nombre: "ESCALERAS KEVIN",
      turno: "DIA",
      vehiculoId: 100,
      placa: "PMA7056",
      categoria: "DISPONIBLE",
      motivo: "Disponible en ese horario",
      avisos: [],
      actual: false,
      asignable: true,
    },
    {
      conductorId: 12,
      nombre: "TOAPANTA MARCO",
      turno: "NOCHE",
      vehiculoId: 103,
      placa: "PMA9213",
      categoria: "FUERA_TURNO",
      motivo: "Fuera de su turno (Noche 18H00–07H00)",
      avisos: [],
      actual: false,
      asignable: true,
    },
    {
      conductorId: 13,
      nombre: "ANAGUANO DARWIN",
      turno: "DIA",
      vehiculoId: 101,
      placa: "PMA3375",
      categoria: "OCUPADO",
      motivo: "Ocupado 08H00–16H30 con OCPMO-001",
      avisos: [],
      actual: false,
      asignable: false,
    },
    {
      conductorId: 11,
      nombre: "QUISHPE JORGE",
      turno: "LIBRE",
      vehiculoId: 104,
      placa: "PMA4410",
      categoria: "LIBRE_INACTIVO",
      motivo: "De libre hoy · active «Usar conductores de libre»",
      avisos: [],
      actual: false,
      asignable: false,
    },
  ],
};

const dialogo = (
  props: Partial<React.ComponentProps<typeof DrawerCandidatos>> = {},
  op: OperativoJornada = operativo(),
) =>
  render(
    <DrawerCandidatos
      fecha={FECHA}
      operativo={op}
      soloLectura={false}
      motivoBloqueo={null}
      usarLibres={false}
      onCerrar={vi.fn()}
      onHecho={vi.fn()}
      {...props}
    />,
  );

describe("Cajón «Asignar / Cambiar conductor»", () => {
  it("muestra el motivo de cada uno y deshabilita a los ocupados y a los libres sin activar", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    dialogo();

    const ocupado = await screen.findByTestId("candidato-13");
    expect(within(ocupado).getByText("Ocupado 08H00–16H30 con OCPMO-001")).toBeInTheDocument();
    // Apagado CON su motivo en el `title` (estándar de botones): ya no es un rótulo «No disponible».
    const asignarOcupado = within(ocupado).getByRole("button", { name: "Asignar a ANAGUANO DARWIN" });
    expect(asignarOcupado).toHaveAttribute("aria-disabled", "true");
    expect(asignarOcupado).toHaveAttribute("title", "Ocupado 08H00–16H30 con OCPMO-001");
    expect(
      within(screen.getByTestId("candidato-11")).getByRole("button", {
        name: "Asignar a QUISHPE JORGE",
      }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(JornadaDafService.candidatos).toHaveBeenCalledWith(FECHA, 1);
  });

  it("«Asignar» envía el operativo, el conductor y el vehículo que propone el servidor", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ onHecho });

    await usuario.click(await screen.findByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith({
      fecha: FECHA,
      operativoIds: [1],
      conductorId: 10,
      vehiculoId: 100,
    });
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith("OCDMIT-001 asignado a ESCALERAS KEVIN."),
    );
  });

  /*
    REGLA 9 · RN-40: LA DAF ESCRIBE EXACTAMENTE DOS CAMPOS DEL OPERATIVO, conductor y placa.
    Hasta el 2026-10-08 lo vigilaba una prueba que CONTABA los controles habilitados del panel
    clásico de dos campos; ese panel se retiró con el rediseño de «Planificar el día». Ésta es su
    sucesora en el diálogo que lo reemplaza: no ofrece ningún control de captura del operativo
    (solo botones de acción), y lo que envía al asignar solo identifica el operativo y lleva
    conductor y vehículo. Si alguien agrega un campo —al diálogo o al cuerpo—, cae, y debe.
    El servidor sigue siendo la garantía (`ActualizarTransporteDto`, 2 propiedades).
  */
  it("RN-40 · la DAF solo escribe conductor y placa: sin campos del operativo y sin otros datos en el envío", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo();

    const boton = await screen.findByRole("button", { name: "Asignar a ESCALERAS KEVIN" });
    const dialog = screen.getByRole("dialog");
    for (const rol of ["textbox", "combobox", "spinbutton", "checkbox", "radio", "listbox"] as const) {
      expect(within(dialog).queryAllByRole(rol)).toHaveLength(0);
    }

    await usuario.click(boton);

    const enviado = vi.mocked(PlanificacionService.asignar).mock.calls[0][0];
    // Lo que identifica el operativo (fecha, operativos, tramos) + los DOS campos de la DAF.
    const permitidas = ["fecha", "operativoIds", "tramoIds", "conductorId", "vehiculoId"];
    expect(Object.keys(enviado).every((clave) => permitidas.includes(clave))).toBe(true);
    expect(enviado).toHaveProperty("conductorId");
    expect(enviado).toHaveProperty("vehiculoId");
  });

  it("fuera de turno ofrece «Asignar igual» y asigna igual (el aviso queda en su carril)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo();

    const fuera = await screen.findByTestId("candidato-12");
    expect(within(fuera).getByText("Fuera de su turno (Noche 18H00–07H00)")).toBeInTheDocument();
    await usuario.click(within(fuera).getByRole("button", { name: /Asignar igual/ }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith(
      expect.objectContaining({ conductorId: 12, vehiculoId: 103 }),
    );
  });

  it("con «Usar conductores de libre», el de libre se activa con su motivo y se asigna", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.activar).mockResolvedValue();
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ usarLibres: true });

    const libre = await screen.findByTestId("candidato-11");
    await usuario.click(within(libre).getByRole("button", { name: "Activar y asignar" }));
    const confirmar = within(libre).getByRole("button", { name: "Confirmar activación" });
    expect(confirmar).toHaveAttribute("aria-disabled", "true");
    await usuario.type(within(libre).getByRole("textbox"), "Faltan conductores");
    await usuario.click(confirmar);

    expect(PlanificacionService.activar).toHaveBeenCalledWith(FECHA, 11, "Faltan conductores");
    await waitFor(() =>
      expect(PlanificacionService.asignar).toHaveBeenCalledWith(
        expect.objectContaining({ conductorId: 11 }),
      ),
    );
  });

  it("«Quitar asignación» suelta cada tramo con conductor y lo devuelve a pendientes", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      actual: { conductorId: 10, nombre: "ESCALERAS KEVIN" },
    });
    vi.mocked(PlanificacionService.quitar).mockResolvedValue({ liberados: [], aviso: null });
    dialogo(
      { onHecho },
      operativo({
        cubierto: true,
        tramos: [
          { id: 7, tipo: "DEJAR", horaInicio: "13:30", horaFin: "14:00", conductorId: 10, conductor: "ESCALERAS KEVIN", vehiculoId: 100, placa: "PMA7056" },
          { id: 8, tipo: "RETIRAR", horaInicio: "18:00", horaFin: "18:30", conductorId: 10, conductor: "ESCALERAS KEVIN", vehiculoId: 100, placa: "PMA7056" },
        ],
      }),
    );

    expect(await screen.findByText("Asignado hoy a ESCALERAS KEVIN")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Quitar asignación" }));

    // Confirma antes (peligro): nada se suelta hasta «Sí, quitar».
    const confirmacion = screen.getByRole("alertdialog", {
      name: "¿Quitar la asignación de OCDMIT-001?",
    });
    expect(PlanificacionService.quitar).not.toHaveBeenCalled();
    await usuario.click(within(confirmacion).getByRole("button", { name: "Sí, quitar" }));

    await waitFor(() => expect(PlanificacionService.quitar).toHaveBeenCalledTimes(2));
    expect(PlanificacionService.quitar).toHaveBeenCalledWith(7);
    expect(PlanificacionService.quitar).toHaveBeenCalledWith(8);
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith("OCDMIT-001 vuelve a quedar sin conductor."),
    );
  });

  it("si el servidor rechaza «Quitar asignación», el error queda en la misma confirmación", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      actual: { conductorId: 10, nombre: "ESCALERAS KEVIN" },
    });
    vi.mocked(PlanificacionService.quitar).mockRejectedValue({
      status: 423,
      originalError: {
        response: {
          data: { codigo: "VENTANA_CARGA_CERRADA", mensaje: "La ventana de asignación está cerrada." },
        },
      },
    });
    dialogo(
      { onHecho },
      operativo({
        cubierto: true,
        tramos: [
          { id: 7, tipo: "DEJAR", horaInicio: "13:30", horaFin: "14:00", conductorId: 10, conductor: "ESCALERAS KEVIN", vehiculoId: 100, placa: "PMA7056" },
        ],
      }),
    );

    await usuario.click(await screen.findByRole("button", { name: "Quitar asignación" }));
    await usuario.click(screen.getByRole("button", { name: "Sí, quitar" }));

    const error = await screen.findByRole("alertdialog", { name: "No se pudo quitar la asignación" });
    expect(error).toBeInTheDocument();
    expect(onHecho).not.toHaveBeenCalled();
    // El cajón sigue abierto detrás: no se cerró para avisar en otra parte.
    expect(screen.getByRole("dialog", { name: /Cambiar conductor · OCDMIT-001/ })).toBeInTheDocument();
  });

  it("es un cajón: un solo diálogo, en consulta, con «Cerrar» en el pie", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    dialogo();

    await screen.findByTestId("candidato-10");
    const cajon = screen.getByRole("dialog", { name: "Asignar conductor · OCDMIT-001" });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(within(cajon).getAllByRole("button", { name: "Cerrar" }).length).toBeGreaterThan(0);
    expect(within(cajon).queryByRole("button", { name: /Guardar/ })).not.toBeInTheDocument();
  });

  // ── Sustitución de flota (2026-10-15) ──
  const PLACAS = {
    conductorId: 10,
    propuestoId: 100,
    vehiculos: [
      {
        vehiculoId: 100,
        placa: "PMA-7056",
        descripcion: null,
        tipo: "Camioneta",
        asientos: 4,
        propuesto: true,
        estado: "OK" as const,
        motivos: [],
        ocupadaPor: null,
      },
      {
        vehiculoId: 105,
        placa: "PMA-7895",
        descripcion: "Camioneta doble cabina",
        tipo: "Camioneta",
        asientos: 5,
        propuesto: false,
        estado: "AVISO" as const,
        motivos: [
          { codigo: "ARRANQUE_LEJOS", mensaje: "El vehículo amanece en otro sector.", tipo: "AVISO" as const },
        ],
        ocupadaPor: null,
      },
      {
        vehiculoId: 106,
        placa: "PMA-7058",
        descripcion: null,
        tipo: "Camioneta",
        asientos: 4,
        propuesto: false,
        estado: "DURO" as const,
        motivos: [
          { codigo: "VEHICULO_EN_TALLER", mensaje: "El vehículo está en el taller ese día.", tipo: "DURO" as const },
        ],
        ocupadaPor: null,
      },
      {
        vehiculoId: 107,
        placa: "PMA-9212",
        descripcion: null,
        tipo: "Camioneta",
        asientos: 4,
        propuesto: false,
        estado: "DURO" as const,
        motivos: [
          { codigo: "PLACA_OCUPADA", mensaje: "La placa PMA-9212 ya está con ZAMORA ANA de 09:00 a 11:00.", tipo: "DURO" as const },
        ],
        ocupadaPor: { conductorId: 8, nombre: "ZAMORA ANA", horaInicio: "09:00", horaFin: "11:00" },
      },
    ],
  };

  it("«Cambiar vehículo» pide las placas SOLO de ese candidato y el desplegable arranca en la propuesta", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.evaluarVehiculos).mockResolvedValue(PLACAS);
    dialogo();

    const kevin = await screen.findByTestId("candidato-10");
    // Al abrir no se pide ninguna placa: una llamada por candidato solo si se pulsa.
    expect(PlanificacionService.evaluarVehiculos).not.toHaveBeenCalled();
    await usuario.click(within(kevin).getByRole("button", { name: "Cambiar vehículo de ESCALERAS KEVIN" }));

    expect(PlanificacionService.evaluarVehiculos).toHaveBeenCalledWith({
      fecha: FECHA,
      operativoIds: [1],
      conductorId: 10,
    });
    const select = await within(kevin).findByRole("combobox", { name: "Vehículo de ESCALERAS KEVIN" });
    expect(select).toHaveValue("100");
  });

  it("la placa en taller u ocupada va deshabilitada con su motivo; la de aviso se elige y su aviso se lee", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.evaluarVehiculos).mockResolvedValue(PLACAS);
    dialogo();

    const kevin = await screen.findByTestId("candidato-10");
    await usuario.click(within(kevin).getByRole("button", { name: "Cambiar vehículo de ESCALERAS KEVIN" }));
    await within(kevin).findByRole("combobox", { name: "Vehículo de ESCALERAS KEVIN" });

    expect(within(kevin).getByRole("option", { name: "PMA-7058 (4 asientos) — en taller" })).toBeDisabled();
    expect(
      within(kevin).getByRole("option", { name: "PMA-9212 (4 asientos) — ocupada por ZAMORA ANA 09H00 a 11H00" }),
    ).toBeDisabled();
    const conAviso = within(kevin).getByRole("option", { name: "PMA-7895 · Camioneta doble cabina (5 asientos)" });
    expect(conAviso).toBeEnabled();

    await usuario.selectOptions(within(kevin).getByRole("combobox"), "105");
    expect(within(kevin).getByText("⚠ El vehículo amanece en otro sector.")).toBeInTheDocument();
  });

  it("asignar envía la placa elegida (RN-40: solo conductor y placa)", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.evaluarVehiculos).mockResolvedValue(PLACAS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ onHecho });

    const kevin = await screen.findByTestId("candidato-10");
    await usuario.click(within(kevin).getByRole("button", { name: "Cambiar vehículo de ESCALERAS KEVIN" }));
    await usuario.selectOptions(
      await within(kevin).findByRole("combobox", { name: "Vehículo de ESCALERAS KEVIN" }),
      "105",
    );
    // El único control de captura del diálogo es la placa (uno de los dos campos de la DAF).
    expect(within(screen.getByRole("dialog")).getAllByRole("combobox")).toHaveLength(1);
    await usuario.click(within(kevin).getByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith({
      fecha: FECHA,
      operativoIds: [1],
      conductorId: 10,
      vehiculoId: 105,
    });
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith("OCDMIT-001 asignado a ESCALERAS KEVIN."),
    );
  });

  it("«Sin vehículo» envía null y el mensaje dice que falta la placa", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.evaluarVehiculos).mockResolvedValue(PLACAS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ onHecho });

    const kevin = await screen.findByTestId("candidato-10");
    await usuario.click(within(kevin).getByRole("button", { name: "Cambiar vehículo de ESCALERAS KEVIN" }));
    await usuario.selectOptions(
      await within(kevin).findByRole("combobox", { name: "Vehículo de ESCALERAS KEVIN" }),
      "",
    );
    expect(
      within(kevin).getByText("⚠ Sin vehículo: el operativo sigue pendiente hasta tener placa."),
    ).toBeInTheDocument();
    await usuario.click(within(kevin).getByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith(
      expect.objectContaining({ conductorId: 10, vehiculoId: null }),
    );
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith(
        "OCDMIT-001 asignado a ESCALERAS KEVIN sin vehículo: falta la placa.",
      ),
    );
  });

  it("un candidato sin placa propuesta asigna sin vehículo y el mensaje lo dice", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      candidatos: [{ ...CANDIDATOS.candidatos[0], vehiculoId: null, placa: null }],
    });
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ onHecho });

    await usuario.click(await screen.findByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith(
        "OCDMIT-001 asignado a ESCALERAS KEVIN sin vehículo: falta la placa.",
      ),
    );
  });

  it("si la evaluación de placas falla, el mensaje del servidor se muestra tal cual", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.evaluarVehiculos).mockRejectedValue({
      isAxiosError: true,
      response: { status: 423, data: { codigo: "VENTANA_CARGA_CERRADA", mensaje: "La ventana de la DAF está cerrada." } },
    });
    dialogo();

    const kevin = await screen.findByTestId("candidato-10");
    await usuario.click(within(kevin).getByRole("button", { name: "Cambiar vehículo de ESCALERAS KEVIN" }));
    expect(await within(kevin).findByRole("alert")).toBeInTheDocument();
  });

  it("propios medios se conserva como acción secundaria", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(TransporteService.declararPropiosMedios).mockResolvedValue({
      id: 1,
      identificador: "OCDMIT-001",
      estadoTransporte: "PROPIOS_MEDIOS",
      conductor: null,
      vehiculo: null,
      asignadoEn: null,
      alertaActiva: false,
    });
    dialogo();

    await usuario.click(await screen.findByRole("button", { name: "Propios medios" }));
    expect(TransporteService.declararPropiosMedios).toHaveBeenCalledWith(1);
  });
});

// ─────────────────────────── Paso 3 ───────────────────────────

describe("Paso 3 · Fin del día", () => {
  const conGuardas = resumen({ finDelDia: [guarda()] });

  it("llega con el garaje sugerido elegido y lo confirma como GARAJE", async () => {
    const usuario = userEvent.setup();
    const onContinuar = vi.fn();
    vi.mocked(PlanificacionService.guardarFinDelDia).mockResolvedValue({
      guardadas: 1,
      errores: [],
    });
    enRouter(
      <PasoFinDelDia
        fecha={FECHA}
        resumen={conGuardas}
        soloLectura={false}
        motivoBloqueo={null}
        onRecargar={vi.fn().mockResolvedValue(conGuardas)}
        onVolver={vi.fn()}
        onContinuar={onContinuar}
        onAviso={vi.fn()}
      />,
    );

    const opciones = within(
      screen.getByRole("combobox", { name: "Dónde se guarda PMA7056" }),
    ).getAllByRole("option");
    // Los garajes del catálogo por su nombre, y el parqueadero: nada de «· sugerido» en el texto.
    expect(opciones.map((o) => o.textContent)).toEqual([
      "Elija…",
      "Garaje Centro",
      "Garaje Sur",
      "Parqueadero autorizado (requiere acta)",
    ]);
    expect(screen.getByRole("combobox", { name: "Dónde se guarda PMA7056" })).toHaveValue("3");
    expect(screen.getByText("Sugerido")).toBeInTheDocument();
    expect(screen.getByText("OCFIJ-002 · termina 17H00 en Centro")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Confirmar y continuar →" }));

    expect(PlanificacionService.guardarFinDelDia).toHaveBeenCalledWith(FECHA, [
      { vehiculoId: 100, tipo: "GARAJE", ubicacionId: 3, conductorId: 10 },
    ]);
    await waitFor(() => expect(onContinuar).toHaveBeenCalled());
  });

  it("con el catálogo REAL, un garaje que se llama como su zona se lee «Garaje …», y avisa «Garajes confirmados»", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    vi.mocked(PlanificacionService.guardarFinDelDia).mockResolvedValue({
      guardadas: 1,
      errores: [],
    });
    enRouter(
      <PasoFinDelDia
        fecha={FECHA}
        resumen={RESUMEN_REAL_HOJAS_EMITIDAS}
        soloLectura={false}
        motivoBloqueo={null}
        onRecargar={vi.fn().mockResolvedValue(RESUMEN_REAL_HOJAS_EMITIDAS)}
        onVolver={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={onAviso}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Dónde se guarda PBA-1235" });
    // Solo los garajes autorizados del catálogo (`resumen.garajes`), nunca «Zonal Calderón».
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Elija…",
      "Garaje Calderón",
      "Garaje Eloy Alfaro",
      "Garaje Los Chillos",
      "Garaje Matriz",
      "Garaje PRUEBA",
      "Garaje Quitumbe",
      "Parqueadero autorizado (requiere acta) · el conductor no lo tiene",
    ]);
    expect(select).toHaveValue("3");
    expect(screen.getByText("Sugerido")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Confirmar y continuar →" }));
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("Garajes confirmados: 1 vehículo"));
  });

  it("el distintivo «Sugerido» sigue al garaje más cercano, no a cualquiera elegido", async () => {
    const usuario = userEvent.setup();
    enRouter(
      <PasoFinDelDia
        fecha={FECHA}
        resumen={resumen({ finDelDia: [guarda({ ubicacionId: 4, ubicacion: "Garaje Sur" })] })}
        soloLectura={false}
        motivoBloqueo={null}
        onRecargar={vi.fn()}
        onVolver={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    const select = screen.getByRole("combobox", { name: "Dónde se guarda PMA7056" });
    expect(select).toHaveValue("4");
    expect(screen.getByText("Sugerido")).toBeInTheDocument();
    await usuario.selectOptions(select, "3");
    expect(screen.queryByText("Sugerido")).not.toBeInTheDocument();
  });

  it("el parqueadero exige el número de acta antes de confirmar", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.guardarFinDelDia).mockResolvedValue({
      guardadas: 1,
      errores: [],
    });
    enRouter(
      <PasoFinDelDia
        fecha={FECHA}
        resumen={conGuardas}
        soloLectura={false}
        motivoBloqueo={null}
        onRecargar={vi.fn().mockResolvedValue(conGuardas)}
        onVolver={vi.fn()}
        onContinuar={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    await usuario.selectOptions(
      screen.getByRole("combobox", { name: "Dónde se guarda PMA7056" }),
      "PARQUEADERO",
    );
    const confirmar = screen.getByRole("button", { name: "Confirmar y continuar →" });
    expect(confirmar).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Falta el número de acta");

    await usuario.type(screen.getByRole("textbox", { name: "N.º de acta de PMA7056" }), "ACTA-9");
    expect(confirmar).not.toHaveAttribute("aria-disabled");
    await usuario.click(confirmar);

    expect(PlanificacionService.guardarFinDelDia).toHaveBeenCalledWith(FECHA, [
      { vehiculoId: 100, tipo: "DOMICILIO", ubicacionId: null, conductorId: 10, actaNumero: "ACTA-9" },
    ]);
  });

  it("un acta que no es la vigente vuelve en la fila del vehículo y no avanza", async () => {
    const usuario = userEvent.setup();
    const onContinuar = vi.fn();
    vi.mocked(PlanificacionService.guardarFinDelDia).mockResolvedValue({
      guardadas: 0,
      errores: [{ vehiculoId: 100, motivo: "El acta N.º ACTA-1 no es la vigente de ESCALERAS KEVIN: revise el número." }],
    });
    enRouter(
      <PasoFinDelDia
        fecha={FECHA}
        resumen={conGuardas}
        soloLectura={false}
        motivoBloqueo={null}
        onRecargar={vi.fn().mockResolvedValue(conGuardas)}
        onVolver={vi.fn()}
        onContinuar={onContinuar}
        onAviso={vi.fn()}
      />,
    );

    await usuario.click(screen.getByRole("button", { name: "Confirmar y continuar →" }));

    expect(await screen.findByText(/no es la vigente de ESCALERAS KEVIN/)).toBeInTheDocument();
    expect(onContinuar).not.toHaveBeenCalled();
  });
});

// ─────────────────────────── Paso 4 ───────────────────────────

describe("Paso 4 · Finalizar transporte (flujo secuencial, 2026-12-11)", () => {
  const pasoEmitir = (datos: ResumenJornadaDaf, onAviso = vi.fn()) =>
    render(
      <PasoEmitir
        fecha={FECHA}
        resumen={datos}
        onRecargar={vi.fn().mockResolvedValue(datos)}
        onVolver={vi.fn()}
        onAviso={onAviso}
      />,
    );
  const asignado = operativo({
    id: 1,
    conductores: [{ id: 10, nombre: "ESCALERAS KEVIN" }],
    placas: ["PMA-7056"],
  });

  it("con todo cargado y uno sin cubrir, finaliza y avisa que pasa a Dirección", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    pasoEmitir(
      resumen({
        operativos: [
          asignado,
          operativo({ id: 2, identificador: "OCDMIT-002", sinCubrir: "Sin conductores libres" }),
        ],
      }),
      onAviso,
    );

    expect(document.querySelector("[data-finalizar-transporte]")).toHaveTextContent(
      "✓ Listo · 1 sin cubrir con motivo.",
    );
    await usuario.click(screen.getByRole("button", { name: "Finalizar transporte" }));

    expect(JornadaDafService.finalizar).toHaveBeenCalledWith(FECHA);
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("Transporte finalizado · enviado a Dirección."));
  });

  it("con un operativo sin conductor ni vehículo, no finaliza y dice cuál falta", async () => {
    const usuario = userEvent.setup();
    pasoEmitir(resumen({ operativos: [asignado, operativo({ id: 2, identificador: "OCDMIT-002" })] }));

    expect(document.querySelector("[data-finalizar-transporte]")).toHaveTextContent(
      "Falta 1 operativo sin conductor o vehículo: OCDMIT-002.",
    );
    const boton = screen.getByRole("button", { name: "Finalizar transporte" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    await usuario.click(boton);
    expect(JornadaDafService.finalizar).not.toHaveBeenCalled();
  });

  it("finalizado, lo dice y no ofrece el botón", () => {
    pasoEmitir(resumen({ operativos: [asignado], finalizado: true }));

    expect(document.querySelector("[data-transporte-finalizado]")).toHaveTextContent(
      "El cuadro está listo para que Dirección lo apruebe y firme.",
    );
    expect(screen.queryByRole("button", { name: "Finalizar transporte" })).toBeNull();
  });
});

describe("Paso 4 · Emitir", () => {
  const paraEmitir = (estados: ("PENDIENTE" | "EMITIDA" | "PENDIENTE_CAMBIO")[]) =>
    resumen({
      conductores: estados.map((estado, i) =>
        conductor({
          id: 10 + i,
          nombre: `CONDUCTOR ${i + 1}`,
          hojaRuta: { estado, emitidaEn: null },
        }),
      ),
      finDelDia: [guarda({ declarada: { tipo: "GARAJE", ubicacion: "Garaje Centro", ubicacionId: 3, conductorId: 10, actaNumero: null } })],
    });

  it("«Emitir todas» emite sin conductor; «Emitir» de una fila, con el suyo", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.emitir).mockResolvedValue({ emitidas: 2, hojas: [] });
    const datos = paraEmitir(["PENDIENTE", "PENDIENTE"]);
    render(
      <PasoEmitir
        fecha={FECHA}
        resumen={datos}
        onRecargar={vi.fn().mockResolvedValue(datos)}
        onVolver={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    await usuario.click(screen.getByRole("button", { name: "Emitir todas las hojas de ruta" }));
    expect(JornadaDafService.emitir).toHaveBeenCalledWith(FECHA, undefined);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Emitir la hoja de CONDUCTOR 2" })).not.toHaveAttribute("aria-disabled"),
    );
    await usuario.click(screen.getByRole("button", { name: "Emitir la hoja de CONDUCTOR 2" }));
    expect(JornadaDafService.emitir).toHaveBeenLastCalledWith(FECHA, 11);
  });

  it("una hoja cambiada después de emitir vuelve a «Pendiente (cambio posterior)»", () => {
    render(
      <PasoEmitir
        fecha={FECHA}
        resumen={paraEmitir(["EMITIDA", "PENDIENTE_CAMBIO"])}
        onRecargar={vi.fn()}
        onVolver={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    const cambiada = screen.getByTestId("hoja-11");
    expect(within(cambiada).getByText("Pendiente (cambio posterior)")).toBeInTheDocument();
    expect(within(cambiada).getByRole("button", { name: /Emitir/ })).not.toHaveAttribute("aria-disabled");
    expect(within(screen.getByTestId("hoja-10")).getByRole("button", { name: /Ver hoja/ }))
      .toBeInTheDocument();
    expect(within(cambiada).getByText("PMA7056 · guarda en Garaje Centro")).toBeInTheDocument();
  });

  it("con el catálogo REAL dice «guarda en Garaje Calderón», no el nombre de la zona a secas", () => {
    render(
      <PasoEmitir
        fecha={FECHA}
        resumen={RESUMEN_REAL_HOJAS_EMITIDAS}
        onRecargar={vi.fn()}
        onVolver={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    expect(
      within(screen.getByTestId("hoja-52")).getByText("PBA-1235 · guarda en Garaje Calderón"),
    ).toBeInTheDocument();
  });

  it("con todas emitidas, el botón principal dice «✓ Hojas emitidas»", () => {
    render(
      <PasoEmitir
        fecha={FECHA}
        resumen={paraEmitir(["EMITIDA", "EMITIDA"])}
        onRecargar={vi.fn()}
        onVolver={vi.fn()}
        onAviso={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "✓ Hojas emitidas" })).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByText(
        "La orden de movilización oficial y su número se emiten en el sistema de órdenes de movilización.",
      ),
    ).toBeInTheDocument();
  });
});

// ─────────────────────────── Stepper ───────────────────────────

describe("Stepper de «Planificar el día»", () => {
  const pagina = () =>
    render(
      <MemoryRouter initialEntries={[`/home/cuadro/transporte?fecha=${FECHA}`]}>
        <FechaDafProvider>
          <AsignacionTransportePage />
        </FechaDafProvider>
      </MemoryRouter>,
    );

  it("abre en el paso que deriva de la jornada y no deja saltar a uno no alcanzado", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(resumen());
    pagina();

    expect(await screen.findByRole("heading", { name: "Paso 2 · Asignar conductores" }))
      .toBeInTheDocument();
    const pasos = screen.getByRole("list", { name: "Pasos de la planificación" });
    expect(within(pasos).getByRole("button", { name: /Emitir/ })).toHaveAttribute("aria-disabled", "true");
    expect(within(pasos).getByRole("button", { name: /Fin del día/ })).toHaveAttribute("aria-disabled", "true");

    await usuario.click(within(pasos).getByRole("button", { name: /Preparar/ }));
    expect(screen.getByRole("heading", { name: "Paso 1 · Preparar la jornada" })).toBeInTheDocument();
  });

  it("flujo secuencial: sin los operativos aprobados, el paso 2 espera a las áreas (2026-12-11)", async () => {
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(
      resumen({
        habilitacion: {
          habilitado: false,
          registroAbierto: false,
          departamentosPendientes: ["DMIP · Unidad de Operativos"],
        },
      }),
    );
    pagina();

    await screen.findByRole("heading", { name: "Paso 2 · Asignar conductores" });
    expect(document.querySelector("[data-espera-daf]")).toHaveTextContent(
      "Esperando la aprobación de DMIP · Unidad de Operativos.",
    );
    const asignar = screen.getByRole("button", { name: /Asignar sugeridos/ });
    expect(asignar).toHaveAttribute("aria-disabled", "true");
    expect(asignar).toHaveAttribute("title", "Esperando la aprobación de DMIP · Unidad de Operativos");
  });

  it("motivoEsperaDaf: habilitado, registro abierto y varias áreas", () => {
    expect(motivoEsperaDaf(undefined)).toBeNull();
    expect(
      motivoEsperaDaf({ habilitado: true, registroAbierto: false, departamentosPendientes: [] }),
    ).toBeNull();
    expect(
      motivoEsperaDaf({
        habilitado: false,
        registroAbierto: true,
        departamentosPendientes: ["A", "B"],
      }),
    ).toBe("Esperando el cierre del registro de operativos y la aprobación de A y B");
  });

  it("con las hojas emitidas abre en Emitir, y el paso actual completado lleva ✓", async () => {
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(
      resumen({
        totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 },
        conductores: [conductor({ hojaRuta: { estado: "EMITIDA", emitidaEn: null } })],
        finDelDia: [
          guarda({
            declarada: {
              tipo: "GARAJE",
              ubicacion: "Garaje Centro",
              ubicacionId: 3,
              conductorId: 10,
              actaNumero: null,
            },
          }),
        ],
      }),
    );
    pagina();

    expect(await screen.findByRole("heading", { name: "Paso 4 · Emitir hojas de ruta" }))
      .toBeInTheDocument();
    const pasos = screen.getByRole("list", { name: "Pasos de la planificación" });
    const actual = within(pasos).getByRole("button", { name: /Emitir/ });
    expect(actual.closest("li")).toHaveAttribute("aria-current", "step");
    // ✓ y no el número: el halo dice «aquí», el ✓ dice «hecho».
    expect(within(actual).getByText("completado")).toBeInTheDocument();
    expect(within(actual).queryByText("4")).not.toBeInTheDocument();
  });

  it("con todo asignado abre en Fin del día aunque falte confirmar los vehículos", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(
      resumen({
        preparacion: { ...resumen().preparacion, listos: false, pendientes: 1 },
        totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 },
        finDelDia: [guarda()],
      }),
    );
    pagina();

    expect(await screen.findByRole("heading", { name: "Paso 3 · Dónde se guarda cada vehículo" }))
      .toBeInTheDocument();
    const pasos = screen.getByRole("list", { name: "Pasos de la planificación" });
    expect(within(pasos).getByRole("button", { name: /Emitir/ })).toHaveAttribute("aria-disabled", "true");
    // Se puede volver al 1 a resolver lo pendiente.
    await usuario.click(within(pasos).getByRole("button", { name: /Preparar/ }));
    expect(screen.getByRole("heading", { name: "Paso 1 · Preparar la jornada" })).toBeInTheDocument();
  });

  it("sin requisitos listos abre en Preparar", async () => {
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(
      resumen({ preparacion: { ...resumen().preparacion, listos: false, pendientes: 1 } }),
    );
    pagina();

    expect(await screen.findByRole("heading", { name: "Paso 1 · Preparar la jornada" }))
      .toBeInTheDocument();
    const pasos = screen.getByRole("list", { name: "Pasos de la planificación" });
    expect(within(pasos).getByRole("button", { name: /Asignar/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("con la respuesta REAL del servidor (hojas emitidas) abre en Emitir", async () => {
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(RESUMEN_REAL_HOJAS_EMITIDAS);
    pagina();

    expect(await screen.findByRole("heading", { name: "Paso 4 · Emitir hojas de ruta" }))
      .toBeInTheDocument();
  });

  it("al cambiar la fecha vuelve a derivar el paso de la jornada nueva", async () => {
    vi.mocked(JornadaDafService.resumen).mockImplementation(async (fecha: string) =>
      fecha === FECHA
        ? RESUMEN_REAL_HOJAS_EMITIDAS
        : resumen({ preparacion: { ...resumen().preparacion, listos: false, pendientes: 1 } }),
    );
    pagina();
    expect(await screen.findByRole("heading", { name: "Paso 4 · Emitir hojas de ruta" }))
      .toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Fecha de la jornada/), {
      target: { value: "2026-10-10" },
    });

    expect(await screen.findByRole("heading", { name: "Paso 1 · Preparar la jornada" }))
      .toBeInTheDocument();
  });

  it("una respuesta que llega TARDE (fecha abandonada) no pisa la de la fecha elegida", async () => {
    // La primera lectura (otra fecha) tarda; la segunda (la elegida, hojas emitidas) llega antes.
    let soltarLaVieja: (valor: ResumenJornadaDaf) => void = () => undefined;
    vi.mocked(JornadaDafService.resumen).mockImplementation((fecha: string) =>
      fecha === FECHA
        ? Promise.resolve(RESUMEN_REAL_HOJAS_EMITIDAS)
        : new Promise<ResumenJornadaDaf>((resolver) => {
            soltarLaVieja = resolver;
          }),
    );
    render(
      <MemoryRouter initialEntries={["/home/cuadro/transporte?fecha=2026-10-01"]}>
        <FechaDafProvider>
          <AsignacionTransportePage />
        </FechaDafProvider>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText(/Fecha de la jornada/), { target: { value: FECHA } });
    expect(await screen.findByRole("heading", { name: "Paso 4 · Emitir hojas de ruta" }))
      .toBeInTheDocument();

    // Llega la vieja (sin requisitos): la pantalla sigue en la fecha elegida.
    await act(async () => {
      soltarLaVieja(
        resumen({ preparacion: { ...resumen().preparacion, listos: false, pendientes: 1 } }),
      );
    });
    expect(screen.getByRole("heading", { name: "Paso 4 · Emitir hojas de ruta" })).toBeInTheDocument();
  });
});

// ─────────────────────── Plantilla visual (2026-10-24) ───────────────────────

describe("Plantilla visual de «Planificar el día»", () => {
  const pagina = () =>
    render(
      <MemoryRouter initialEntries={[`/home/cuadro/transporte?fecha=${FECHA}`]}>
        <FechaDafProvider>
          <AsignacionTransportePage />
        </FechaDafProvider>
      </MemoryRouter>,
    );

  /** Paso 1 con la ventana todavía cerrada: el servidor manda el requisito `VENTANA` en espera. */
  const enEspera = () =>
    resumen({
      preparacion: {
        ...resumen().preparacion,
        listos: false,
        pendientes: 1,
        requisitos: [
          {
            clave: "CUADRO",
            estado: "PENDIENTE",
            titulo: "Cuadro del día sin aprobar",
            detalle: "La Dirección aún no aprueba el cuadro.",
            accion: { tipo: "VER_MATRIZ" },
          },
          {
            clave: "VENTANA",
            estado: "ESPERA",
            titulo: "La asignación abre a las 15H00",
            detalle: "Mientras tanto puede revisar todo en modo lectura.",
            accion: null,
          },
        ],
      },
      ventana: {
        abierta: false,
        horaApertura: "15:00",
        horaCierre: "16:50",
        mensaje: "",
        zonaHoraria: "America/Guayaquil",
      },
    });

  it("el encabezado dice el módulo, el título, el subtítulo y lleva la fecha a la derecha", async () => {
    vi.mocked(JornadaDafService.resumen).mockResolvedValue(enEspera());
    pagina();

    expect(await screen.findByRole("heading", { level: 1, name: "Planificar el día" }))
      .toBeInTheDocument();
    expect(screen.getByText("Transporte · DAF")).toHaveClass("page-heading-kicker");
    expect(
      screen.getByText("Prepare, asigne y emita el transporte de la jornada en cuatro pasos."),
    ).toHaveClass("page-heading-subtitle");
    expect(screen.getByLabelText("Fecha de la jornada")).toHaveValue(FECHA);
  });

  it("la ventana en espera va como chip bajo la fecha, como en Registro (sin banner ni monoespaciado)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // 11:53 en Quito: faltan 03:07 para las 15:00.
    vi.setSystemTime(new Date("2026-10-09T16:53:00Z"));
    try {
      vi.mocked(JornadaDafService.resumen).mockResolvedValue(enEspera());
      pagina();

      await screen.findByRole("heading", { name: "Paso 1 · Preparar la jornada" });
      const chip = document.querySelector("[data-chip-ventana]") as HTMLElement;
      expect(chip).toHaveAttribute("data-chip-ventana", "por-abrir");
      expect(chip).toHaveTextContent("⏱ Abre 3:00 PM · quedan 3 h 7 min");
      expect(screen.queryByText("03:07")).toBeNull();
      expect(screen.queryByText(/La asignación abre a las 15H00/)).toBeNull();
      const paso = screen.getByRole("region", { name: "Paso 1 · Preparar la jornada" });
      expect(within(paso).queryByText(/La asignación abre/)).toBeNull();
      expect(within(paso).getByText("Cuadro del día sin aprobar")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

// ─────────────────────── Compartir unidad (2026-10-19) ───────────────────────

describe("Compartir unidad · la DAF ejecuta lo que pidió quien registró", () => {
  const ANFITRION = {
    operativoId: 600,
    identificador: "OCPMO-001",
    formulario: "2. CONTROL DE PMO",
    horaInicio: "08:00",
    horaFin: "16:30",
    conductor: { id: 53, nombre: "ESCALERAS KEVIN" },
    vehiculo: { id: 80, placa: "PMA-3370", asientos: 4 },
    asientosLibres: 3,
    solicitado: true,
    compatible: true,
    motivo: null,
  };

  it("los asientos se cuentan por momento: 3 de 3 al dejar y al retirar (PMA-3370 con 3) y, si no cabe, el motivo", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.compartibles).mockResolvedValue({
      operativoId: 1,
      identificador: "OCPMO-004",
      solicitado: { operativoId: 600, identificador: "OCPMO-001" },
      anfitriones: [
        {
          ...ANFITRION,
          vehiculo: { id: 80, placa: "PMA-3370", asientos: 3 },
          asientosLibres: 1,
          personasConInvitado: 3,
          asientosPorMomento: [
            { tipo: "DEJAR", hora: "08:00", ocupados: 3 },
            { tipo: "RETIRAR", hora: "16:00", ocupados: 3 },
          ],
        },
        {
          ...ANFITRION,
          operativoId: 602,
          identificador: "OCPMO-007",
          solicitado: false,
          vehiculo: { id: 81, placa: "PMA-7057", asientos: 2 },
          asientosLibres: 0,
          personasConInvitado: null,
          asientosPorMomento: [],
          compatible: false,
          motivo:
            "No caben a las 08:00: la unidad llevaría 3 personas y el vehículo tiene 2 asientos.",
        },
      ],
    });
    dialogo({}, operativo({ compartirCon: { id: 600, identificador: "OCPMO-001" } }));

    const conSitio = await screen.findByTestId("compartible-600");
    expect(
      within(conSitio).getByText(
        /PMA-3370 · Al dejar \(08:00\): 3 de 3 · Al retirar \(16:00\): 3 de 3/,
      ),
    ).toBeInTheDocument();

    const lleno = screen.getByTestId("compartible-602");
    expect(within(lleno).getByText(/PMA-7057 · 0 de 2 asientos libres/)).toBeInTheDocument();
    expect(
      within(lleno).getByText(
        "No caben a las 08:00: la unidad llevaría 3 personas y el vehículo tiene 2 asientos.",
      ),
    ).toBeInTheDocument();
    expect(within(lleno).getByRole("button", { name: /con OCPMO-007/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("el cajón ofrece «Compartir unidad» con el pedido primero, y lo ejecuta con un clic", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.compartibles).mockResolvedValue({
      operativoId: 1,
      identificador: "OCDMIT-001",
      solicitado: { operativoId: 600, identificador: "OCPMO-001" },
      anfitriones: [
        ANFITRION,
        {
          ...ANFITRION,
          operativoId: 601,
          identificador: "OCPMO-003",
          solicitado: false,
          compatible: false,
          motivo: "No piden el mismo traslado.",
        },
      ],
    });
    vi.mocked(PlanificacionService.compartir).mockResolvedValue({
      compartidoCon: { operativoId: 600, identificador: "OCPMO-001" },
    });
    dialogo({ onHecho }, operativo({ compartirCon: { id: 600, identificador: "OCPMO-001" } }));

    // Lo que pidió quien registró, a la vista de la DAF.
    expect(screen.getByText("Pide compartir con OCPMO-001")).toBeInTheDocument();
    const pedido = await screen.findByTestId("compartible-600");
    expect(within(pedido).getByText("Solicitado por el registrante")).toBeInTheDocument();
    expect(within(pedido).getByText(/PMA-3370 · 3 de 4 asientos libres/)).toBeInTheDocument();

    // El incompatible, apagado con su motivo (regla 6).
    const otro = screen.getByTestId("compartible-601");
    expect(within(otro).getByRole("button", { name: "Compartir unidad con OCPMO-003" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await usuario.click(within(pedido).getByRole("button", { name: "Compartir unidad con OCPMO-001" }));
    expect(PlanificacionService.compartir).toHaveBeenCalledWith(1, 600);
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith(
        "OCDMIT-001 comparte la unidad de OCPMO-001 (ESCALERAS KEVIN · PMA-3370).",
      ),
    );
  });

  it("quitar al anfitrión avisa antes a quién deja sin conductor, y después dice lo que respondió el servidor", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      actual: { conductorId: 10, nombre: "ESCALERAS KEVIN" },
    });
    vi.mocked(PlanificacionService.quitar).mockResolvedValue({
      liberados: [{ operativoId: 2, identificador: "OCPMO-004" }],
      aviso: "1 operativo que compartía esta unidad quedó sin conductor: OCPMO-004.",
    });
    dialogo(
      { onHecho, invitados: ["OCPMO-004"] },
      operativo({
        cubierto: true,
        tramos: [
          { id: 7, tipo: "DEJAR", horaInicio: "08:00", horaFin: "08:30", conductorId: 10, conductor: "ESCALERAS KEVIN", vehiculoId: 100, placa: "PMA7056" },
        ],
      }),
    );

    await usuario.click(await screen.findByRole("button", { name: "Quitar asignación" }));
    const confirmacion = screen.getByRole("alertdialog", {
      name: "¿Quitar la asignación de OCDMIT-001?",
    });
    expect(confirmacion).toHaveTextContent(
      "1 operativo que comparte esta unidad quedará sin conductor: OCPMO-004.",
    );
    await usuario.click(within(confirmacion).getByRole("button", { name: "Sí, quitar" }));
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith(
        "OCDMIT-001 vuelve a quedar sin conductor. 1 operativo que compartía esta unidad quedó sin conductor: OCPMO-004.",
      ),
    );
  });

  it("«la misma unidad»: dice qué comparten y si la unidad hace el retiro; si queda pendiente, lo avisa", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    vi.mocked(PlanificacionService.compartibles).mockResolvedValue({
      operativoId: 1,
      identificador: "OCDMIT-001",
      solicitado: { operativoId: 600, identificador: "OCPMO-001" },
      anfitriones: [
        {
          ...ANFITRION,
          comparte: ["dejar"],
          propios: ["retirar"],
          propiosViables: false,
          motivoPropios: "Ya tiene un tramo a esa hora.",
        },
      ],
    });
    vi.mocked(PlanificacionService.compartir).mockResolvedValue({
      compartidoCon: { operativoId: 600, identificador: "OCPMO-001" },
      tramosPropios: [{ tramoId: 21, tipo: "RETIRAR", asignado: false, motivo: "Ya tiene un tramo a esa hora." }],
      aviso: "El retiro quedó pendiente: Ya tiene un tramo a esa hora. Asígnelo con «Asignar conductor».",
    });
    dialogo({ onHecho: vi.fn() }, operativo({ compartirCon: { id: 600, identificador: "OCPMO-001" } }));

    expect(await screen.findByTestId("misma-unidad-600")).toHaveTextContent(
      "Comparte: dejar · Retiro con la misma unidad: no viable (Ya tiene un tramo a esa hora.)",
    );
    await usuario.click(screen.getByRole("button", { name: "Compartir unidad con OCPMO-001" }));
    expect(await screen.findByText(/El retiro quedó pendiente/)).toBeInTheDocument();
  });

  it("con una asignación ya hecha no se ofrece compartir", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      actual: { conductorId: 10, nombre: "ESCALERAS KEVIN" },
    });
    vi.mocked(PlanificacionService.compartibles).mockResolvedValue({
      operativoId: 1,
      identificador: "OCDMIT-001",
      solicitado: null,
      anfitriones: [ANFITRION],
    });
    dialogo({}, operativo({ cubierto: true }));

    expect(await screen.findByText("Asignado hoy a ESCALERAS KEVIN")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Compartir unidad" })).toBeNull();
  });

  it("la tarjeta del pendiente dice lo que pidió quien registró", async () => {
    pasoAsignar(
      resumen({
        operativos: [
          operativo({ compartirCon: { id: 600, identificador: "OCPMO-001" } }),
          operativo({
            id: 2,
            identificador: "OCPMO-009",
            esMacrooperativo: true,
            justificacionExclusivo: "Traslada equipo pesado",
          }),
        ],
      }),
    );

    expect(await screen.findByTestId("intencion-1")).toHaveTextContent(
      "Pide compartir con OCPMO-001",
    );
    expect(screen.getByTestId("intencion-2")).toHaveTextContent("Exclusivo: Traslada equipo pesado");
  });
});

// ──────────── El «completo» deja y retira en su punto (caso 21-OCT, 2026-10-21) ────────────

describe("El «completo» deja y retira en su punto (2026-10-21)", () => {
  it("«Asignar automáticamente» confirma también una propuesta hecha solo de traslados en una unidad ya asignada", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    const propuesta = {
      estrategia: "por dificultad, sin activar libres",
      cubiertos: 4,
      total: 4,
      avisos: 0,
      asignaciones: [],
      activaciones: [],
      compartidos: [
        { tramoId: 47, compartidoConTramoId: 46 },
        { tramoId: 48, compartidoConTramoId: 46 },
      ],
      sinRecurso: [],
    };
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue(propuesta);
    vi.mocked(PlanificacionService.confirmar).mockResolvedValue({
      aplicadas: 0,
      omitidas: [],
      activados: [],
      compartidos: 2,
      compartidosOmitidos: [],
      correlacionId: "c0ffee00-0000-4000-8000-000000000002",
    });
    const despues = resumen({ totales: { ...resumen().totales, cubiertos: 2, sinConductor: 0 } });
    const tramoPendiente = (id: number) => ({
      id,
      tipo: "DEJAR" as const,
      horaInicio: "08:00",
      horaFin: "08:30",
      conductorId: null,
      conductor: null,
      vehiculoId: null,
      placa: null,
    });
    const antes = resumen({
      operativos: [
        operativo({ tramos: [tramoPendiente(47)] }),
        operativo({ id: 2, identificador: "OCPMO-001", tramos: [tramoPendiente(48)] }),
      ],
    });

    pasoAsignar(antes, { onAviso, onRecargar: vi.fn().mockResolvedValue(despues) });
    // La N cuenta también los pendientes que viajan en una unidad ya asignada.
    await usuario.click(await screen.findByRole("button", { name: "✨ Asignar sugeridos (2)" }));

    await waitFor(() =>
      expect(PlanificacionService.confirmar).toHaveBeenCalledWith(FECHA, propuesta),
    );
    await waitFor(() =>
      expect(onAviso).toHaveBeenCalledWith(
        "2 operativos asignados automáticamente. 2 traslados viajan en una unidad ya asignada (misma unidad, mismo punto).",
      ),
    );
  });

  it("en el cajón, el conductor de la unidad del «completo» dice «Comparte unidad con X» y comparte", async () => {
    const usuario = userEvent.setup();
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS,
      candidatos: [
        {
          conductorId: 53,
          nombre: "SOSA JOSE LUIS",
          turno: "DIA",
          vehiculoId: 60,
          placa: "PMA-3370",
          categoria: "COMPARTE",
          motivo: "Comparte unidad con OCPMO-001",
          avisos: [],
          actual: false,
          asignable: false,
          compartirCon: { operativoId: 66, identificador: "OCPMO-001" },
        },
        ...CANDIDATOS.candidatos,
      ],
    });
    vi.mocked(PlanificacionService.compartir).mockResolvedValue({
      compartidoCon: { operativoId: 66, identificador: "OCPMO-001" },
    });
    dialogo({ onHecho });

    const sosa = await screen.findByTestId("candidato-53");
    expect(within(sosa).getByText("Comparte unidad con OCPMO-001")).toBeInTheDocument();
    expect(within(sosa).getByText("Misma unidad")).toBeInTheDocument();
    await usuario.click(
      within(sosa).getByRole("button", {
        name: "Compartir unidad con OCPMO-001 (SOSA JOSE LUIS)",
      }),
    );

    expect(PlanificacionService.compartir).toHaveBeenCalledWith(1, 66);
    expect(PlanificacionService.asignar).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith(
        "OCDMIT-001 comparte la unidad de OCPMO-001 (SOSA JOSE LUIS · PMA-3370).",
      ),
    );
  });
});

// ─────────────────────── Reparto de carga de los conductores (2026-10-30) ───────────────────────

/** Los mismos candidatos con las señales de carga que calcula el servidor. */
const CANDIDATOS_CON_CARGA: RespuestaCandidatos = {
  ...CANDIDATOS,
  candidatos: CANDIDATOS.candidatos.map((candidato) =>
    candidato.conductorId === 10
      ? {
          ...candidato,
          indiceCarga: 14,
          nivelFatiga: "ROJO",
          operativosAsignados: 6,
          cuotaJusta: 8,
          desviacionCarga: 6,
          nivelEquidad: "ENCIMA",
        }
      : {
          ...candidato,
          indiceCarga: 2,
          nivelFatiga: "VERDE",
          operativosAsignados: 1,
          cuotaJusta: 8,
          desviacionCarga: -6,
          nivelEquidad: "DEBAJO",
        },
  ),
};

describe("Cajón de candidatos · reparto de carga (2026-10-30)", () => {
  it("cada candidato lleva su etiqueta de carga y «Ver reparto de carga» abre la vista en el mismo cajón", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS_CON_CARGA);
    dialogo();

    const alto = await screen.findByTestId("candidato-10");
    expect(within(alto).getByText("Carga Alta")).toBeInTheDocument();
    expect(within(screen.getByTestId("candidato-12")).getByText("Carga Baja")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Ver reparto de carga" }));

    // Una VISTA del mismo cajón (un solo diálogo), en modo consulta: sin «Agregar/Asignar» en el reparto.
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByText(/Solo consulta: asigne al conductor/)).toBeInTheDocument();
    expect(screen.queryByTestId("candidato-10")).not.toBeInTheDocument();
    expect(screen.getByText(/No disponible: Ocupado 08H00–16H30 con OCPMO-001/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Asignar/ })).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Volver a los conductores" }));
    expect(await screen.findByTestId("candidato-10")).toBeInTheDocument();
  });

  it("sin carga calculada (contrato anterior) no se ofrece el reparto", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    dialogo();

    await screen.findByTestId("candidato-10");
    expect(screen.queryByRole("button", { name: "Ver reparto de carga" })).not.toBeInTheDocument();
  });

  it("asignar a un conductor con «Carga Alta» asigna igual y avisa (informativo); con carga baja no avisa", async () => {
    const usuario = userEvent.setup();
    const info = vi.spyOn(toast, "info");
    const onHecho = vi.fn();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS_CON_CARGA);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo({ onHecho });

    await usuario.click(await screen.findByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    await waitFor(() =>
      expect(onHecho).toHaveBeenCalledWith("OCDMIT-001 asignado a ESCALERAS KEVIN."),
    );
    expect(info).toHaveBeenCalledWith("Carga alta de operativos", {
      texto:
        "ESCALERAS KEVIN tiene una carga alta de operativos (6 operativos esta semana). Considere repartir con quien tenga menos carga.",
    });

    info.mockClear();
    await usuario.click(screen.getByRole("button", { name: "Asignar igual a TOAPANTA MARCO" }));
    await waitFor(() => expect(PlanificacionService.asignar).toHaveBeenCalledTimes(2));
    expect(info).not.toHaveBeenCalled();
    info.mockRestore();
  });

  it("RN-40 sigue intacta: la carga no viaja en lo que se envía", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS_CON_CARGA);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    dialogo();

    await usuario.click(await screen.findByRole("button", { name: "Asignar a ESCALERAS KEVIN" }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith({
      fecha: FECHA,
      operativoIds: [1],
      conductorId: 10,
      vehiculoId: 100,
    });
  });
});


// ───────────── Pasos 1 y 2 según el prototipo (2026-11-25, PLAN-planificar-dia-pasos-1-2) ─────────────

describe("Paso 1 · avisos, distintivos y pie (2026-11-26)", () => {
  const conRequisitos = (extra: Partial<ResumenJornadaDaf> = {}) => {
    const base = resumen();
    return resumen({
      ...extra,
      preparacion: {
        ...base.preparacion,
        requisitos: [
          ...base.preparacion.requisitos,
          { clave: "TURNOS", estado: "OK", titulo: "Turnos del mes cargados", detalle: "3 de día · 1 de noche", accion: null },
          { clave: "CONDUCTORES", estado: "OK", titulo: "Datos de conductores completos", detalle: "", accion: null },
        ],
        ...extra.preparacion,
      },
    });
  };
  const montar = (datos: ResumenJornadaDaf) =>
    enRouter(
      <PasoPreparar fecha={FECHA} resumen={datos} onRecargar={vi.fn()} onContinuar={vi.fn()} onAviso={vi.fn()} />,
    );
  const celdas = (mes: string, dias: number, estado: string, desde = 1) =>
    Array.from({ length: dias }, (_, i) => ({
      fecha: `${mes}-${String(i + desde).padStart(2, "0")}`,
      estado,
      esAusencia: false,
    }));

  it("días seguidos sin libre: «no bloquea» en gris y «Corregir descansos» lleva a Turnos con el panel armado", async () => {
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue({
      personas: [
        { funcionarioId: 10, nombre: "ESCALERAS KEVIN", celdas: celdas("2026-11", 8, "DIA") },
        { funcionarioId: 11, nombre: "QUISHPE JORGE", celdas: [...celdas("2026-11", 5, "DIA"), ...celdas("2026-11", 1, "LIBRE", 6), ...celdas("2026-11", 5, "NOCHE", 7)] },
      ],
      maxDiasSinLibre: 6,
    } as unknown as Awaited<ReturnType<typeof TurnosConductoresService.obtenerMatriz>>);
    montar(conRequisitos());

    const racha = await waitFor(() => {
      const nodo = document.querySelector('[data-requisito="RACHA"]');
      expect(nodo).not.toBeNull();
      return nodo as HTMLElement;
    });
    expect(TurnosConductoresService.obtenerMatriz).toHaveBeenCalledWith("2026-10");
    expect(racha).toHaveTextContent("1 conductor supera 6 días seguidos sin libre");
    expect(racha).toHaveTextContent("ESCALERAS KEVIN");
    expect(racha).not.toHaveTextContent("QUISHPE");
    expect(within(racha).getByText("no bloquea")).toHaveAttribute("data-distintivo", "neutro");
    expect(within(racha).getByRole("link", { name: "Corregir descansos" })).toHaveAttribute(
      "href",
      `/home/administracion/turnos-conductores?fecha=${FECHA}&corregir=descansos`,
    );
  });

  it("un tramo de días seguidos que terminó antes de la jornada no se avisa (D5)", async () => {
    // 8 días del 1 al 8 de octubre y libre después: la jornada es el 9.
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue({
      dias: Array.from({ length: 31 }, (_, i) => `2026-10-${String(i + 1).padStart(2, "0")}`),
      personas: [
        { funcionarioId: 10, nombre: "ESCALERAS KEVIN", celdas: [...celdas("2026-10", 8, "DIA"), ...celdas("2026-10", 23, "LIBRE", 9)] },
      ],
      maxDiasSinLibre: 6,
    } as unknown as Awaited<ReturnType<typeof TurnosConductoresService.obtenerMatriz>>);
    montar(conRequisitos());

    await waitFor(() => expect(TurnosConductoresService.obtenerMatriz).toHaveBeenCalled());
    await act(async () => {});
    expect(document.querySelector('[data-requisito="RACHA"]')).toBeNull();
  });

  it("el cuadro en preparación no bloquea: «Pendiente de aprobación de Dirección» y su ayuda", () => {
    const base = resumen();
    montar({
      ...base,
      preparacion: {
        ...base.preparacion,
        requisitos: base.preparacion.requisitos.map((r) =>
          r.clave === "CUADRO"
            ? { ...r, titulo: "Cuadro del día en preparación", accion: { tipo: "VER_MATRIZ" as const } }
            : r,
        ),
      },
    });

    const cuadro = document.querySelector('[data-requisito="CUADRO"]') as HTMLElement;
    expect(within(cuadro).getByText("Pendiente de aprobación de Dirección")).toHaveAttribute("data-distintivo", "neutro");
    expect(within(cuadro).getByText("Puede planificar ahora; las hojas de ruta se emiten cuando la Dirección apruebe.")).toBeInTheDocument();
    expect(screen.queryByText("Pendiente de aprobación por la Dirección")).not.toBeInTheDocument();
  });

  it("listo: «✓ Listo para asignar · quedan N avisos que no bloquean»", () => {
    const base = conRequisitos();
    montar({
      ...base,
      preparacion: { ...base.preparacion, licencias: { sinFecha: [{ id: 10, nombre: "ESCALERAS KEVIN" }], vencidas: [] } },
    });

    expect(document.querySelector("[data-pie-paso]")).toHaveTextContent("✓ Listo para asignar · quedan 1 aviso que no bloquea");
    expect(screen.getByRole("button", { name: "Continuar a asignar →" })).not.toHaveAttribute("aria-disabled", "true");
  });
});

/*
  «VEHÍCULOS DE HOY» POR CONDUCTOR (2026-12-03, plan `PLAN-vehiculos-hoy-rotacion.md`). Kevin (día)
  tiene la PMA7056; Jose (día) la PMA7058, que está en taller hasta la jornada (periodo de Flota);
  Luis está libre y no se ofrece. La PMA3375 no se usó en la semana y la PMA9212 una vez.
*/
describe("Paso 1 · «Vehículos de hoy» por conductor, con rotación y taller único (2026-12-03)", () => {
  type Vehiculo = ResumenJornadaDaf["vehiculos"]["lista"][number];
  const TALLER = { id: 73, desde: FECHA, hasta: FECHA, motivo: "Cambio de frenos" };
  const flota = (cambios: (v: Vehiculo) => Partial<Vehiculo> = () => ({})): Vehiculo[] =>
    [
      { id: 100, placa: "PMA7056", tipo: "Camioneta", enTaller: false, sale: null, usoSemana: 3, garaje: "Matriz" },
      { id: 101, placa: "PMA3375", tipo: "Camioneta", enTaller: false, sale: null, usoSemana: 0, garaje: "Quitumbe" },
      { id: 102, placa: "PMA7058", tipo: "Camioneta", enTaller: true, sale: null, usoSemana: 0, parada: TALLER },
      { id: 103, placa: "PMA9212", tipo: "Camioneta", enTaller: false, sale: null, usoSemana: 1, garaje: "Calderón" },
    ].map((v) => ({ ...v, ...cambios(v) }));
  const CONDUCTORES = [
    conductor({ vehiculoHabitualId: 100, sector: "NORTE", tramoIds: [], vehiculoIds: [], hojaRuta: null }),
    conductor({ id: 13, nombre: "SOSA JOSE", vehiculoHabitualId: 102, sector: "SUR", vehiculoId: null, placa: null, vehiculoIds: [], tramoIds: [], hojaRuta: null }),
    conductor({ id: 12, nombre: "PEREZ LUIS", turno: "LIBRE", vehiculoId: null, placa: null, vehiculoIds: [], tramoIds: [], hojaRuta: null }),
  ];
  const rotacion = (lista: Vehiculo[] = flota()): ResumenJornadaDaf => {
    const base = resumen();
    return {
      ...base,
      conductores: CONDUCTORES,
      preparacion: {
        ...base.preparacion,
        requisitos: base.preparacion.requisitos.map((r) =>
          r.clave === "VEHICULOS" ? { ...r, estado: "PENDIENTE" as const } : r,
        ),
      },
      vehiculos: { ...base.vehiculos, confirmada: false, lista },
    };
  };
  const montar = (datos: ResumenJornadaDaf = rotacion()) => {
    const onRecargar = vi.fn().mockResolvedValue(undefined);
    enRouter(
      <PasoPreparar fecha={FECHA} resumen={datos} onRecargar={onRecargar} onContinuar={vi.fn()} onAviso={vi.fn()} />,
    );
    return { onRecargar };
  };
  const abrir = async (usuario: ReturnType<typeof userEvent.setup>) => {
    await usuario.click(screen.getByRole("button", { name: "Gestionar vehículos" }));
    return screen.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" });
  };
  const filaConductor = (modal: HTMLElement, id: number) =>
    modal.querySelector(`[data-conductor="${id}"]`) as HTMLElement;
  const filaVehiculo = (modal: HTMLElement, id: number) => modal.querySelector(`[data-vehiculo="${id}"]`) as HTMLElement;

  beforeEach(() => {
    permisos.concedidos = new Set(["flota:capacidad:declarar", "flota:mantenimiento"]);
    vi.mocked(TransporteService.impactoMantenimiento).mockResolvedValue([]);
    vi.mocked(TransporteService.registrarMantenimiento).mockResolvedValue({} as never);
    vi.mocked(TransporteService.listarMantenimientos).mockResolvedValue([]);
    vi.mocked(PlanificacionService.cambiarEstadoMantenimiento).mockResolvedValue();
    vi.mocked(JornadaDafService.confirmarVehiculos).mockResolvedValue({ fecha: FECHA, confirmada: true, vehiculos: [] });
  });

  it("el habitual viene por defecto; con el habitual en taller se propone otro por rotación", async () => {
    const usuario = userEvent.setup();
    montar();
    const modal = await abrir(usuario);

    expect(within(modal).getByRole("heading", { name: "Conductores con turno hoy (2)" })).toBeInTheDocument();
    expect(filaConductor(modal, 12)).toBeNull();
    const kevin = filaConductor(modal, 10);
    expect(within(kevin).getByRole("button", { name: "Vehículo de Escaleras Kevin: PMA7056" })).toBeInTheDocument();
    expect(kevin.querySelector("[data-nota-selector]")).toHaveTextContent("Su vehículo habitual");
    const jose = filaConductor(modal, 13);
    // La PMA3375 es la disponible menos usada de la semana.
    expect(within(jose).getByRole("button", { name: "Vehículo de Sosa Jose: PMA3375" })).toBeInTheDocument();
    expect(jose.querySelector("[data-nota-selector]")).toHaveTextContent("Rotación · su habitual PMA7058 está en taller");
    expect(within(jose).getByText("En taller")).toBeInTheDocument();
  });

  it("el taller de Flota llega En taller y bloqueado: no se puede elegir", async () => {
    const usuario = userEvent.setup();
    montar();
    const modal = await abrir(usuario);

    const taller = filaVehiculo(modal, 102);
    expect(taller).toHaveAttribute("data-estado-flota", "taller");
    expect(taller).toHaveTextContent("En taller hasta vie 09/10 · Cambio de frenos");
    expect(within(taller).getByText("Registrado en Flota")).toBeInTheDocument();

    await usuario.click(within(filaConductor(modal, 13)).getByRole("button", { name: /^Vehículo de Sosa Jose/ }));
    const opcion = screen.getByRole("option", { name: /PMA7058/ });
    expect(opcion).toHaveAttribute("aria-disabled", "true");
    expect(opcion).toHaveTextContent("En taller");
  });

  it("al día siguiente del taller, el vehículo está disponible y vuelve a su conductor", async () => {
    const usuario = userEvent.setup();
    montar(rotacion(flota((v) => (v.id === 102 ? { enTaller: false, parada: null } : {}))));
    const modal = await abrir(usuario);

    expect(filaVehiculo(modal, 102)).toHaveAttribute("data-estado-flota", "sale");
    expect(within(filaConductor(modal, 13)).getByRole("button", { name: "Vehículo de Sosa Jose: PMA7058" })).toBeInTheDocument();
    expect(filaConductor(modal, 13).querySelector("[data-nota-selector]")).toHaveTextContent("Su vehículo habitual");
  });

  it("un vehículo asignado no se puede elegir para otro conductor; el buscador filtra y Escape cierra solo el selector", async () => {
    const usuario = userEvent.setup();
    montar();
    const modal = await abrir(usuario);

    await usuario.click(within(filaConductor(modal, 13)).getByRole("button", { name: /^Vehículo de Sosa Jose/ }));
    const ocupada = screen.getByRole("option", { name: /PMA7056/ });
    expect(ocupada).toHaveAttribute("aria-disabled", "true");
    expect(ocupada).toHaveTextContent("Lo lleva Escaleras Kevin");
    await usuario.click(ocupada);
    expect(screen.getByRole("listbox", { name: "Vehículos para Sosa Jose" })).toBeInTheDocument();

    await usuario.type(screen.getByRole("searchbox", { name: "Buscar placa" }), "9212");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" })).toBeInTheDocument();

    await usuario.click(within(filaConductor(modal, 13)).getByRole("button", { name: /^Vehículo de Sosa Jose/ }));
    await usuario.click(screen.getByRole("option", { name: /PMA9212/ }));
    expect(within(filaConductor(modal, 13)).getByRole("button", { name: "Vehículo de Sosa Jose: PMA9212" })).toBeInTheDocument();
    expect(filaVehiculo(modal, 103)).toHaveTextContent("Sale · Sosa Jose");
    expect(filaVehiculo(modal, 101)).toHaveTextContent("No sale · queda en Quitumbe");
  });

  it("los vehículos sin conductor no bloquean «Confirmar»: salen solo los que tienen conductor", async () => {
    const usuario = userEvent.setup();
    montar();
    const modal = await abrir(usuario);

    expect(modal.querySelector('[data-contador="salen"]')).toHaveTextContent("Salen 2");
    expect(modal.querySelector('[data-contador="garaje"]')).toHaveTextContent("Quedan en garaje 1");
    expect(modal.querySelector('[data-contador="taller"]')).toHaveTextContent("En taller 1");
    expect(modal.querySelector('[data-contador="conductores"]')).toHaveTextContent("2 conductores con turno");

    await usuario.click(within(modal).getByRole("button", { name: "Confirmar · 2 salen" }));
    expect(JornadaDafService.confirmarVehiculos).toHaveBeenCalledWith(FECHA, [100, 101], [
      { vehiculoId: 100, conductorId: 10 },
      { vehiculoId: 101, conductorId: 13 },
    ]);
  });

  it("si un conductor queda sin vehículo, «Confirmar» se apaga con el motivo", async () => {
    const usuario = userEvent.setup();
    // Solo la PMA7056 está disponible: Jose queda sin vehículo.
    montar(rotacion(flota((v) => (v.id === 101 || v.id === 103 ? { enTaller: true, parada: { ...TALLER, id: v.id } } : {}))));
    const modal = await abrir(usuario);

    expect(filaConductor(modal, 13).querySelector("[data-nota-selector]")).toHaveTextContent(
      "Sin vehículo: elija uno disponible",
    );
    const confirmar = within(modal).getByRole("button", { name: "Confirmar · 1 sale" });
    expect(confirmar).toHaveAttribute("aria-disabled", "true");
    expect(confirmar).toHaveAttribute("title", expect.stringContaining("1 conductor queda sin vehículo"));
  });

  describe("«Taller» abre «Programar mantenimiento» de Flota encima del modal (2026-12-03, decisión A)", () => {
    const abrirTaller = async (usuario: ReturnType<typeof userEvent.setup>, modal: HTMLElement, id: number) => {
      await usuario.click(within(within(filaVehiculo(modal, id)).getByRole("group")).getByRole("button", { name: "Taller" }));
      return screen.findByRole("dialog", { name: "Programar mantenimiento" });
    };

    it("se abre sobre el modal, con el kicker de Planificar y la jornada en Desde y Hasta; «Taller» queda pendiente", async () => {
      const usuario = userEvent.setup();
      montar();
      const modal = await abrir(usuario);
      const cajon = await abrirTaller(usuario, modal, 100);

      expect(cajon.closest(".ds-capa-raiz-cajon")).toHaveAttribute("data-sobre-modal", "true");
      expect(modal.contains(cajon)).toBe(false);
      expect(screen.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" })).toBeInTheDocument();
      expect(within(cajon).getByText("Planificar el día · Vehículos de hoy")).toBeInTheDocument();
      expect(within(cajon).getByLabelText(/^Desde/)).toHaveValue(FECHA);
      expect(within(cajon).getByLabelText(/^Hasta/)).toHaveValue(FECHA);
      const grupo = within(filaVehiculo(modal, 100)).getByRole("group");
      expect(grupo).toHaveAttribute("data-pendiente", "true");
      expect(within(grupo).getByRole("button", { name: "Taller" })).toHaveAttribute("aria-pressed", "true");
    });

    it("«Programar» guarda la parada en Flota, cierra el cajón y reasigna al conductor el siguiente menos usado", async () => {
      const usuario = userEvent.setup();
      const exito = vi.spyOn(toast, "exito");
      const { onRecargar } = montar();
      const modal = await abrir(usuario);
      const cajon = await abrirTaller(usuario, modal, 100);

      await usuario.selectOptions(within(cajon).getByLabelText("Motivo"), "Cambio de frenos");
      await usuario.click(within(cajon).getByRole("button", { name: "Programar" }));

      await waitFor(() =>
        expect(TransporteService.registrarMantenimiento).toHaveBeenCalledWith(
          100,
          expect.objectContaining({ desde: FECHA, hasta: FECHA, motivo: "Cambio de frenos" }),
        ),
      );
      expect(exito).toHaveBeenCalledWith("PMA7056 a taller: Escaleras Kevin pasa a PMA9212");
      expect(exito).not.toHaveBeenCalledWith("Mantenimiento de PMA7056 programado");
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Programar mantenimiento" })).not.toBeInTheDocument());
      expect(within(filaConductor(modal, 10)).getByRole("button", { name: "Vehículo de Escaleras Kevin: PMA9212" })).toBeInTheDocument();
      expect(onRecargar).toHaveBeenCalledTimes(1);
    });

    it("«Cancelar» y Escape cierran solo el cajón: nada cambia y el vehículo sigue disponible", async () => {
      const usuario = userEvent.setup();
      montar();
      const modal = await abrir(usuario);
      const grupo = () => within(filaVehiculo(modal, 103)).getByRole("group");

      await usuario.click(within(await abrirTaller(usuario, modal, 103)).getByRole("button", { name: "Cancelar" }));
      expect(screen.queryByRole("dialog", { name: "Programar mantenimiento" })).not.toBeInTheDocument();
      expect(within(grupo()).getByRole("button", { name: "Disponible" })).toHaveAttribute("aria-pressed", "true");
      expect(grupo()).not.toHaveAttribute("data-pendiente");

      await abrirTaller(usuario, modal, 103);
      await usuario.keyboard("{Escape}");
      expect(screen.queryByRole("dialog", { name: "Programar mantenimiento" })).not.toBeInTheDocument();
      expect(screen.getByRole("dialog", { name: "¿Qué vehículo lleva cada conductor?" })).toBeInTheDocument();
      expect(TransporteService.registrarMantenimiento).not.toHaveBeenCalled();
    });

    it("sobre una placa en taller, el cajón muestra resaltada la parada que cubre la jornada", async () => {
      const usuario = userEvent.setup();
      vi.mocked(TransporteService.listarMantenimientos).mockResolvedValue([
        { id: 73, vehiculoId: 102, desde: FECHA, hasta: FECHA, motivo: "Cambio de frenos", taller: null, hora: null, estado: "PROGRAMADO" },
      ]);
      montar();
      const modal = await abrir(usuario);
      const cajon = await abrirTaller(usuario, modal, 102);

      const parada = await within(cajon).findByText("Cubre la jornada");
      const fila = parada.closest("li") as HTMLElement;
      expect(fila).toHaveAttribute("data-parada", "73");
      expect(within(fila).getByRole("button", { name: "Marcar listo" })).toBeInTheDocument();
    });
  });

  it("«Disponible» sobre una placa en taller confirma y pasa su parada a LISTO, como «Marcar listo»", async () => {
    const usuario = userEvent.setup();
    const confirmar = vi.spyOn(mensaje, "confirmar").mockResolvedValue(true);
    montar();
    const modal = await abrir(usuario);

    await usuario.click(within(within(filaVehiculo(modal, 102)).getByRole("group")).getByRole("button", { name: "Disponible" }));
    expect(confirmar).toHaveBeenCalledWith(expect.objectContaining({ titulo: "¿Marcar PMA7058 disponible?" }));
    await waitFor(() => expect(PlanificacionService.cambiarEstadoMantenimiento).toHaveBeenCalledWith(102, 73, "LISTO"));
  });

  it("sin el permiso de mantenimiento, Disponible / Taller van apagados con el motivo", async () => {
    const usuario = userEvent.setup();
    permisos.concedidos = new Set(["flota:capacidad:declarar"]);
    montar();
    const modal = await abrir(usuario);

    const taller = within(within(filaVehiculo(modal, 100)).getByRole("group")).getByRole("button", { name: "Taller" });
    expect(taller).toHaveAttribute("aria-disabled", "true");
    expect(taller).toHaveAttribute("title", "Requiere el permiso de mantenimiento de Flota.");
  });

  it("«Proponer rotación» rehace las asignaciones sin repetir vehículos", async () => {
    const usuario = userEvent.setup();
    montar();
    const modal = await abrir(usuario);

    await usuario.click(within(filaConductor(modal, 10)).getByRole("button", { name: /^Vehículo de Escaleras Kevin/ }));
    await usuario.click(screen.getByRole("option", { name: /PMA9212/ }));
    await usuario.click(within(modal).getByRole("button", { name: "Proponer rotación" }));
    expect(within(filaConductor(modal, 10)).getByRole("button", { name: "Vehículo de Escaleras Kevin: PMA7056" })).toBeInTheDocument();
    expect(within(filaConductor(modal, 13)).getByRole("button", { name: "Vehículo de Sosa Jose: PMA3375" })).toBeInTheDocument();
  });

  it("reglas puras: rotación sin repetir, reasignación por taller y envío", () => {
    const lista = flota();
    const conTurno = CONDUCTORES.slice(0, 2);
    const asignacion = proponerRotacion(conTurno, lista);
    expect([...asignacion]).toEqual([
      [10, 100],
      [13, 101],
    ]);
    // Dos conductores sin habitual se reparten las menos usadas, sin repetir.
    const sinHabitual = conTurno.map((c) => ({ ...c, vehiculoHabitualId: null }));
    expect(new Set(proponerRotacion(sinHabitual, lista).values()).size).toBe(2);

    const { asignacion: tras, conductorId, nuevo } = reasignarPorTaller(asignacion, 101, lista);
    expect(conductorId).toBe(13);
    expect(nuevo?.placa).toBe("PMA9212");
    expect(tras.get(13)).toBe(103);
    expect(envioDeAsignacion(lista, tras).saleIds).toEqual([100, 103]);
  });

  it("sin cuadro abierto para la jornada, «Confirmar» va apagado con la frase y no llama al servidor", async () => {
    const usuario = userEvent.setup();
    const base = rotacion();
    montar({
      ...base,
      preparacion: {
        ...base.preparacion,
        requisitos: base.preparacion.requisitos.map((r) =>
          r.clave === "CUADRO"
            ? { ...r, estado: "PENDIENTE" as const, titulo: TITULO_SIN_CUADRO, accion: { tipo: "VER_MATRIZ" as const } }
            : r,
        ),
      },
    });
    const frase = "Aún no hay cuadro abierto para el 09/10: lo abre el primer registro de un departamento.";

    const fila = screen.getByRole("button", { name: "Confirmar · 2 salen" });
    expect(fila).toHaveAttribute("aria-disabled", "true");
    expect(fila).toHaveAttribute("title", expect.stringContaining(frase));

    const modal = await abrir(usuario);
    expect(modal.querySelector("[data-aviso-sin-cuadro]")).toHaveTextContent(frase);
    const enModal = within(modal).getByRole("button", { name: "Confirmar · 2 salen" });
    expect(enModal).toHaveAttribute("aria-disabled", "true");
    await usuario.click(enModal);
    expect(JornadaDafService.confirmarVehiculos).not.toHaveBeenCalled();
    expect(motivoSinCuadro(resumen().preparacion.requisitos, FECHA)).toBeNull();
  });
});

describe("Paso 2 · vista dividida: sugerencias, conductores, línea y tabla (2026-11-27)", () => {
  const PROPUESTA = {
    estrategia: "DIFICULTAD",
    cubiertos: 1,
    total: 2,
    avisos: 0,
    asignaciones: [
      {
        tramoIds: [1],
        operativoIds: [1],
        identificadores: ["OCDMIT-001"],
        conductorId: 10,
        conductor: "ESCALERAS KEVIN",
        vehiculoId: 100,
        placa: "PMA7056",
        avisos: [],
        llegada: { desde: "Garaje Centro", minutos: 25, estimadoDmq: true, motivo: "HABITUAL" as const },
      },
      {
        tramoIds: [9],
        operativoIds: [9],
        identificadores: ["OCPMO-009"],
        conductorId: 11,
        conductor: "QUISHPE JORGE",
        vehiculoId: 101,
        placa: "PMA3375",
        avisos: [],
      },
    ],
    activaciones: [{ conductorId: 11, motivo: "Faltan conductores", conductor: "QUISHPE JORGE" }],
    compartidos: [],
    sinRecurso: [],
  };
  const dosPendientes = () =>
    resumen({ operativos: [operativo({ id: 1 }), operativo({ id: 2, identificador: "OCDMIT-002" })] });

  it("la barra «Asignando» dice la sugerencia, desde dónde llega, si es estimado (DMQ) y por qué", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue(PROPUESTA);
    pasoAsignar(dosPendientes());

    const barra = document.querySelector("[data-barra-asignando]") as HTMLElement;
    expect(barra).toHaveTextContent("Asignando: OCDMIT-001");
    // Horario y personas como chips (2026-11-30, Prototipo_Planificar_Ajustes).
    const chips = barra.querySelector("[data-chips-asignando]") as HTMLElement;
    expect(chips).toHaveTextContent("14H00 a 18H002 pers.Quitumbe");
    const sugerencia = await within(barra).findByText(/Sugerido:/);
    expect(sugerencia).toHaveTextContent("Sugerido: ESCALERAS KEVIN · PMA7056");
    expect(barra).toHaveTextContent("Desde Garaje Centro llega en 25 min");
    expect(within(barra).getByText("estimado (DMQ)")).toBeInTheDocument();
    expect(barra).toHaveTextContent("conductor habitual del vehículo");
    // La fila del conductor sugerido lo dice.
    expect(within(await screen.findByTestId("fila-conductor-10")).getByText("Sugerido")).toBeInTheDocument();
    // La N del botón: los pendientes con sugerencia.
    expect(screen.getByRole("button", { name: "✨ Asignar sugeridos (1)" })).toBeInTheDocument();
    expect(screen.getByText("⚙ Reglas de asignación")).toHaveAttribute(
      "title",
      expect.stringContaining("priorizar conductor habitual · respetar traslados"),
    );

    // El otro no tiene sugerencia: la barra no repite «Sin sugerencia».
    await usuario.click(screen.getByTestId("por-asignar-2"));
    expect(barra).toHaveTextContent("Asignando: OCDMIT-002");
    expect(within(barra).queryByText(/Sugerido:/)).toBeNull();
    expect(screen.queryByText(/Sin sugerencia/)).toBeNull();
  });

  it("«Asignar sugerido» confirma solo esa asignación y deja elegido el siguiente pendiente", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue(PROPUESTA);
    vi.mocked(PlanificacionService.confirmar).mockResolvedValue({
      aplicadas: 1,
      omitidas: [],
      activados: [],
      compartidos: 0,
      compartidosOmitidos: [],
      correlacionId: "c0ffee00-0000-4000-8000-000000000002",
    });
    const onAviso = vi.fn();
    pasoAsignar(dosPendientes(), { onAviso });

    const barra = document.querySelector("[data-barra-asignando]") as HTMLElement;
    await within(barra).findByText(/Sugerido:/);
    await usuario.click(within(barra).getByRole("button", { name: /Asignar la sugerencia a OCDMIT-001/ }));

    await waitFor(() => expect(PlanificacionService.confirmar).toHaveBeenCalledTimes(1));
    const enviada = vi.mocked(PlanificacionService.confirmar).mock.calls[0][1];
    expect(enviada.asignaciones).toHaveLength(1);
    expect(enviada.asignaciones[0].conductorId).toBe(10);
    // La activación del libre de OTRA asignación no viaja.
    expect(enviada.activaciones).toEqual([]);
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("OCDMIT-001 asignado a ESCALERAS KEVIN."));
    expect(screen.getByTestId("por-asignar-2")).toHaveAttribute("aria-pressed", "true");
  });

  // Dos conductores de día: KEVIN libre y PEDRO ocupado de 1:00 PM a 5:00 PM.
  const PLAN_DOS: Planificacion = {
    ...PLAN,
    conductores: [
      ...PLAN.conductores,
      { ...PLAN.conductores[0], id: 12, nombre: "OCUPADO PEDRO", vehiculoHabitualId: 102 },
    ],
    tramos: [
      {
        id: 700,
        operativoId: 40,
        identificador: "OCF-004",
        tipo: "COMPLETO",
        horaInicio: "13:00",
        horaFin: "17:00",
        cruzaMedianoche: false,
        conductorId: 12,
        conductor: "OCUPADO PEDRO",
        vehiculoId: 102,
        placa: "PMA7058",
        zonalOrigen: null,
        zonalDestino: null,
        compartidoConTramoId: null,
        descripcion: null,
      },
    ],
  };
  const CANDIDATOS_DOS = {
    operativo: { id: 1, identificador: "OCDMIT-001", formulario: "7", horaInicio: "14:00", horaFin: "18:00", zonal: "Quitumbe", tipoTransporte: "COMPLETO", esMacrooperativo: false },
    actual: null,
    candidatos: [
      { conductorId: 12, nombre: "OCUPADO PEDRO", turno: "DIA", vehiculoId: 102, placa: "PMA7058", categoria: "OCUPADO", motivo: "Ocupado 13H00–17H00 en OCF-004", avisos: [], actual: false, asignable: false },
      { conductorId: 10, nombre: "ESCALERAS KEVIN", turno: "DIA", vehiculoId: 100, placa: "PMA7056", categoria: "DISPONIBLE", motivo: "Libre en ese horario", avisos: [], actual: false, asignable: true },
    ],
  } as unknown as Awaited<ReturnType<typeof JornadaDafService.candidatos>>;

  it("«Asignar» en la fila del conductor libre asigna con su vehículo; el ocupado lo tiene apagado y dice el motivo", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN_DOS);
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS_DOS);
    vi.mocked(PlanificacionService.asignar).mockResolvedValue(undefined);
    const onAviso = vi.fn();
    pasoAsignar(dosPendientes(), { onAviso });

    const ocupado = await screen.findByTestId("fila-conductor-12");
    expect(within(ocupado).getByText("Ocupado")).toBeInTheDocument();
    expect(within(ocupado).getByTestId("motivo-conductor-12")).toHaveTextContent(
      "Ocupado con OCF-004 (13H00 a 17H00)",
    );
    expect(within(ocupado).getByRole("button", { name: "Asignar OCDMIT-001 a OCUPADO PEDRO" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    const libre = screen.getByTestId("fila-conductor-10");
    expect(within(libre).getByText("Libre")).toBeInTheDocument();
    const asignar = within(libre).getByRole("button", { name: "Asignar OCDMIT-001 a ESCALERAS KEVIN" });
    await waitFor(() => expect(asignar).not.toHaveAttribute("aria-disabled"));
    await usuario.click(asignar);

    await waitFor(() =>
      expect(PlanificacionService.asignar).toHaveBeenCalledWith({
        fecha: FECHA,
        operativoIds: [1],
        conductorId: 10,
        vehiculoId: 100,
      }),
    );
    await waitFor(() => expect(onAviso).toHaveBeenCalledWith("OCDMIT-001 asignado a ESCALERAS KEVIN."));
    expect(JornadaDafService.candidatos).toHaveBeenCalledWith(FECHA, 1);
  });

  it("si el servidor no lo da por disponible, la fila no ofrece «Asignar» y dice el motivo del servidor", async () => {
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({
      ...CANDIDATOS_DOS,
      candidatos: [
        { conductorId: 10, nombre: "ESCALERAS KEVIN", turno: "DIA", vehiculoId: 100, placa: "PMA7056", categoria: "FUERA_TURNO", motivo: "Fuera de su jornada laboral", avisos: [], actual: false, asignable: true },
      ],
    } as unknown as Awaited<ReturnType<typeof JornadaDafService.candidatos>>);
    pasoAsignar(dosPendientes());

    const fila = await screen.findByTestId("fila-conductor-10");
    expect(await within(fila).findByTestId("motivo-conductor-10")).toHaveTextContent("Fuera de su jornada laboral");
    expect(within(fila).getByRole("button", { name: "Asignar OCDMIT-001 a ESCALERAS KEVIN" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("seleccionar un operativo marca su horario en cada carril; por horario, el grupo dice los libres", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN_DOS);
    pasoAsignar(
      resumen({
        operativos: [
          operativo({ id: 1 }),
          operativo({ id: 2, identificador: "OCDMIT-002", horaInicio: "06:00", horaFin: "08:00" }),
        ],
      }),
    );

    const marcas = await screen.findAllByTestId("marca-seleccion");
    expect(marcas).toHaveLength(2);
    // El primero por horario es el de las 6:00 AM: queda seleccionado.
    expect(screen.getByTestId("por-asignar-2")).toHaveAttribute("aria-pressed", "true");
    const grupos = document.querySelectorAll("[data-grupo]");
    expect(grupos[0]).toHaveTextContent("06H00 a 08H00");
    expect(grupos[0].querySelector("[data-libres]")).toHaveTextContent("2 libres");
    expect(grupos[1].querySelector("[data-libres]")).toHaveTextContent("1 libre");
    const antes = marcas[0].getAttribute("style");

    await usuario.click(screen.getByTestId("por-asignar-1"));
    expect(screen.getByTestId("por-asignar-1")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByTestId("marca-seleccion")[0].getAttribute("style")).not.toBe(antes);
  });

  it("«Dejar sin conductor» pide el motivo, lo guarda en el servidor y relee (2026-12-11)", async () => {
    const usuario = userEvent.setup();
    const onRecargar = vi.fn().mockResolvedValue(dosPendientes());
    pasoAsignar(dosPendientes(), { onRecargar });

    await esperarLibres();
    await usuario.click(screen.getByRole("button", { name: "Dejar sin conductor" }));

    const modal = screen.getByRole("dialog", { name: "Dejar OCDMIT-001 sin conductor" });
    const guardar = within(modal).getByRole("button", { name: "Dejar sin conductor" });
    // Sin motivo no se guarda.
    expect(guardar).toHaveAttribute("aria-disabled", "true");
    await usuario.type(within(modal).getByRole("textbox", { name: /Motivo/ }), "  Sin conductores libres  ");
    await usuario.click(guardar);

    expect(TransporteService.marcarSinCubrir).toHaveBeenCalledWith(1, "Sin conductores libres");
    expect(onRecargar).toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: /sin conductor/ })).toBeNull();
    expect(PlanificacionService.asignar).not.toHaveBeenCalled();
  });

  it("lo marcado «Sin cubrir» sale de la lista con su motivo y «Quitar la marca» lo devuelve (2026-12-11)", async () => {
    const usuario = userEvent.setup();
    const onRecargar = vi.fn().mockResolvedValue(dosPendientes());
    pasoAsignar(
      resumen({
        operativos: [
          operativo({ id: 1, sinCubrir: "Sin conductores libres" }),
          operativo({ id: 2, identificador: "OCDMIT-002" }),
        ],
      }),
      { onRecargar },
    );

    expect(screen.queryByTestId("por-asignar-1")).toBeNull();
    const dejados = document.querySelector("[data-dejados]") as HTMLElement;
    expect(dejados).toHaveTextContent("Sin cubrir (1)");
    expect(within(dejados).getByText("Sin conductores libres")).toBeInTheDocument();

    await usuario.click(within(dejados).getByRole("button", { name: "Quitar la marca" }));
    expect(TransporteService.quitarSinCubrir).toHaveBeenCalledWith(1);
    expect(onRecargar).toHaveBeenCalled();
  });

  it("«Elegir otro conductor» abre el cajón de candidatos de siempre", async () => {
    const usuario = userEvent.setup();
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS);
    pasoAsignar(dosPendientes());

    const barra = document.querySelector("[data-barra-asignando]") as HTMLElement;
    expect(within(barra).queryByRole("button", { name: "Más opciones…" })).toBeNull();
    await usuario.click(within(barra).getByRole("button", { name: "Elegir otro conductor" }));
    expect(await screen.findByRole("dialog", { name: "Asignar conductor · OCDMIT-001" })).toBeInTheDocument();
  });

  it("«Asignar sugeridos (0)» va apagado en outline (no primario) con su tooltip", async () => {
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue({ ...PROPUESTA, asignaciones: [], activaciones: [] });
    pasoAsignar(dosPendientes());

    const boton = await screen.findByRole("button", { name: "✨ Asignar sugeridos (0)" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).not.toHaveClass("btn-primary");
    expect(boton).toHaveAccessibleDescription(
      "No hay sugerencias: ningún conductor libre en esos horarios",
    );
  });

  it("bajo «Asignando» dice cuántos conductores están libres en ese horario (2026-11-30)", async () => {
    vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN_DOS);
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue(CANDIDATOS_DOS);
    pasoAsignar(dosPendientes());

    // El 10 está libre y el 12 ocupado: lo mismo que dicen las filas.
    expect(await screen.findByText("✓ 1 conductor libre en ese horario")).toHaveAttribute(
      "data-libres-elegido",
    );
    expect(document.querySelector("[data-sin-libres]")).toBeNull();
    // Con libres, «Dejar sin conductor» una sola vez, en la barra (2026-11-30).
    const dejar = screen.getAllByRole("button", { name: "Dejar sin conductor" });
    expect(dejar).toHaveLength(1);
    expect(document.querySelector("[data-barra-asignando]")).toContainElement(dejar[0]);
  });

  it("sin ningún conductor libre, el aviso con «Ver turnos del mes» y «Dejar sin conductor» (2026-11-30)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN_DOS);
    vi.mocked(JornadaDafService.candidatos).mockResolvedValue({ ...CANDIDATOS_DOS, candidatos: [] });
    pasoAsignar(dosPendientes());

    const aviso = (await screen.findByText(/Ningún conductor libre de/)).closest("[role='status']") as HTMLElement;
    expect(aviso).toHaveTextContent("Ningún conductor libre de 14H00 a 18H00.");
    expect(aviso).toHaveTextContent(/Los \d+ conductores del día no están disponibles a esa hora\./);
    expect(within(aviso).getByRole("link", { name: "Ver turnos del mes" })).toHaveAttribute(
      "href",
      `/home/administracion/turnos-conductores?fecha=${FECHA}`,
    );
    // Sin libres, «Dejar sin conductor» una sola vez, dentro del aviso (2026-11-30).
    expect(screen.getAllByRole("button", { name: "Dejar sin conductor" })).toHaveLength(1);
    await usuario.click(within(aviso).getByRole("button", { name: "Dejar sin conductor" }));
    expect(screen.getByRole("dialog", { name: "Dejar OCDMIT-001 sin conductor" })).toBeInTheDocument();
  });

  it("la vista «Tabla» oculta «Por asignar» y ocupa todo el ancho (2026-11-30)", () => {
    pasoAsignar(dosPendientes(), { vista: "tabla" });

    expect(screen.queryByRole("heading", { name: /Por asignar/ })).toBeNull();
    expect(screen.queryByTestId("por-asignar-1")).toBeNull();
    expect(document.querySelector("[data-vista-dividida]")).toHaveClass("ds-vista-completa");
    expect(screen.getByRole("table", { name: "Operativos del día" })).toBeInTheDocument();
  });

  it("en la tabla, lo marcado se lee «Sin cubrir» con su motivo y lo pendiente «Sin conductor» (2026-12-11)", async () => {
    const usuario = userEvent.setup();
    const datos = resumen({
      operativos: [
        operativo({ id: 1, sinCubrir: "Sin conductores libres" }),
        operativo({ id: 2, identificador: "OCDMIT-002" }),
      ],
    });
    const ConVista: FC = () => {
      const [vista, setVista] = useState<VistaConductores>("linea");
      return (
        <PasoAsignar
          fecha={FECHA}
          resumen={datos}
          soloLectura={false}
          motivoBloqueo={null}
          vista={vista}
          onVista={setVista}
          onRecargar={vi.fn().mockResolvedValue(datos)}
          onVolver={vi.fn()}
          onContinuar={vi.fn()}
          onAviso={vi.fn()}
        />
      );
    };
    enRouter(<ConVista />);

    const barra = document.querySelector("[data-barra-asignando]") as HTMLElement;
    // Horario y personas van como chips en la barra.
    expect(within(barra).getByText("14H00 a 18H00")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Tabla" }));

    const tabla = screen.getByRole("table", { name: "Operativos del día" });
    expect(within(tabla).getByText("Sin cubrir")).toHaveAttribute("title", "Sin cubrir: Sin conductores libres");
    // En el cuerpo (la opción «Sin conductor» del filtro no cuenta).
    expect(within(tabla.querySelector("tbody") as HTMLElement).getAllByText("Sin conductor")).toHaveLength(1);
  });

  it("la tabla tiene sus títulos y, debajo, un filtro por columna (2026-11-30)", () => {
    pasoAsignar(dosPendientes(), { vista: "tabla" });

    const tabla = screen.getByRole("table", { name: "Operativos del día" });
    const titulos = tabla.querySelector("thead tr") as HTMLElement;
    expect(within(titulos).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([
      "Operativo",
      "Horario",
      "Punto · zona",
      "Transporte",
      "Conductor",
      "Vehículo",
      "Acción",
    ]);
    const filtros = tabla.querySelector("tr.ds-tabla-filtros") as HTMLElement;
    const celdas = Array.from(filtros.children);
    expect(celdas).toHaveLength(7);
    expect(within(celdas[0] as HTMLElement).getByRole("searchbox", { name: "Filtrar Operativo" })).toBeInTheDocument();
    expect(celdas[1]).toHaveTextContent("Sin filtro");
    expect(within(celdas[2] as HTMLElement).getByRole("searchbox", { name: "Filtrar Punto · zona" })).toBeInTheDocument();
    expect(within(celdas[3] as HTMLElement).getByRole("combobox", { name: "Filtrar Transporte" })).toHaveDisplayValue("Todos");
    const conductor = within(celdas[4] as HTMLElement).getByRole("combobox", { name: "Filtrar Conductor" });
    expect(within(conductor).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Todos",
      "Sin conductor",
      "Con conductor",
    ]);
    expect(celdas[5]).toHaveTextContent("Sin filtro");
    expect(celdas[6]).toHaveTextContent("Sin filtro");
  });

  it("el filtro de Conductor separa los pendientes de los cubiertos (2026-11-30)", async () => {
    const usuario = userEvent.setup();
    pasoAsignar(
      resumen({
        operativos: [
          operativo({ id: 1 }),
          operativo({ id: 3, identificador: "OCDMIT-003", cubierto: true, conductores: [{ id: 10, nombre: "ESCALERAS KEVIN" }], placas: ["PMA7056"] }),
        ],
      }),
      { vista: "tabla" },
    );

    const tabla = screen.getByRole("table", { name: "Operativos del día" });
    const filtro = within(tabla).getByRole("combobox", { name: "Filtrar Conductor" });
    await usuario.selectOptions(filtro, "Sin conductor");
    expect(within(tabla).getByText("OCDMIT-001")).toBeInTheDocument();
    expect(within(tabla).queryByText("OCDMIT-003")).toBeNull();
    await usuario.selectOptions(filtro, "Con conductor");
    expect(within(tabla).queryByText("OCDMIT-001")).toBeNull();
    expect(within(tabla).getByText("OCDMIT-003")).toBeInTheDocument();
  });

  it("la tabla se pagina de 25 en 25 y la paginación se ve siempre (2026-11-30, DS v3)", async () => {
    const usuario = userEvent.setup();
    const muchos = Array.from({ length: 27 }, (_, i) =>
      operativo({ id: i + 1, identificador: `OCDMIT-${String(i + 1).padStart(3, "0")}` }),
    );
    pasoAsignar(resumen({ operativos: muchos }), { vista: "tabla" });

    const tabla = screen.getByRole("table", { name: "Operativos del día" });
    expect(within(tabla).getAllByRole("row")).toHaveLength(2 + 25);
    expect(document.querySelector(".ds-paginacion")).toHaveTextContent("Mostrando 1–25 de 27 operativos");
    await usuario.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(within(tabla).getByText("OCDMIT-027")).toBeInTheDocument();
    expect(within(tabla).getAllByRole("row")).toHaveLength(2 + 2);
  });

  it("con una sola página la paginación sigue visible (DS v3)", () => {
    pasoAsignar(dosPendientes(), { vista: "tabla" });
    const paginacion = document.querySelector(".ds-paginacion") as HTMLElement;
    expect(paginacion).toHaveTextContent("Mostrando 1–2 de 2 operativos");
    expect(within(paginacion).getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
  });

  it("con «Línea de tiempo» vuelve la vista dividida con «Por asignar»", () => {
    pasoAsignar(dosPendientes());

    expect(screen.getByTestId("por-asignar-1")).toBeInTheDocument();
    expect(document.querySelector("[data-vista-dividida]")).not.toHaveClass("ds-vista-completa");
  });

  it("el orden «Más personas primero» pone arriba al de más personas, sin encabezados", async () => {
    const usuario = userEvent.setup();
    pasoAsignar(
      resumen({
        operativos: [operativo({ id: 1, personas: 1 }), operativo({ id: 2, identificador: "OCDMIT-002", personas: 4 })],
      }),
    );

    await usuario.selectOptions(screen.getByRole("combobox", { name: "Ordenar los operativos por asignar" }), "personas");
    const tarjetas = screen.getAllByTestId(/^por-asignar-/);
    expect(tarjetas.map((t) => t.getAttribute("data-testid"))).toEqual(["por-asignar-2", "por-asignar-1"]);
    expect(document.querySelector("[data-libres]")).toBeNull();
  });

  it("la tabla: «Punto · zona» y la acción según el estado («Quitar» / «Asignar sugerido»)", async () => {
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue(PROPUESTA);
    pasoAsignar(
      resumen({
        operativos: [
          operativo({ id: 1, punto: "AZ Quitumbe" }),
          operativo({ id: 3, identificador: "OCDMIT-003", cubierto: true, conductores: [{ id: 10, nombre: "ESCALERAS KEVIN" }], placas: ["PMA7056"] }),
        ],
      }),
      { vista: "tabla" },
    );

    expect(screen.getByRole("columnheader", { name: "Punto · zona" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Quitumbe · AZ Quitumbe" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Asignar sugerido" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar" })).toBeInTheDocument();
  });
});
