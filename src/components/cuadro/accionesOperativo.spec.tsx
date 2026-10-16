/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Mis operativos · columna Acciones
 * Archivo: accionesOperativo.spec.tsx
 * Responsabilidad: Fijar el grupo de acciones único de P-02: mismo ancho en todas las filas,
 *                  «+ Adicional» apagado con su motivo, «Eliminar» solo desde «⋮» y con
 *                  confirmación, filas de consulta con «Ver», y el menú con teclado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MisOperativosPage from "../../pages/MisOperativosPage.tsx";
import { OperativoService } from "../../services/operativo.service.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";
import { fechaDeJornadaPorDefecto, sumarDias } from "../../utils/jornada.util.ts";

vi.mock("../../services/operativo.service.ts", () => ({
  OperativoService: {
    rango: vi.fn(),
    consultar: vi.fn(),
    actualizar: vi.fn(),
    retirar: vi.fn(),
    crearAdicional: vi.fn(),
    obtener: vi.fn(),
    asignarPersonal: vi.fn(),
    retirarPersonal: vi.fn(),
    actualizarTurnoPersonal: vi.fn(),
    editar: vi.fn(),
  },
}));
vi.mock("../../services/personal.service.ts", () => ({
  PersonalService: { consultarElegibles: vi.fn().mockResolvedValue([]) },
}));
vi.mock("../../hooks/useUser.ts", () => ({
  useUser: () => ({ user: { rolCodes: ["DMIP_OPERATIVOS"], displayName: "Prueba" } }),
}));
vi.mock("../../hooks/useCuadroDiario.ts", () => ({
  useCuadroDiario: (fecha: string) => ({
    cuadro: {
      fecha,
      ordenTrabajo: `AMC-${fecha}`,
      nroSemana: 42,
      anioSemana: 2026,
      estado: "BORRADOR",
      admiteEscritura: true,
      cerradoPor: null,
      cerradoEn: null,
      reaperturas: 0,
    },
    cargando: false,
    puedeEscribir: true,
    sinJornada: false,
  }),
}));
vi.mock("../../hooks/useVentanaCarga.ts", () => ({
  useVentanaCarga: () => ({
    ventana: null,
    puedeEscribir: true,
    mensaje: null,
    horaCierre: null,
    cargando: false,
    cuentaAtras: { urgencia: "HOLGADA", tiempo: "06:39", texto: "para cerrar la ventana." },
  }),
}));

const VIGENTE = fechaDeJornadaPorDefecto();

const FORMULARIO_PMO: Operativo["formulario"] = {
  codigo: "PMO",
  nombre: "Control de PMO",
  numero: 2,
  colorFondo: "#fce5cd",
  colorAcento: "#000000",
  colorNombre: "naranja",
  esPatrulla: false,
  condicionanteNoct: false,
  politicaVehiculo: "NO_APLICA",
  admiteAdicionales: true,
  rolDueno: "DMIP_OPERATIVOS",
  roles: [{ rol: "DMIP_OPERATIVOS", acceso: "ESCRITURA" }],
};

const operativo = (parcial: Partial<Operativo> = {}): Operativo => ({
  id: 1,
  identificador: "OCPMO-001",
  grupoRegistro: null,
  secuencial: 1,
  cuadroFecha: VIGENTE,
  cuadroEstado: "BORRADOR",
  admiteEdicion: true,
  esAdicional: false,
  origen: null,
  adicionales: 0,
  formulario: FORMULARIO_PMO,
  horaInicio: "08:00",
  horaFin: "15:00",
  horario: "08H00 A 15H00",
  duracionHoras: 7,
  esNocturno: false,
  cruzaMedianoche: false,
  zonales: [{ id: 1, codigo: "Z1", nombre: "Zonal Calderón" }],
  puntoEncuentro: { id: 4, nombre: "Estación Río Coca", zonalNombre: "Zonal Calderón" },
  puntoLibre: null,
  tipoControl: null,
  tiposControl: [],
  tipoLibre: null,
  instituciones: [],
  personal: [],
  composicion: { esPatrulla: false, completa: true, areasPendientes: [] },
  estadoTransporte: "PENDIENTE",
  alertaActiva: false,
  alertas: [],
  observaciones: [],
  creadoPorRol: "DMIP_OPERATIVOS",
  creadoPor: 1,
  modificadoPorRol: "DMIP_OPERATIVOS",
  modificadoPor: 1,
  version: 3,
  creadoEn: "2026-10-13T12:00:00.000Z",
  ...parcial,
});

/** Una patrulla de dos personas (Form 5): la registró el mismo departamento del usuario. */
const patrulla = (): Operativo[] => {
  const formulario = {
    ...FORMULARIO_PMO,
    codigo: "REACD",
    nombre: "Patrulla reacción diurna",
    numero: 5,
    esPatrulla: true,
    admiteAdicionales: false,
  };
  return [
    operativo({ id: 11, identificador: "IGECU-001", grupoRegistro: "lote-1", formulario }),
    operativo({ id: 12, identificador: "ITECU-001", grupoRegistro: "lote-1", formulario }),
  ];
};

/** Anteayer respecto del vigente, y cerrado: una fila de consulta. */
const cerrado = (): Operativo =>
  operativo({
    id: 3,
    identificador: "OCPMO-009",
    cuadroFecha: sumarDias(VIGENTE, -2),
    cuadroEstado: "CERRADO",
    admiteEdicion: false,
  });

const pintar = async (datos: Operativo[]) => {
  vi.mocked(OperativoService.consultar).mockResolvedValue({
    datos,
    meta: { total: datos.length, pagina: 1, tamanio: 200, totalPaginas: 1 },
  });
  render(<MisOperativosPage />);
  await screen.findByText(datos[0].identificador);
};

const filaDe = (identificador: string): HTMLElement =>
  screen.getByText(identificador).closest("tr") as HTMLElement;

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.mocked(OperativoService.rango).mockResolvedValue({
    fechaVigente: VIGENTE,
    rangoMaxDias: 31,
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("Mis operativos · grupo de acciones único", () => {
  it("el grupo es el mismo en todas las filas: suelta, patrulla y de consulta", async () => {
    await pintar([operativo(), ...patrulla(), cerrado()]);

    const grupos = document.querySelectorAll("[data-acciones-operativo]");
    expect(grupos).toHaveLength(4);
    for (const grupo of grupos) {
      expect(grupo).toHaveClass("app-acciones-operativo");
      // Los dos casilleros y el «⋮», siempre en el mismo orden y con el mismo ancho.
      const casilleros = grupo.querySelectorAll(".app-acciones-casillero");
      expect(casilleros).toHaveLength(2);
      expect(casilleros[0]).toHaveClass("w-[4.75rem]");
      expect(casilleros[1]).toHaveClass("w-[6.25rem]");
      expect(
        within(grupo as HTMLElement).getByRole("button", { name: "Más acciones" }),
      ).toBeInTheDocument();
    }
    // La columna tiene ancho fijo y va a la derecha.
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toHaveClass(
      "w-[13.75rem]",
      "text-right",
    );
  });

  it("fila tipo (estándar de botones): [Editar secundario] [+ Adicional acento] [⋮], todos de 32 px", async () => {
    await pintar([operativo()]);

    const enFila = within(filaDe("OCPMO-001"));
    const editar = enFila.getByRole("button", { name: "Editar" });
    const adicional = enFila.getByRole("button", { name: "Adicional" });
    const mas = enFila.getByRole("button", { name: "Más acciones" });

    expect(editar).toHaveClass("btn", "app-accion-secundaria", "btn-sm");
    expect(adicional).toHaveClass("btn", "btn-outline", "btn-primary", "btn-sm");
    expect(mas).toHaveClass("btn", "btn-sm");
    // Orden fijo: Editar → acción propia → ⋮. Sin «Duplicar» (D2: no existe).
    expect(editar.compareDocumentPosition(adicional) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(adicional.compareDocumentPosition(mas) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(enFila.queryByRole("button", { name: /Duplicar/ })).toBeNull();
  });

  it("«+ Adicional» se apaga con su motivo cuando no aplica", async () => {
    await pintar([
      operativo(),
      operativo({ id: 2, identificador: "OCAPMO-001", esAdicional: true }),
      ...patrulla(),
    ]);

    const delAdicional = within(filaDe("OCAPMO-001")).getByRole("button", {
      name: "Adicional",
    });
    expect(delAdicional).toHaveAttribute("aria-disabled", "true");
    expect(delAdicional).toHaveAttribute(
      "title",
      "Es un operativo adicional: los adicionales no se encadenan.",
    );

    const deLaPatrulla = within(filaDe("IGECU-001")).getByRole("button", {
      name: "Adicional",
    });
    expect(deLaPatrulla).toHaveAttribute("aria-disabled", "true");
    expect(deLaPatrulla).toHaveAttribute(
      "title",
      "Este formulario no admite operativos adicionales.",
    );

    // Donde sí aplica, está disponible.
    expect(
      within(filaDe("OCPMO-001")).getByRole("button", { name: "Adicional" }),
    ).not.toHaveAttribute("aria-disabled");
  });

  it("la patrulla lleva su acción principal una sola vez, en la cabeza", async () => {
    await pintar(patrulla());

    expect(within(filaDe("IGECU-001")).getByRole("button", { name: "Editar" })).toBeEnabled();
    expect(within(filaDe("ITECU-001")).queryByRole("button", { name: "Editar" })).toBeNull();
    // Cada persona conserva su «⋮» con su «Eliminar».
    expect(
      within(filaDe("ITECU-001")).getByRole("button", { name: "Más acciones" }),
    ).toBeInTheDocument();
  });

  it("«Eliminar» no está en la fila: sale del «⋮» y siempre se confirma", async () => {
    vi.mocked(OperativoService.retirar).mockResolvedValue({
      identificador: "OCPMO-001",
      eliminado: true,
      ordenesEmitidas: 0,
    } as Awaited<ReturnType<typeof OperativoService.retirar>>);
    const usuario = userEvent.setup();
    await pintar([operativo()]);

    expect(screen.queryByRole("button", { name: "Eliminar" })).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Más acciones" }));
    await usuario.click(screen.getByRole("button", { name: "Eliminar" }));

    const modal = await screen.findByRole("alertdialog", { name: "¿Eliminar OCPMO-001?" });
    expect(
      within(modal).getByText("Se quitará del cuadro y se liberará al personal asignado."),
    ).toBeInTheDocument();
    const confirmar = within(modal).getByRole("button", { name: "Eliminar" });
    expect(confirmar).toHaveClass("btn-error");
    // Aún no se borró: solo se pidió confirmación.
    expect(OperativoService.retirar).not.toHaveBeenCalled();

    await usuario.click(confirmar);
    await waitFor(() => expect(OperativoService.retirar).toHaveBeenCalledWith(1, 3));
  });

  it("una fila de cuadro cerrado: solo «Ver» y el «⋮» con «Eliminar» apagado y su motivo", async () => {
    const usuario = userEvent.setup();
    await pintar([cerrado()]);

    const fila = filaDe("OCPMO-009");
    expect(within(fila).getByRole("button", { name: "Ver" })).toBeEnabled();
    expect(within(fila).queryByRole("button", { name: "Editar" })).toBeNull();
    expect(within(fila).queryByRole("button", { name: "Adicional" })).toBeNull();

    await usuario.click(within(fila).getByRole("button", { name: "Más acciones" }));
    expect(screen.getByRole("button", { name: "Ver detalle" })).toBeInTheDocument();
    const eliminar = screen.getByRole("button", { name: "Eliminar" });
    expect(eliminar).toHaveAttribute("aria-disabled", "true");
    expect(eliminar).toHaveAttribute("title", "El cuadro de esa fecha ya está cerrado");

    // Apagado de verdad: no abre la confirmación y el menú sigue abierto para leer el motivo.
    await usuario.click(eliminar);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Ver detalle" })).toBeInTheDocument();
  });

  it("«Ver detalle» abre el cajón en solo lectura aunque la fila admita edición", async () => {
    const usuario = userEvent.setup();
    await pintar([operativo()]);

    await usuario.click(screen.getByRole("button", { name: "Más acciones" }));
    await usuario.click(screen.getByRole("button", { name: "Ver detalle" }));

    const cajon = await screen.findByRole("dialog");
    expect(within(cajon).getByText(/Solo lectura/)).toBeInTheDocument();
    expect(within(cajon).queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  });

  it("el menú se usa con teclado: abre en la primera opción y Escape lo cierra", async () => {
    const usuario = userEvent.setup();
    await pintar([operativo()]);

    const disparador = screen.getByRole("button", { name: "Más acciones" });
    expect(disparador).toHaveAttribute("aria-expanded", "false");
    await usuario.click(disparador);

    expect(disparador).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Ver detalle" })).toHaveFocus();
    await usuario.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveFocus();

    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Ver detalle" })).toBeNull();
    expect(disparador).toHaveFocus();
  });
});
