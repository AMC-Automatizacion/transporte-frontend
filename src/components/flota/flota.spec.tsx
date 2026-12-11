/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: flota.spec.tsx
 * Responsabilidad: Verificar las decisiones de «Flota y garajes»: indicadores, pestañas, filtros,
 *                  distintivos, cajones, constructor de patrón, baja y reactivación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SE PRUEBAN DECISIONES, NO MAQUETADO (rediseño del 2026-10-14). Lo que aquí se afirma es lo
 * que, de romperse, **no daría ningún error**:
 *
 *   · que el filtro arranque en Activos y la pestaña viva en la URL;
 *   · que cada indicador lleve a su pestaña con su filtro;
 *   · que un vehículo sin conductor habitual, un conductor sin vehículo o sin jornada y un
 *     garaje sin zonal se señalen, con su porqué;
 *   · que los garajes ya no tengan el combo en línea ni dos bajas;
 *   · que una placa o una cédula repetida no se envíen;
 *   · que la baja se confirme, nombre a quienes quedan sin vehículo, y no se ofrezca cuando el
 *     servidor la rechazaría;
 *   · (ajustes finales, 2026-10-15) que las acciones se vean como botones según el estado, que la
 *     cédula tenga su columna, que lo que falta en documentos sea ámbar suave y lo vencido rojo, y
 *     que un kilometraje inusual pida revisión;
 *   · (2026-10-20, plan «flota-mantenimiento-baja») el orden de pestañas con Conductores por
 *     omisión, los cinco indicadores y «En taller hoy» con su ficha, las columnas separadas, la
 *     disponibilidad por fecha, el calendario semanal dentro de Vehículos y la baja que se confirma
 *     siempre, decide el servidor, se deshace y guarda quién y cuándo;
 *   · (2026-11-24, prototipo de Flota) seis tarjetas con «Ver →» que ponen pestaña y filtro, «Por
 *     vencer» separado de «Sin fechas» (vehículos y licencias), chips naranjas, contadores en las
 *     pestañas, la columna «Hoy», «Revisar» con su motivo, la licencia, el uso reciente y la
 *     capacidad del garaje, y la confirmación de un salto de kilometraje.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PanelAusenciasConductor from "./AusenciasConductor.tsx";
import ConstructorPatron from "./ConstructorPatron.tsx";
import Pagination from "../ui/Pagination.tsx";
import TablaConductores from "./TablaConductores.tsx";
import TablaGarajes from "./TablaGarajes.tsx";
import TablaVehiculos from "./TablaVehiculos.tsx";
import AdminFlotaPage from "../../pages/AdminFlotaPage.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { ResumenFlota } from "../../interfaces/Flota.ts";
import type { User } from "../../interfaces/User.ts";
import { permisosDeRoles } from "../../pruebas/permisos.ts";
import type { Conductor, UbicacionFlota, Vehiculo } from "../../interfaces/Transporte.ts";

vi.mock("../../services/flota.service.ts", () => ({
  FlotaService: {
    resumen: vi.fn(),
    disponibilidad: vi.fn(),
    impactoBaja: vi.fn(),
    listarConductores: vi.fn(),
    crearConductor: vi.fn(),
    actualizarConductor: vi.fn(),
    desactivarConductor: vi.fn(),
    reactivarConductor: vi.fn(),
    listarVehiculos: vi.fn(),
    crearVehiculo: vi.fn(),
    actualizarVehiculo: vi.fn(),
    desactivarVehiculo: vi.fn(),
    reactivarVehiculo: vi.fn(),
    listarUbicaciones: vi.fn(),
    crearUbicacion: vi.fn(),
    actualizarUbicacion: vi.fn(),
    darDeBajaUbicacion: vi.fn(),
    reactivarUbicacion: vi.fn(),
    eliminar: vi.fn(),
    ausenciasDeLaFlota: vi.fn(),
    ausenciasDeConductor: vi.fn(),
    registrarAusenciaConductor: vi.fn(),
    retirarAusenciaConductor: vi.fn(),
  },
}));
vi.mock("../../services/transporte.service.ts", () => ({
  TransporteService: {
    listarMantenimientos: vi.fn().mockResolvedValue([]),
    impactoMantenimiento: vi.fn().mockResolvedValue([]),
    registrarMantenimiento: vi.fn(),
    retirarMantenimiento: vi.fn(),
  },
}));
/*
  PANEL DE TURNOS (2026-12-02): la matriz del mes que lee «Turnos» y el turno base. Por omisión,
  vacía; las pruebas del panel ponen la suya.
*/
vi.mock("../../services/turnosConductores.service.ts", () => ({
  TurnosConductoresService: {
    obtenerMatriz: vi.fn(),
  },
}));
vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: {
    listarZonales: vi.fn().mockResolvedValue([{ id: 4, nombre: "Zonal Eloy Alfaro" }]),
  },
}));
/*
  EL DIRECTORIO DE AUTH CENTRAL (2026-12-01, «Nuevo conductor» desde Auth): dos personas de la DAF
  —una ya es conductor (QUISHPE JORGE, cédula 1712345678) y otra no, con ficha y teléfono en
  Personal— y una de otra dirección.
*/
vi.mock("../../services/personal.service.ts", () => ({
  PersonalService: {
    consultarDirectorio: vi.fn().mockResolvedValue({
      disponible: true,
      motivo: null,
      personas: [
        {
          authId: 501,
          cedula: "1712345678",
          nombre: "QUISHPE JORGE",
          usuario: "jquishpe",
          correo: "jquishpe@quito.gob.ec",
          dependencia: "Dirección Administrativa Financiera",
          roles: [],
          inspector: null,
          ficha: null,
          cuenta: null,
        },
        {
          authId: 502,
          cedula: "1713277414",
          nombre: "AGUIAR VELA LUIS FABIAN",
          usuario: "laguiar",
          correo: "laguiar@quito.gob.ec",
          dependencia: "Dirección Administrativa Financiera",
          roles: [],
          inspector: null,
          ficha: { id: 77, apellidos: "AGUIAR VELA", nombres: "LUIS FABIAN", area: "GENERAL", jornadaLaboralId: null, activo: true, telefono: "0998877665" },
          cuenta: null,
        },
        {
          authId: 503,
          cedula: "0301654414",
          nombre: "ABAD MOLINA VERONICA GABRIELA",
          usuario: "vabad",
          correo: "vabad@quito.gob.ec",
          dependencia: "Inspección",
          roles: [],
          inspector: null,
          ficha: null,
          cuenta: null,
        },
      ],
    }),
  },
}));

import { FlotaService } from "../../services/flota.service.ts";
import { TurnosConductoresService } from "../../services/turnosConductores.service.ts";
import type { MatrizCobertura } from "../../interfaces/Cobertura.ts";

/** Una matriz del mes sin conductores: el turno base queda en «—» y el panel, vacío. */
const MATRIZ_VACIA = {
  mes: "2026-12",
  dias: [],
  personas: [],
  totales: [],
  estadoMes: "BORRADOR",
  avisosConfigurados: false,
} as unknown as MatrizCobertura;

const vehiculo = (parcial: Partial<Vehiculo> = {}): Vehiculo => ({
  id: 1,
  placa: "PBA-1235",
  descripcion: "Camioneta doble cabina blanca",
  activo: true,
  tipo: "Camioneta",
  asientos: 4,
  kilometraje: 85000,
  matriculaVencimiento: "2027-03-10",
  soatVencimiento: "2026-11-02",
  documentos: { estado: "POR_VENCER", documento: "SOAT", vence: "2026-11-02", dias: 19 },
  ...parcial,
});

const conductor = (parcial: Partial<Conductor> = {}): Conductor => ({
  id: 10,
  cedula: "1720476900",
  nombreCompleto: "ESCALERAS KEVIN ANDRES",
  telefono: "0989801469",
  licenciaTipo: "C",
  vehiculoHabitual: { id: 1, placa: "PBA-1235", descripcion: "Camioneta doble cabina blanca", activo: true },
  activo: true,
  sector: "SUR",
  parqueaderoAutorizado: false,
  jornadaLaboralId: 2,
  patronRotacion: "DDDDDLL",
  faltantes: [],
  licenciaVencimiento: "2027-03-15",
  ...parcial,
});

const garaje = (parcial: Partial<UbicacionFlota> = {}): UbicacionFlota => ({
  id: 2,
  nombre: "Garaje Eloy Alfaro",
  activo: true,
  garajeAutorizado: true,
  vigente: true,
  zonalId: 4,
  zonal: { id: 4, nombre: "Zonal Eloy Alfaro" },
  usos: [],
  ...parcial,
});

const RESUMEN: ResumenFlota = {
  vehiculos: {
    activos: 2,
    deBaja: 1,
    documentosPorVencer: 1,
    sinFechas: 0,
    sinConductorHabitual: 1,
    cubiertos: 1,
  },
  conductores: { activos: 2, deBaja: 0, incompletos: 1, licenciasPorVencer: 0, licenciasSinFecha: 1 },
  garajes: { vigentes: 1, deBaja: 1 },
  diasAviso: 30,
  kmMaximo: 999_999,
};

const FLOTA: Vehiculo[] = [
  vehiculo(),
  vehiculo({
    id: 2,
    placa: "PMA7056",
    descripcion: "Auto",
    documentos: { estado: "AL_DIA", documento: null, vence: null, dias: null },
  }),
  vehiculo({ id: 3, placa: "ABM-999", descripcion: "Retirado", activo: false }),
];

const PERSONAS: Conductor[] = [
  conductor(),
  conductor({
    id: 11,
    cedula: "1712345678",
    nombreCompleto: "QUISHPE JORGE",
    telefono: null,
    vehiculoHabitual: null,
    jornadaLaboralId: null,
    patronRotacion: null,
    licenciaVencimiento: null,
    faltantes: ["JORNADA_LABORAL", "PATRON_ROTACION"],
  }),
];

const GARAJES: UbicacionFlota[] = [
  garaje(),
  garaje({ id: 3, nombre: "Garaje Calderón", garajeAutorizado: false, vigente: false }),
];

/** Pinta la URL actual para comprobar que la pestaña vive en ella. */
const VerUrl = () => {
  const ubicacion = useLocation();
  return <output data-testid="url">{ubicacion.search}</output>;
};

/**
 * La sesión de la pantalla: por omisión el Administrador DAF, con los permisos que le da la semilla
 * del servidor (incluido `flota:ausencias`). `permisos` permite probar sin ese permiso.
 */
const usuario = (permisos: string[] = permisosDeRoles(["ADMINISTRADOR_DAF"])): User => ({
  userid: 0,
  usuFullName: "Administración de Transportes",
  usuEmail: "prueba",
  rolCodes: ["ADMINISTRADOR_DAF"],
  permisos,
  rolName: "Administración de Transportes",
  token: "",
  actividades: [],
});

/** Por omisión abre Vehículos (desde el 2026-10-20 la pestaña por omisión es Conductores). */
const montar = (ruta = "/?tab=vehiculos", sesion: User = usuario()) =>
  render(
    <UserContext.Provider
      value={{ user: sesion, establecerSesion: vi.fn(), estado: "conSesion", cerrarSesion: vi.fn() }}
    >
      <MemoryRouter initialEntries={[ruta]}>
        <AdminFlotaPage />
        <VerUrl />
      </MemoryRouter>
    </UserContext.Provider>,
  );

/** El botón rojo de la confirmación de baja (dentro del modal, no el de la fila). */
const confirmarBaja = (): HTMLElement =>
  within(screen.getByRole("alertdialog")).getByRole("button", { name: "Dar de baja" });

/** Los títulos de la tabla: la primera fila del encabezado (la segunda es la de filtros del DS). */
const titulosDeColumna = () =>
  within(screen.getAllByRole("row")[0])
    .getAllByRole("columnheader")
    .map((celda) => celda.textContent);

const filaCon = (texto: string): HTMLElement => {
  const fila = screen.getAllByRole("row").find((una) => within(una).queryByText(texto));
  if (!fila) throw new Error(`No hay fila con ${texto}`);
  return fila;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue(MATRIZ_VACIA);
  vi.mocked(FlotaService.resumen).mockResolvedValue(RESUMEN);
  vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(FLOTA);
  vi.mocked(FlotaService.listarConductores).mockResolvedValue(PERSONAS);
  vi.mocked(FlotaService.listarUbicaciones).mockResolvedValue(GARAJES);
  vi.mocked(FlotaService.ausenciasDeLaFlota).mockResolvedValue([]);
  vi.mocked(FlotaService.ausenciasDeConductor).mockResolvedValue([]);
  vi.mocked(FlotaService.disponibilidad).mockImplementation((fecha: string) =>
    Promise.resolve({ fecha, hasta: fecha, vehiculos: [] }),
  );
});

describe("indicadores", () => {
  it("muestran el resumen del servidor y piden atención en palabras, no solo en ámbar", async () => {
    montar();
    expect(
      await screen.findByRole("button", {
        name: "Ver por vencer. Documentos por vencer: 1. Matrícula, SOAT o licencia en ≤ 30 días. Requiere atención",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Ver vehículos\. Vehículos activos: 2\. 1 dado de baja$/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Ver conductores\. Conductores activos: 2\. cubren 1 de 2 vehículos$/ }),
    ).toBeInTheDocument();
    // Seis tarjetas con chevron (opción A, 2026-11-25): sin pie ni «Ver →»; la acción en title y
    // al comienzo del aria-label, seguida del dato.
    const grupo = screen.getByRole("group", { name: "Indicadores de la flota" });
    const tarjetas = within(grupo).getAllByRole("button");
    expect(tarjetas).toHaveLength(6);
    expect(within(grupo).queryByText("Ver →")).toBeNull();
    expect(grupo.querySelector("[data-pie-tarjeta]")).toBeNull();
    expect(tarjetas.map((una) => una.getAttribute("title"))).toEqual([
      "Ver conductores",
      "Ver vehículos",
      "Ver en taller",
      "Ver por vencer",
      "Completar fechas",
      "Ver sin habitual",
    ]);
    for (const una of tarjetas) {
      expect(una.getAttribute("aria-label")).toMatch(new RegExp(`^${una.getAttribute("title")}\\. .+: `));
      expect(una.querySelector("[data-chevron]")).toHaveTextContent(/^[›✓]$/);
    }
  });

  it("una sola tarjeta marcada, la de la pestaña y el filtro actuales (pulsada, con el mismo «›»)", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");
    const grupo = screen.getByRole("group", { name: "Indicadores de la flota" });
    const marcadas = () =>
      within(grupo)
        .getAllByRole("button", { pressed: true })
        .map((una) => una.getAttribute("title"));

    // Conductores en «Activos» y sin filtro de tarjeta: solo «Conductores activos», sin chip.
    expect(marcadas()).toEqual(["Ver conductores"]);
    expect(screen.getByRole("button", { name: /^Ver conductores\./ }).querySelector("[data-chevron]")).toHaveTextContent("›");
    expect(screen.getByRole("button", { name: /^Ver vehículos\./ })).toHaveAttribute("aria-pressed", "false");
    expect(document.querySelector("[data-chip-tarjeta]")).toBeNull();

    // Volver a pulsar la de navegación activa no cambia nada.
    const antes = screen.getByTestId("url").textContent;
    await usuario.click(screen.getByRole("button", { name: /^Ver conductores\./ }));
    expect(screen.getByTestId("url").textContent).toBe(antes);
    expect(document.querySelector("[data-chip-tarjeta]")).toBeNull();

    // Con un filtro de tarjeta puesto, solo esa; la de navegación se desmarca.
    await usuario.click(screen.getByRole("button", { name: /^Ver sin habitual\./ }));
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos&filtro=sin-conductor");
    expect(marcadas()).toEqual(["Ver sin habitual"]);

    // En Vehículos sin filtro: solo «Vehículos activos».
    await usuario.click(screen.getByRole("button", { name: /^Quitar el filtro «Sin conductor habitual»/ }));
    expect(marcadas()).toEqual(["Ver vehículos"]);
  });

  it("pulsar la tarjeta de filtro activa quita el filtro; el chip «Filtro: …» va debajo mientras está puesta", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");
    const tarjeta = () => screen.getByRole("button", { name: /^Ver sin habitual\./ });
    expect(document.querySelector("[data-chip-tarjeta]")).toBeNull();

    await usuario.click(tarjeta());
    expect(screen.getByTestId("url")).toHaveTextContent("filtro=sin-conductor");
    expect(tarjeta()).toHaveAttribute("aria-pressed", "true");
    expect(tarjeta().querySelector("[data-chevron]")).toHaveTextContent("›");
    expect(document.querySelector("[data-chip-tarjeta]")).toHaveTextContent("Filtro: Sin conductor habitual");

    await usuario.click(tarjeta());
    expect(screen.getByTestId("url")).not.toHaveTextContent("filtro=");
    expect(tarjeta()).toHaveAttribute("aria-pressed", "false");
    expect(tarjeta().querySelector("[data-chevron]")).toHaveTextContent("›");
    expect(document.querySelector("[data-chip-tarjeta]")).toBeNull();
  });

  it("«Sin fechas» cuenta vehículos y licencias; «Por vencer» solo vencimientos (2026-11-24)", async () => {
    vi.mocked(FlotaService.resumen).mockResolvedValue({
      ...RESUMEN,
      vehiculos: { ...RESUMEN.vehiculos, documentosPorVencer: 2, sinFechas: 17 },
      conductores: { ...RESUMEN.conductores, licenciasPorVencer: 1, licenciasSinFecha: 1 },
    });
    montar();
    expect(
      await screen.findByRole("button", {
        name: "Completar fechas. Sin fechas de documentos: 18. 17 vehículos · 1 licencia. Requiere atención",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Ver por vencer. Documentos por vencer: 3. Matrícula, SOAT o licencia en ≤ 30 días. Requiere atención",
      }),
    ).toBeInTheDocument();
  });

  it("cada tarjeta pone su pestaña y su filtro, y queda marcada mientras siga puesto", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    const tarjeta = () => screen.getByRole("button", { name: /^Ver por vencer\. Documentos por vencer/ });
    expect(tarjeta()).toHaveAttribute("aria-pressed", "false");
    await usuario.click(tarjeta());
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos&filtro=por-vencer");
    expect(screen.getByRole("tab", { name: /Vehículos/ })).toHaveAttribute("aria-selected", "true");
    expect(tarjeta()).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("PMA-7056")).toBeNull();
    expect(screen.getByText("PBA-1235")).toBeInTheDocument();
    // Sin chip propio, el filtro de la tarjeta sale como chip con ✕ y lo quita.
    await usuario.click(screen.getByRole("button", { name: /^Quitar el filtro «Documentos por vencer»/ }));
    expect(screen.getByTestId("url")).not.toHaveTextContent("filtro=");
    expect(tarjeta()).toHaveAttribute("aria-pressed", "false");

    await usuario.click(screen.getByRole("button", { name: /^Completar fechas\. Sin fechas de documentos/ }));
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos&filtro=sin-fechas");
    expect(screen.getByRole("button", { name: /^Quitar el filtro «Sin fechas»/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("con solo licencias por vencer, «Documentos por vencer» abre Conductores (D4)", async () => {
    vi.mocked(FlotaService.resumen).mockResolvedValue({
      ...RESUMEN,
      vehiculos: { ...RESUMEN.vehiculos, documentosPorVencer: 0 },
      conductores: { ...RESUMEN.conductores, licenciasPorVencer: 1 },
    });
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");
    await usuario.click(screen.getByRole("button", { name: /^Ver por vencer\. Documentos por vencer/ }));
    expect(screen.getByTestId("url")).toHaveTextContent("tab=conductores&filtro=licencia-por-vencer");
  });

  it("el chip «Datos incompletos» cuenta faltantes o licencia sin vencimiento y se quita con otro clic", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");
    expect(screen.queryByRole("button", { name: "Ver datos incompletos" })).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Filtrar «Datos incompletos»: 1" }));
    expect(screen.getByText("QUISHPE JORGE")).toBeInTheDocument();
    expect(screen.queryByText("ESCALERAS KEVIN ANDRES")).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Quitar el filtro «Datos incompletos»: 1" }));
    expect(screen.getByText("ESCALERAS KEVIN ANDRES")).toBeInTheDocument();
    expect(screen.getByTestId("url")).not.toHaveTextContent("filtro=");
  });

  it("sin resumen, la flota se administra igual", async () => {
    vi.mocked(FlotaService.resumen).mockRejectedValue(new Error("caído"));
    montar();
    expect(await screen.findByText("PBA-1235")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Ver vehículos\. Vehículos activos: sin dato/ })).toBeInTheDocument();
  });
});

describe("pestañas y filtro", () => {
  it("el filtro arranca en Activos: lo dado de baja no se ve hasta pedirlo", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    expect(screen.getByRole("button", { name: "Activos" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("ABM-999")).toBeNull();
    expect(await textoPaginador()).toBe("Mostrando 1–2 de 2");

    await usuario.click(screen.getByRole("button", { name: "De baja" }));
    expect(screen.getByText("ABM-999")).toBeInTheDocument();
  });

  it("la pestaña vive en la URL: se abre desde ella y cambiarla la reescribe", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=garajes");
    expect(await screen.findByRole("tab", { name: /Garajes autorizados/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // «Vigentes» en garajes: Calderón (activo pero no autorizado) no aparece.
    expect(screen.getByRole("button", { name: "Vigentes" })).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByText("Garaje Eloy Alfaro")).toBeInTheDocument();
    expect(screen.queryByText("Garaje Calderón")).toBeNull();

    await usuario.click(screen.getByRole("tab", { name: /Vehículos/ }));
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos");
  });

  it("`?conductor=<id>` abre la ficha de ese conductor (el enlace desde Planificar el día)", async () => {
    montar("/?conductor=11");
    const cajon = await screen.findByRole("dialog", { name: "Editar conductor" });
    expect(within(cajon).getByLabelText("Cédula")).toHaveValue("1712345678");
    // Detrás del cajón queda la pestaña de conductores, y la URL ya no lleva el enlace.
    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent("tab=conductores"));
    expect(screen.getByTestId("url")).not.toHaveTextContent("conductor=11");
  });
});

const propsTabla = {
  disponibilidad: new Map(),
  puedeProgramar: true,
  onProgramar: vi.fn(),
  procesando: false,
  resaltado: null,
  mensajeVacio: "Sin datos",
  onEditar: vi.fn(),
  onDarDeBaja: vi.fn(),
  onReactivar: vi.fn(),
  onAsignarZonal: vi.fn(),
};

describe("distintivos", () => {
  it("vehículo sin conductor habitual: «—» en la celda, sin distintivo repetido; el de baja no cuenta", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        vehiculos={[vehiculo({ id: 2, placa: "PMA7056" })]}
        conductores={[conductor({ activo: false, vehiculoHabitual: { id: 2, placa: "PMA7056" } })]}
      />,
    );
    expect(screen.queryByText(/Sin conductor habitual/)).toBeNull();
    expect(screen.queryByText("ESCALERAS KEVIN ANDRES")).toBeNull();
    expect(screen.getByText("03/2027 · 11/2026")).toBeInTheDocument();
    expect(screen.getByText("SOAT vence en 19 d")).toBeInTheDocument();
    expect(screen.getByText("85.000 km")).toBeInTheDocument();
  });

  it("conductor sin vehículo (o con uno de baja) y sin jornada, con su efecto", () => {
    render(
      <TablaConductores
        {...propsTabla}
        conductores={[
          conductor({
            vehiculoHabitual: { id: 3, placa: "ABM-999", activo: false },
            jornadaLaboralId: null,
            patronRotacion: null,
          }),
        ]}
      />,
    );
    // 2026-12-02: el habitual es opcional; sin él, «Sin vehículo fijo» en gris, sin aviso.
    expect(screen.getByText("Sin vehículo fijo")).toHaveClass("text-app-muted");
    expect(screen.queryByText(/⚠ Sin vehículo/)).toBeNull();
    expect(screen.getByText(/⚠ Sin jornada/)).toHaveAttribute(
      "title",
      "Sin jornada laboral no se le asigna transporte.",
    );
    // El turno fijo va bajo el sector (2026-12-02): sin patrón, «sin turno fijo».
    expect(screen.queryByText("Sin patrón")).toBeNull();
    // [0] títulos, [1] fila de filtros del DS.
    const fila = screen.getAllByRole("row")[2];
    expect(fila).toHaveTextContent("Turno base: — · sin turno fijo");
  });

  it("licencia: tipo y «vence mm/aaaa», o «Falta fecha de vencimiento»", () => {
    render(
      <TablaConductores
        {...propsTabla}
        conductores={[
          conductor(),
          conductor({ id: 12, cedula: "1700000000", nombreCompleto: "SIN FECHA", licenciaVencimiento: null }),
        ]}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Licencia" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Turno fijo" })).toBeNull();
    expect(within(filaCon("ESCALERAS KEVIN ANDRES")).getByText("vence 03/2027")).toBeInTheDocument();
    expect(within(filaCon("SIN FECHA")).getByText("Falta fecha de vencimiento")).toBeInTheDocument();
    expect(within(filaCon("SIN FECHA")).getByText("Tipo C")).toBeInTheDocument();
  });

  it("el patrón se pinta en fichas por letra y se lee en palabras", () => {
    render(<TablaConductores {...propsTabla} conductores={[conductor({ patronRotacion: "NNL" })]} />);
    expect(screen.getByRole("img", { name: "Patrón: Noche → Noche → Libre" })).toBeInTheDocument();
  });

  it("garaje sin zonal: no se sugerirá", () => {
    render(
      <TablaGarajes
        {...propsTabla}
        hoy="2026-10-14"
        garajes={[
          garaje({ zonal: null, zonalId: null, usos: [{ vehiculoId: 1, placa: "PBA-1235", ultimaFecha: "2026-10-13" }] }),
        ]}
      />,
    );
    expect(screen.getByText(/⚠ Sin zonal · no se sugerirá/)).toBeInTheDocument();
    expect(screen.getByText("PBA-1235 · hace 1 d")).toBeInTheDocument();
  });

  it("«Asignar zonal» en la fila y «Parece un registro de prueba» (2026-11-24)", async () => {
    const usuario = userEvent.setup();
    const onAsignarZonal = vi.fn();
    render(
      <TablaGarajes
        {...propsTabla}
        onAsignarZonal={onAsignarZonal}
        hoy="2026-10-14"
        garajes={[garaje({ nombre: "PRUEBA", zonal: null, zonalId: null })]}
      />,
    );
    expect(screen.getByText("Parece un registro de prueba")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Asignar zonal a PRUEBA" }));
    expect(onAsignarZonal).toHaveBeenCalledTimes(1);
  });

  it("dirección, capacidad «X de N hoy» y uso reciente con «+N»", () => {
    render(
      <TablaGarajes
        {...propsTabla}
        hoy="2026-10-14"
        garajes={[
          garaje({
            direccion: "Terminal Quitumbe",
            capacidad: 6,
            ocupadosHoy: 1,
            usos: [
              { vehiculoId: 1, placa: "PMA-3370", ultimaFecha: "2026-10-15" },
              { vehiculoId: 2, placa: "PMA-7895", ultimaFecha: "2026-10-14" },
              { vehiculoId: 3, placa: "PMA-7056", ultimaFecha: "2026-09-09" },
              { vehiculoId: 4, placa: "PMA-7550", ultimaFecha: "2026-09-08" },
              { vehiculoId: 5, placa: "PMA-7900", ultimaFecha: "2026-09-05" },
            ],
          }),
        ]}
      />,
    );
    expect(screen.getByText("Terminal Quitumbe")).toBeInTheDocument();
    expect(screen.getByText("1 de 6 hoy")).toBeInTheDocument();
    expect(screen.getByText("PMA-3370 · programado mañana")).toBeInTheDocument();
    expect(screen.getByText("PMA-7895 · hoy")).toBeInTheDocument();
    expect(screen.getByText("PMA-7056 · hace 35 d")).toBeInTheDocument();
    expect(screen.queryByText(/PMA-7550/)).toBeNull();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });
});

describe("garajes", () => {
  it("sin combo de zonal en la fila y una sola acción de baja", () => {
    render(<TablaGarajes {...propsTabla} hoy="2026-10-14" garajes={[garaje()]} />);

    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Dar de baja Garaje Eloy Alfaro" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Quitar autorización/ })).toBeNull();
    expect(screen.queryByTitle("Más acciones de Garaje Eloy Alfaro")).toBeNull();
  });

  it("dar de baja un garaje pide confirmación con su efecto y usa su propia ruta", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.darDeBajaUbicacion).mockResolvedValue(garaje({ activo: false, vigente: false }));
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Dar de baja Garaje Eloy Alfaro" }));
    expect(
      screen.getByText(
        "Ya no podrá elegirse como destino de la flota al terminar la jornada. Su historial se conserva y puede reactivarlo después.",
      ),
    ).toBeInTheDocument();
    await usuario.click(confirmarBaja());
    expect(FlotaService.darDeBajaUbicacion).toHaveBeenCalledWith(2);
    expect(FlotaService.actualizarUbicacion).not.toHaveBeenCalled();
  });
});

describe("cajones", () => {
  it("una placa repetida (con o sin guion) bloquea el alta y lo dice en vivo", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "Nuevo vehículo" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo vehículo" });
    await usuario.type(within(cajon).getByLabelText(/Placa/), "pma-7056");
    expect(within(cajon).getByText("Ya existe un vehículo con esa placa.")).toBeInTheDocument();

    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));
    expect(FlotaService.crearVehiculo).not.toHaveBeenCalled();
  });

  it("una placa guardada sin guion se muestra normalizada y se guarda normalizada, sin exigir el formato", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.actualizarVehiculo).mockResolvedValue(FLOTA[1]);
    montar();
    await screen.findByText("PMA-7056");

    await usuario.click(within(filaCon("PMA-7056")).getByRole("button", { name: "Editar PMA-7056" }));
    const cajon = screen.getByRole("dialog", { name: "Editar vehículo" });
    await usuario.type(within(cajon).getByLabelText("Descripción"), " gris");
    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));

    expect(FlotaService.actualizarVehiculo).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ placa: "PMA-7056", descripcion: "Auto gris" }),
    );
    expect(await screen.findByText("El vehículo PMA-7056 quedó guardado")).toBeInTheDocument();
  });

  it("una cédula repetida bloquea el alta del conductor", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    await usuario.click(screen.getByRole("button", { name: "Nuevo conductor" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo conductor" });
    // Desde el 2026-12-01 el alta empieza en Auth; aquí, el registro manual.
    await usuario.click(within(cajon).getByRole("button", { name: "¿No aparece? Registro manual" }));
    await usuario.type(within(cajon).getByLabelText(/Cédula/), "1712345678");
    await usuario.type(within(cajon).getByLabelText(/Apellidos y nombres/), "otro");
    expect(within(cajon).getByText(/Ya existe un conductor con esa cédula: QUISHPE JORGE/)).toBeInTheDocument();
    expect(within(cajon).getByLabelText(/Apellidos y nombres/)).toHaveValue("OTRO");

    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));
    expect(FlotaService.crearConductor).not.toHaveBeenCalled();
  });

  /*
    «NUEVO CONDUCTOR» DESDE AUTH CENTRAL (2026-12-01, plan `PLAN-conductor-desde-auth.md`).
  */
  it("buscar y elegir una persona de Auth precarga la cédula y el nombre bloqueados, y el teléfono de Personal", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.crearConductor).mockResolvedValue({ id: 40, nombreCompleto: "AGUIAR VELA LUIS FABIAN" } as never);
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    await usuario.click(screen.getByRole("button", { name: "Nuevo conductor" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo conductor" });
    expect(within(cajon).getByText("Buscar persona")).toBeInTheDocument();
    // Arranca en la Dirección Administrativa Financiera: la de Inspección no se ve.
    expect(await within(cajon).findByText("AGUIAR VELA LUIS FABIAN")).toBeInTheDocument();
    expect(within(cajon).queryByText("ABAD MOLINA VERONICA GABRIELA")).toBeNull();
    expect(within(cajon).getByRole("button", { name: "Continuar →" })).toHaveAttribute("aria-disabled", "true");

    await usuario.click(within(cajon).getByRole("button", { name: /AGUIAR VELA LUIS FABIAN/ }));
    await usuario.click(within(cajon).getByRole("button", { name: "Continuar →" }));

    const persona = cajon.querySelector("[data-persona-auth]") as HTMLElement;
    expect(persona).toHaveTextContent("Desde Auth central");
    expect(within(cajon).getByLabelText(/Cédula/)).toHaveValue("1713277414");
    expect(within(cajon).getByLabelText(/Cédula/)).toBeDisabled();
    expect(within(cajon).getByLabelText(/Apellidos y nombres/)).toHaveValue("AGUIAR VELA LUIS FABIAN");
    expect(within(cajon).getByLabelText(/Apellidos y nombres/)).toBeDisabled();
    expect(within(cajon).getByLabelText(/Teléfono/)).toHaveValue("0998877665");

    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(FlotaService.crearConductor).toHaveBeenCalled());
    expect(vi.mocked(FlotaService.crearConductor).mock.calls[0][0]).toMatchObject({
      cedula: "1713277414",
      nombreCompleto: "AGUIAR VELA LUIS FABIAN",
      authId: 502,
    });
  });

  it("quienes ya son conductores no se ven por omisión y, mostrados, no se pueden elegir", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    await usuario.click(screen.getByRole("button", { name: "Nuevo conductor" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo conductor" });
    await within(cajon).findByText("AGUIAR VELA LUIS FABIAN");
    expect(within(cajon).queryByText("QUISHPE JORGE")).toBeNull();
    expect(cajon).toHaveTextContent("1 ya son conductores (ocultos)");

    await usuario.click(within(cajon).getByRole("checkbox", { name: "Mostrar quienes ya son conductores" }));
    const yaEs = within(cajon).getByRole("button", { name: /QUISHPE JORGE/ });
    expect(yaEs).toBeDisabled();
    expect(yaEs).toHaveTextContent("Ya es conductor");
  });

  it("«Registro manual» deja escribir cédula y nombre, con el aviso, y «← Volver» regresa al paso 1", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    await usuario.click(screen.getByRole("button", { name: "Nuevo conductor" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo conductor" });
    await usuario.click(within(cajon).getByRole("button", { name: "¿No aparece? Registro manual" }));

    expect(cajon.querySelector("[data-registro-manual]")).toHaveTextContent(
      "Registro manual: esta persona no se encontró en Auth central.",
    );
    expect(within(cajon).getByLabelText(/Cédula/)).not.toBeDisabled();
    await usuario.type(within(cajon).getByLabelText(/Cédula/), "1799999999");
    await usuario.type(within(cajon).getByLabelText(/Apellidos y nombres/), "nuevo conductor");
    expect(within(cajon).getByLabelText(/Apellidos y nombres/)).toHaveValue("NUEVO CONDUCTOR");

    await usuario.click(within(cajon).getByRole("button", { name: "← Volver" }));
    expect(within(cajon).getByRole("searchbox", { name: "Buscar en el directorio de Auth" })).toBeInTheDocument();
  });

  it("los errores aparecen solo después de intentar guardar, y el pie dice qué falta", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Nuevo garaje" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo garaje autorizado" });
    expect(within(cajon).getByText("1 campo por completar")).toBeInTheDocument();
    expect(within(cajon).queryByText("Indique el nombre del garaje.")).toBeNull();

    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));
    expect(within(cajon).getByText("Indique el nombre del garaje.")).toBeInTheDocument();
    expect(within(cajon).getByText("Falta: nombre")).toBeInTheDocument();
    expect(FlotaService.crearUbicacion).not.toHaveBeenCalled();
  });

  it("cerrar con cambios pregunta antes de descartar", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Nuevo garaje" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo garaje autorizado" });
    await usuario.type(within(cajon).getByLabelText(/Nombre del garaje/), "Quitumbe");
    await usuario.click(within(cajon).getByRole("button", { name: "Cancelar" }));

    expect(screen.getByText("¿Descartar cambios?")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Nuevo garaje autorizado" })).toBeNull());
  });
});

describe("constructor del patrón", () => {
  it("agrega, borra la última y limpia", async () => {
    const usuario = userEvent.setup();
    const onCambiar = vi.fn();
    const { rerender } = render(
      <ConstructorPatron
        id="patron"
        patron="DD"
        onCambiar={onCambiar}
      />,
    );

    await usuario.click(screen.getByRole("button", { name: "Agregar Noche" }));
    expect(onCambiar).toHaveBeenLastCalledWith("DDN");
    await usuario.click(screen.getByRole("button", { name: "Borrar la última letra" }));
    expect(onCambiar).toHaveBeenLastCalledWith("D");
    await usuario.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(onCambiar).toHaveBeenLastCalledWith("");
    expect(screen.getByText("Se repite: Día → Día.")).toBeInTheDocument();

    rerender(
      <ConstructorPatron
        id="patron"
        patron="DDDDDDDDDDDDDD"
        onCambiar={onCambiar}
      />,
    );
    // Lleno (14): el botón del DS se apaga con `aria-disabled` y el clic no agrega nada.
    const agregarDia = screen.getByRole("button", { name: "Agregar Día" });
    expect(agregarDia).toHaveAttribute("aria-disabled", "true");
    onCambiar.mockClear();
    await usuario.click(agregarDia);
    expect(onCambiar).not.toHaveBeenCalled();
  });
});

describe("baja y reactivación", () => {
  it("la baja de un vehículo se confirma y nombra a quienes quedan sin vehículo (D3)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.impactoBaja).mockResolvedValue({
      asignacionesVigentes: 0,
      primeraAsignacion: null,
      conductoresHabituales: [{ id: 10, nombreCompleto: "ESCALERAS KEVIN ANDRES" }],
    });
    vi.mocked(FlotaService.desactivarVehiculo).mockResolvedValue({
      registro: vehiculo({ activo: false }),
      operativosHistoricos: 4,
      mensaje: "El vehículo de placa PBA-1235 dejó de ofrecerse en la asignación de transporte.",
      conductoresSinVehiculo: [{ id: 10, nombreCompleto: "ESCALERAS KEVIN ANDRES" }],
    });
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "Dar de baja PBA-1235" }));

    expect(FlotaService.impactoBaja).toHaveBeenCalledWith("vehiculos", 1);
    const modal = await screen.findByRole("alertdialog", { name: "¿Dar de baja PBA-1235?" });
    expect(modal).toHaveTextContent(
      "Dejará de ofrecerse en la asignación de transporte. Su historial se conserva y puede reactivarlo después. Quedarán sin vehículo habitual: ESCALERAS KEVIN ANDRES.",
    );
    await usuario.click(confirmarBaja());
    expect(FlotaService.desactivarVehiculo).toHaveBeenCalledWith(1);
    expect(await screen.findByText("PBA-1235 dado de baja")).toBeInTheDocument();
    expect(screen.getByText("Quedaron sin vehículo habitual: ESCALERAS KEVIN ANDRES.")).toBeInTheDocument();
  });

  it("la baja ya no se bloquea antes de preguntar: se confirma y decide el servidor (D2)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.desactivarConductor).mockResolvedValue({
      registro: { id: 10, activo: false },
      operativosHistoricos: 2,
      mensaje: "ESCALERAS KEVIN ANDRES dejó de ofrecerse a la DAF.",
    });
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    await usuario.click(screen.getByRole("button", { name: "Dar de baja ESCALERAS KEVIN ANDRES" }));

    // Del conductor no se pregunta nada antes: el modal es la confirmación de peligro.
    expect(FlotaService.impactoBaja).not.toHaveBeenCalled();
    expect(
      await screen.findByRole("alertdialog", { name: "¿Dar de baja ESCALERAS KEVIN ANDRES?" }),
    ).toHaveTextContent("Dejará de ofrecerse a la DAF. Su historial se conserva y puede reactivarlo después.");
    await usuario.click(confirmarBaja());
    expect(FlotaService.desactivarConductor).toHaveBeenCalledWith(10);
  });

  it("[Deshacer] del aviso reactiva lo que se acaba de dar de baja", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.impactoBaja).mockResolvedValue({
      asignacionesVigentes: 0,
      primeraAsignacion: null,
      conductoresHabituales: [],
    });
    vi.mocked(FlotaService.desactivarVehiculo).mockResolvedValue({
      registro: vehiculo({ id: 2, placa: "PMA-7056", activo: false }),
      operativosHistoricos: 0,
      mensaje: "El vehículo de placa PMA-7056 dejó de ofrecerse en la asignación de transporte.",
      conductoresSinVehiculo: [],
    });
    vi.mocked(FlotaService.reactivarVehiculo).mockResolvedValue(FLOTA[1]);
    montar();
    await screen.findByText("PMA-7056");

    // Tras la baja, con el filtro «Activos» la fila sale y el paginador baja.
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(
      FLOTA.map((uno) => (uno.id === 2 ? { ...uno, activo: false } : uno)),
    );
    await usuario.click(screen.getByRole("button", { name: "Dar de baja PMA-7056" }));
    await screen.findByRole("alertdialog");
    await usuario.click(confirmarBaja());
    expect(await screen.findByText("PMA-7056 dado de baja")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("PMA-7056", { selector: "td span" })).toBeNull());
    expect(await textoPaginador()).toBe("Mostrando 1–1 de 1");

    await usuario.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(FlotaService.reactivarVehiculo).toHaveBeenCalledWith(2);
  });

  it("si el servidor la rechaza al confirmar (409), su mensaje se muestra tal cual", async () => {
    const usuario = userEvent.setup();
    const delServidor = "QUISHPE JORGE tiene transporte asignado el 15/10/2026 a las 07H30 (operativo X).";
    vi.mocked(FlotaService.impactoBaja).mockResolvedValue({
      asignacionesVigentes: 0,
      primeraAsignacion: null,
      conductoresHabituales: [],
    });
    vi.mocked(FlotaService.desactivarConductor).mockRejectedValue({
      status: 409,
      originalError: {
        response: { data: { codigo: "RECURSO_CON_ASIGNACION", mensaje: delServidor } },
      },
    });
    montar("/?tab=conductores");
    await screen.findByText("QUISHPE JORGE");

    await usuario.click(screen.getByRole("button", { name: "Dar de baja QUISHPE JORGE" }));
    await screen.findByRole("alertdialog");
    await usuario.click(confirmarBaja());

    // El MISMO modal pasa a error, con el motivo del servidor tal cual.
    expect(await screen.findByText(delServidor)).toBeInTheDocument();
    expect(screen.getByRole("alertdialog", { name: "No se pudo dar de baja" })).toBeInTheDocument();
  });

  it("un dado de baja se reactiva con su botón, sin confirmación", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.reactivarVehiculo).mockResolvedValue(FLOTA[2]);
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "De baja" }));
    await usuario.click(screen.getByRole("button", { name: "Reactivar ABM-999" }));

    expect(FlotaService.reactivarVehiculo).toHaveBeenCalledWith(3);
    expect(await screen.findByText("ABM-999 quedó reactivado")).toBeInTheDocument();
  });
});

describe("documentos sin fechas (A5 → 2026-11-24)", () => {
  it("«Sin fechas de documentos» es su propia tarjeta, naranja, y «Por vencer» no la cuenta", async () => {
    vi.mocked(FlotaService.resumen).mockResolvedValue({
      ...RESUMEN,
      vehiculos: { ...RESUMEN.vehiculos, documentosPorVencer: 0, sinFechas: 3 },
      conductores: { ...RESUMEN.conductores, licenciasPorVencer: 0, licenciasSinFecha: 0 },
    });
    montar();
    const sinFechas = await screen.findByRole("button", {
      name: "Completar fechas. Sin fechas de documentos: 3. 3 vehículos · 0 licencias. Requiere atención",
    });
    expect(sinFechas).toHaveAttribute("data-atencion", "fuerte");
    const porVencer = screen.getByRole("button", { name: /^Ver por vencer\. Documentos por vencer: 0\./ });
    expect(porVencer).toHaveAttribute("data-atencion", "ninguna");
  });

  it("el clic de «Sin fechas» deja solo los vehículos sin fechas; el chip queda puesto", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([
      ...FLOTA,
      vehiculo({
        id: 4,
        placa: "GYE-233",
        matriculaVencimiento: null,
        soatVencimiento: null,
        documentos: { estado: "SIN_FECHAS", documento: null, vence: null, dias: null },
      }),
    ]);
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: /^Completar fechas\. Sin fechas de documentos/ }));
    expect(screen.getByRole("button", { name: "Quitar el filtro «Sin fechas»: 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("GYE-233")).toBeInTheDocument();
    expect(screen.queryByText("PBA-1235")).toBeNull();
    expect(screen.queryByText("PMA-7056")).toBeNull();
  });

  it("sin fechas, la celda dice «—» y no hay distintivo «Sin fechas» por fila", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        vehiculos={[
          vehiculo({
            matriculaVencimiento: null,
            soatVencimiento: null,
            documentos: { estado: "SIN_FECHAS", documento: null, vence: null, dias: null },
          }),
        ]}
      />,
    );
    expect(screen.queryByText("Sin fechas")).toBeNull();
    expect(within(filaCon("PBA-1235")).getAllByRole("cell")[4]).toHaveTextContent(/^—$/);
  });

  it("el banner solo dice los sin fechas: «sin conductor habitual» ya no es un problema (2026-12-02)", async () => {
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([
      ...FLOTA,
      vehiculo({
        id: 4,
        placa: "GYE-233",
        documentos: { estado: "INCOMPLETO", documento: "SOAT", vence: null, dias: null },
      }),
    ]);
    montar();
    await screen.findByText("PBA-1235");
    const banner = screen.getByText(/de matrícula y SOAT/);
    expect(banner).toHaveTextContent("1 vehículo sin fechas de matrícula y SOAT. Use el filtro naranja para verlos.");
    expect(banner).not.toHaveTextContent("sin conductor habitual");
    expect(screen.queryByRole("button", { name: /^Filtrar «Sin conductor»/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Filtrar «Sin fechas»: 1" })).toBeInTheDocument();
  });
});

describe("descripción y placa en la tabla", () => {
  it("«Vehículo» lleva tipo, marca, modelo y año (o la descripción); «Asientos», el número", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        vehiculos={[
          vehiculo({ id: 1, placa: "PMA3370", tipo: "Camioneta", descripcion: "Camioneta", asientos: 2 }),
          vehiculo({ id: 2, placa: "PMA-7056", tipo: "Camioneta", descripcion: "doble cabina blanca" }),
          vehiculo({ id: 3, placa: "PMA-7057", tipo: null, descripcion: null, asientos: null }),
          vehiculo({ id: 4, placa: "PMA-7058", tipo: "Camioneta", marca: "Toyota", modelo: "Hilux", anio: 2021 }),
        ]}
      />,
    );
    expect(titulosDeColumna()).toEqual([
      "Placa",
      "Vehículo",
      "Asientos",
      "Kilometraje",
      "Matrícula · SOAT",
      "Conductor habitual",
      "Hoy",
      "Acciones",
    ]);
    expect(within(filaCon("PMA-7058")).getByText("Camioneta Toyota Hilux 2021")).toBeInTheDocument();
    expect(within(filaCon("PMA-7058")).queryByText("Falta año")).toBeNull();
    expect(within(filaCon("PMA-3370")).getByText("Falta año")).toBeInTheDocument();
    // La descripción que repite el tipo no se repite; la real se suma.
    expect(within(filaCon("PMA-3370")).getByText("Camioneta")).toBeInTheDocument();
    expect(within(filaCon("PMA-3370")).getByText("2")).toBeInTheDocument();
    expect(within(filaCon("PMA-7056")).getByText("Camioneta · doble cabina blanca")).toBeInTheDocument();
    // Sin datos, «—» en descripción y asientos.
    expect(within(filaCon("PMA-7057")).getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("«Hoy»: Asignado azul, Disponible verde, En taller ámbar con su motivo y De baja con cuándo y quién", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        disponibilidad={
          new Map([
            [1, { vehiculoId: 1, placa: "PBA-1235", activo: true, disponibilidad: "DISPONIBLE", enTaller: null, paradas: [] }],
            [
              2,
              {
                vehiculoId: 2,
                placa: "PMA-7056",
                activo: true,
                disponibilidad: "EN_TALLER",
                enTaller: { hasta: "2026-10-22", motivo: "Cambio de frenos" },
                paradas: [],
              },
            ],
            [3, { vehiculoId: 3, placa: "ABM-999", activo: false, disponibilidad: "DE_BAJA", enTaller: null, paradas: [] }],
            [4, { vehiculoId: 4, placa: "PMA-7895", activo: true, disponibilidad: "ASIGNADO", enTaller: null, paradas: [] }],
          ] as const)
        }
        vehiculos={[
          vehiculo(),
          vehiculo({ id: 2, placa: "PMA-7056" }),
          vehiculo({ id: 4, placa: "PMA-7895" }),
          vehiculo({
            id: 3,
            placa: "ABM-999",
            activo: false,
            bajaEn: "2026-10-14T20:56:57.198Z",
            bajaPorNombre: "Ana Pérez",
          }),
        ]}
      />,
    );
    expect(within(filaCon("PBA-1235")).getByText("Disponible")).toHaveClass("badge-success");
    const taller = within(filaCon("PMA-7056")).getByText(/En taller hasta jue 22\/10/);
    expect(taller).toHaveClass("badge-warning");
    expect(taller).toHaveTextContent("Cambio de frenos");
    expect(within(filaCon("PMA-7895")).getByText("Asignado")).toHaveClass("badge-info");
    // «De baja» va en «Hoy» y dice cuándo y quién, también para el lector de pantalla.
    expect(within(filaCon("ABM-999")).getByText(/De baja/).closest("[tabindex]")).toHaveTextContent(
      "Dado de baja el 14/10/2026 por Ana Pérez",
    );
    // De baja: Editar y Reactivar; activo: Editar, Enviar a taller y Dar de baja.
    expect(screen.queryByRole("button", { name: "Enviar a taller ABM-999" })).toBeNull();
    expect(screen.getByRole("button", { name: "Enviar a taller PBA-1235" })).toBeInTheDocument();
  });

  it("sin el permiso de mantenimiento, «Enviar a taller» se ve apagado con su motivo", () => {
    render(
      <TablaVehiculos {...propsTabla} puedeProgramar={false} conductores={[]} vehiculos={[vehiculo()]} />,
    );
    expect(screen.getByRole("button", { name: "Enviar a taller PBA-1235" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("cajones (ajustes del 2026-10-15)", () => {
  it("el kilometraje sobre DAF_KM_MAXIMO bloquea con su mensaje", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "Nuevo vehículo" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo vehículo" });
    await usuario.type(within(cajon).getByLabelText(/Placa/), "gye233");
    await usuario.type(within(cajon).getByLabelText("Kilometraje"), "1000000");
    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));

    expect(within(cajon).getByText("Revise el kilometraje: parece demasiado alto.")).toBeInTheDocument();
    expect(FlotaService.crearVehiculo).not.toHaveBeenCalled();
  });

  it("el pie: gris antes de intentar, rojo con lo que falta después, verde cuando está listo", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Nuevo garaje" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo garaje autorizado" });
    expect(within(cajon).getByText("1 campo por completar")).toHaveClass("text-app-muted");
    expect(within(cajon).getByText("1 campo por completar")).not.toHaveClass("text-warning");

    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));
    expect(within(cajon).getByText("Falta: nombre")).toHaveClass("text-[var(--app-msg-error-fg)]");

    await usuario.type(within(cajon).getByLabelText(/Nombre del garaje/), "Quitumbe");
    expect(within(cajon).getByText("Listo para guardar")).toHaveClass("text-[var(--app-msg-exito-fg)]");
  });

  it("el nombre del garaje: sin «Se guarda en mayúsculas», y el repetido sin distinguir mayúsculas", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Nuevo garaje" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo garaje autorizado" });
    expect(within(cajon).queryByText("Se guarda en mayúsculas.")).toBeNull();
    expect(within(cajon).getByLabelText(/Nombre del garaje/)).toHaveAttribute("placeholder", "Eloy Alfaro");

    await usuario.type(within(cajon).getByLabelText(/Nombre del garaje/), "GARAJE ELOY ALFARO");
    expect(within(cajon).getByText("Ya existe un garaje con ese nombre.")).toBeInTheDocument();
  });
});

/** `n` vehículos activos al día, con placas AAA-101, AAA-102… */
const flotaDe = (n: number): Vehiculo[] =>
  Array.from({ length: n }, (_, i) =>
    vehiculo({
      id: 100 + i,
      placa: `AAA-${101 + i}`,
      descripcion: null,
      documentos: { estado: "AL_DIA", documento: null, vence: null, dias: null },
    }),
  );

/** El texto «Mostrando X–Y de Z» del paginador. */
const textoPaginador = async (): Promise<string> =>
  (await screen.findByText(/^Mostrando/)).textContent ?? "";

/** Sin la fila de títulos ni la de filtros (DS de Ejecución). */
const filasDeDatos = () => screen.getAllByRole("row").length - 2;

describe("paginado (A8)", () => {
  it("con 30 registros: 10 por página por omisión, «Mostrando 1–10 de 30» (2026-11-25)", async () => {
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(30));
    montar();
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 30");
    expect(filasDeDatos()).toBe(10);
    expect(screen.getByLabelText("Página")).toHaveValue(1);
    expect(Number(screen.getByLabelText("Página").getAttribute("max"))).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole("button", { name: "Página anterior" })).toHaveAttribute("aria-disabled", "true");
  });

  it("pasar de página la escribe en la URL y muestra el resto", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(30));
    montar();
    await textoPaginador();

    await usuario.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(await textoPaginador()).toBe("Mostrando 11–20 de 30");
    expect(filasDeDatos()).toBe(10);
    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent("page=2"));
  });

  it("con 23 y 25 filas por página cabe en una: paginador completo con los botones apagados", async () => {
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&size=25");
    expect(await textoPaginador()).toBe("Mostrando 1–23 de 23");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByLabelText("Página")).toHaveValue(1);
    expect(screen.getByLabelText("Filas por página")).toHaveValue("25");
  });

  it("19 vehículos con 10 por página: dos páginas, y la segunda dice «Mostrando 11–19 de 19»", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(19));
    montar("/?tab=vehiculos");
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 19");
    expect(Number(screen.getByLabelText("Página").getAttribute("max"))).toBeGreaterThanOrEqual(2);
    expect(Number(screen.getByLabelText("Página").getAttribute("max"))).toBeLessThan(3);

    await usuario.clear(screen.getByLabelText("Página"));
    await usuario.type(screen.getByLabelText("Página"), "2");
    expect(await textoPaginador()).toBe("Mostrando 11–19 de 19");
    expect(filasDeDatos()).toBe(9);
    expect(screen.getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
  });

  it("los contadores de pestañas, chips y tarjetas no cambian al pasar de página", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(19));
    montar("/?tab=vehiculos");
    await textoPaginador();
    const contadores = () => [
      screen.getByRole("tab", { name: /Vehículos/ }).textContent,
      ...within(screen.getByRole("group", { name: "Filtros de atención" }))
        .getAllByRole("button")
        .map((chip) => chip.getAttribute("aria-label")),
      ...within(screen.getByRole("group", { name: "Indicadores de la flota" }))
        .getAllByRole("button")
        .map((tarjeta) => tarjeta.getAttribute("aria-label")),
    ];
    const antes = contadores();

    await usuario.clear(screen.getByLabelText("Página"));
    await usuario.type(screen.getByLabelText("Página"), "2");
    expect(await textoPaginador()).toBe("Mostrando 11–19 de 19");
    expect(contadores()).toEqual(antes);
  });

  it("con 23 y 10 por página: tres páginas y el selector 10 / 25 / 50", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&size=10");
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 23");
    expect(Number(screen.getByLabelText("Página").getAttribute("max"))).toBeGreaterThanOrEqual(3);

    await usuario.selectOptions(screen.getByLabelText("Filas por página"), "25");
    expect(await textoPaginador()).toBe("Mostrando 1–23 de 23");
    // 10 es el de omisión desde el 2026-11-25: 25 sí va en la URL.
    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent("size=25"));
  });

  it("sin registros no hay paginador: la tabla ya dice que está vacía", async () => {
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([]);
    montar();
    expect(await screen.findByText(/No hay ningún vehículo registrado/)).toBeInTheDocument();
    expect(screen.queryByText(/^Mostrando/)).toBeNull();
  });

  it("page y size se restauran desde la URL", async () => {
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&page=3&size=10");
    expect(await textoPaginador()).toBe("Mostrando 21–23 de 23");
    expect(screen.getByLabelText("Página")).toHaveValue(3);
  });

  it("buscar o cambiar el segmentado vuelve a la página 1", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&page=2&size=10");
    expect(await textoPaginador()).toBe("Mostrando 11–20 de 23");

    await usuario.type(screen.getByRole("searchbox", { name: /^Buscar/ }), "AAA");
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 23");
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("page="));

    await usuario.clear(screen.getByLabelText("Página"));
    await usuario.type(screen.getByLabelText("Página"), "2");
    expect(await textoPaginador()).toBe("Mostrando 11–20 de 23");
    await usuario.click(screen.getByRole("button", { name: "Todos" }));
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 23");
  });

  it("cambiar de pestaña vuelve a la página 1 (2026-11-25; antes cada pestaña recordaba la suya)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&page=2&size=10");
    expect(await textoPaginador()).toBe("Mostrando 11–20 de 23");

    await usuario.click(screen.getByRole("tab", { name: /Conductores/ }));
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("page="));
    await usuario.click(screen.getByRole("tab", { name: /Vehículos/ }));
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 23");
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("page="));
  });

  it("pulsar una tarjeta o un chip también vuelve a la página 1", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(flotaDe(23));
    montar("/?tab=vehiculos&page=3&size=10");
    expect(await textoPaginador()).toBe("Mostrando 21–23 de 23");

    await usuario.click(screen.getByRole("button", { name: /^Ver sin habitual\./ }));
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("page="));
  });

  it("dar de baja la única fila de la última página retrocede a la anterior", async () => {
    const usuario = userEvent.setup();
    const antes = flotaDe(11);
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValueOnce(antes);
    vi.mocked(FlotaService.impactoBaja).mockResolvedValue({
      asignacionesVigentes: 0,
      primeraAsignacion: null,
      conductoresHabituales: [],
    });
    vi.mocked(FlotaService.desactivarVehiculo).mockResolvedValue({
      registro: { ...antes[10], activo: false },
      operativosHistoricos: 0,
      mensaje: "El vehículo de placa AAA-111 dejó de ofrecerse en la asignación de transporte.",
      conductoresSinVehiculo: [],
    });
    montar("/?tab=vehiculos&page=2&size=10");
    expect(await textoPaginador()).toBe("Mostrando 11–11 de 11");

    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(
      antes.map((uno) => (uno.id === antes[10].id ? { ...uno, activo: false } : uno)),
    );
    await usuario.click(screen.getByRole("button", { name: "Dar de baja AAA-111" }));
    await screen.findByRole("alertdialog");
    await usuario.click(confirmarBaja());

    await waitFor(async () => expect(await textoPaginador()).toBe("Mostrando 1–10 de 10"));
    // La página corregida pasa al estado y de ahí a la URL.
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("page="));
  });

  it("al guardar desde el cajón se abre la página donde quedó la fila, resaltada", async () => {
    const usuario = userEvent.setup();
    const flota = flotaDe(15);
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValueOnce(flota);
    const nuevo = vehiculo({
      id: 999,
      placa: "ZZZ-999",
      descripcion: null,
      documentos: { estado: "AL_DIA", documento: null, vence: null, dias: null },
    });
    vi.mocked(FlotaService.crearVehiculo).mockResolvedValue(nuevo);
    montar("/?tab=vehiculos&size=10");
    expect(await textoPaginador()).toBe("Mostrando 1–10 de 15");

    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([...flota, nuevo]);
    await usuario.click(screen.getByRole("button", { name: "Nuevo vehículo" }));
    const cajon = screen.getByRole("dialog", { name: "Nuevo vehículo" });
    await usuario.type(within(cajon).getByLabelText(/Placa/), "zzz999");
    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));

    expect(FlotaService.crearVehiculo).toHaveBeenCalledWith(expect.objectContaining({ placa: "ZZZ-999" }));
    await waitFor(async () => expect(await textoPaginador()).toBe("Mostrando 11–16 de 16"));
    expect(filaCon("ZZZ-999")).toHaveAttribute("data-resaltado", "true");
  });
});

describe("URL sin ?fecha (A10)", () => {
  it("si llega `?fecha=` del menú de la DAF, se quita: esta pantalla no depende de la jornada", async () => {
    montar("/?fecha=2026-10-15&tab=vehiculos");
    await screen.findByText("PBA-1235");
    await waitFor(() => expect(screen.getByTestId("url")).not.toHaveTextContent("fecha="));
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos");
  });
});

describe("ajustes finales (2026-10-15)", () => {
  it("las tres tablas tienen el encabezado «Acciones» y botones visibles según el estado, sin «⋮»", () => {
    const { unmount } = render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        vehiculos={[vehiculo(), vehiculo({ id: 3, placa: "ABM-999", activo: false })]}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toHaveClass("text-right");
    expect(screen.getByRole("button", { name: "Editar PBA-1235" })).toBeInTheDocument();
    // Sacar de uso en soft de error (Design System de Ejecución, 2026-11-26).
    expect(screen.getByRole("button", { name: "Dar de baja PBA-1235" })).toHaveClass("ds-btn-soft-error");
    expect(screen.queryByRole("button", { name: "Reactivar PBA-1235" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reactivar ABM-999" })).toHaveClass("ds-btn-success");
    expect(screen.queryByRole("button", { name: "Dar de baja ABM-999" })).toBeNull();
    expect(screen.queryByTitle(/Más acciones/)).toBeNull();
    unmount();

    const conductores = render(<TablaConductores {...propsTabla} conductores={[conductor()]} />);
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dar de baja ESCALERAS KEVIN ANDRES" })).toBeInTheDocument();
    conductores.unmount();

    render(
      <TablaGarajes {...propsTabla} hoy="2026-10-14" garajes={[garaje({ activo: false, vigente: false })]} />,
    );
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reactivar Garaje Eloy Alfaro" })).toBeInTheDocument();
    expect(screen.queryByTitle(/Más acciones/)).toBeNull();
  });

  it("Dar de baja abre la confirmación; Reactivar no pregunta y avisa con el toast", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.impactoBaja).mockResolvedValue({
      asignacionesVigentes: 0,
      primeraAsignacion: null,
      conductoresHabituales: [],
    });
    vi.mocked(FlotaService.reactivarUbicacion).mockResolvedValue(GARAJES[1]);
    montar("/?tab=garajes");
    await screen.findByText("Garaje Eloy Alfaro");

    await usuario.click(screen.getByRole("button", { name: "Dar de baja Garaje Eloy Alfaro" }));
    expect(await screen.findByRole("alertdialog", { name: "¿Dar de baja Garaje Eloy Alfaro?" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    await usuario.click(screen.getByRole("button", { name: "De baja" }));
    await usuario.click(screen.getByRole("button", { name: "Reactivar Garaje Calderón" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(FlotaService.reactivarUbicacion).toHaveBeenCalledWith(3);
    expect(await screen.findByText("Garaje Calderón vuelve a estar vigente")).toBeInTheDocument();
  });

  it("conductores: orden de columnas, la cédula en «Identificación» y la licencia en su columna", () => {
    render(<TablaConductores {...propsTabla} conductores={[conductor()]} />);
    // 2026-12-02: sin «Teléfono» ni «Turno fijo», para dejar sitio a las acciones con texto.
    expect(titulosDeColumna()).toEqual([
      "Conductor",
      "Identificación",
      "Licencia",
      "Vehículo habitual",
      "Sector · turno",
      "Estado",
      "Acciones",
    ]);
    const celdas = within(filaCon("ESCALERAS KEVIN ANDRES")).getAllByRole("cell");
    expect(celdas[0]).not.toHaveTextContent("Licencia");
    expect(within(celdas[2]).getByText("Tipo C")).toBeInTheDocument();
    expect(celdas[0]).not.toHaveTextContent("C.I.");
    expect(within(celdas[1]).getByText("1720476900")).toHaveClass("app-id");
    // El teléfono, bajo la cédula.
    expect(within(celdas[1]).getByText("Tel. 0989801469")).toBeInTheDocument();
  });

  it("el teléfono y el turno fijo siguen en la fila: «Sin teléfono» en aviso y el patrón bajo el sector", () => {
    render(
      <TablaConductores
        {...propsTabla}
        conductores={[conductor({ telefono: null, patronRotacion: "DDL" })]}
        turnosBase={new Map([[10, "Día"]])}
      />,
    );
    const celdas = within(filaCon("ESCALERAS KEVIN ANDRES")).getAllByRole("cell");
    expect(within(celdas[1]).getByText("Sin teléfono")).toHaveClass("text-aviso-texto");
    expect(celdas[4]).toHaveTextContent("Turno base: Día · Turno fijo:");
    expect(within(celdas[4]).getByRole("img", { name: "Patrón: Día → Día → Libre" })).toBeInTheDocument();
  });

  it("«Sector · turno»: el turno base del conductor en lugar de la jornada, o «—»; «⚠ Sin jornada» se conserva", () => {
    render(
      <TablaConductores
        {...propsTabla}
        conductores={[conductor(), conductor({ id: 11, nombreCompleto: "SOSA JOSE", jornadaLaboralId: null })]}
        turnosBase={new Map([[10, "Día"]])}
      />,
    );
    const kevin = within(filaCon("ESCALERAS KEVIN ANDRES")).getAllByRole("cell")[4];
    expect(kevin).toHaveTextContent("Sur");
    expect(kevin).toHaveTextContent("Turno base: Día");
    const jose = within(filaCon("SOSA JOSE")).getAllByRole("cell")[4];
    expect(jose).toHaveTextContent("Turno base: —");
    expect(jose).toHaveTextContent("⚠ Sin jornada");
  });

  it("el buscador sigue encontrando por cédula", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");
    await usuario.type(screen.getByRole("searchbox", { name: /^Buscar/ }), "1712345");
    expect(screen.getByText("QUISHPE JORGE")).toBeInTheDocument();
    expect(screen.queryByText("ESCALERAS KEVIN ANDRES")).toBeNull();
  });

  // Design System de Ejecución (D4, 2026-11-26): « ‹ › » en un join soft, «Página [n] de N» y el tamaño.
  it("paginador del DS: apagados en la primera y la última página", () => {
    const { rerender } = render(
      <Pagination pagina={0} tamano={10} total={19} onPagina={vi.fn()} onTamano={vi.fn()} />,
    );
    const anterior = screen.getByRole("button", { name: "Página anterior" });
    expect(anterior).toHaveClass("join-item", "ds-btn-soft");
    expect(anterior).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Página siguiente" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByLabelText("Página")).toHaveValue(1);
    expect(screen.getByLabelText("Página")).toHaveAttribute("max", "2");
    expect(screen.getByLabelText("Filas por página")).toHaveValue("10");

    rerender(
      <Pagination pagina={1} tamano={10} total={19} onPagina={vi.fn()} onTamano={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Página anterior" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toHaveAttribute("aria-disabled", "true");
  });

  it("matrícula · SOAT: vencido en rojo y por vencer en ámbar; sin fechas o con una que falta, sin distintivo", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        vehiculos={[
          vehiculo({ id: 1, placa: "AAA-001", documentos: { estado: "SIN_FECHAS", documento: null, vence: null, dias: null } }),
          vehiculo({ id: 2, placa: "AAA-002", documentos: { estado: "INCOMPLETO", documento: "SOAT", vence: null, dias: null } }),
          vehiculo({ id: 3, placa: "AAA-003", documentos: { estado: "INCOMPLETO", documento: "MATRICULA", vence: null, dias: null } }),
          vehiculo({ id: 4, placa: "AAA-004", documentos: { estado: "VENCIDO", documento: "SOAT", vence: "2026-10-01", dias: -13 } }),
          vehiculo({ id: 5, placa: "AAA-005", documentos: { estado: "POR_VENCER", documento: "SOAT", vence: "2026-11-02", dias: 19 } }),
        ]}
      />,
    );
    for (const texto of ["Sin fechas", "Falta SOAT", "Falta matrícula"]) {
      expect(screen.queryByText(texto)).toBeNull();
    }
    expect(screen.getByText("SOAT vencido")).toHaveClass("badge-error");
    expect(screen.getByText("SOAT vence en 19 d")).toHaveClass("badge-warning");
    expect(screen.getByText("SOAT vence en 19 d")).not.toHaveClass("badge-soft");
  });

  it("«Revisar» sale del motivo del servidor, con su porqué; sin motivo, no (2026-11-24)", () => {
    render(
      <TablaVehiculos
        {...propsTabla}
        conductores={[]}
        vehiculos={[
          vehiculo({ id: 1, placa: "AAA-001", kilometraje: 900_000, revisionKm: null }),
          vehiculo({
            id: 2,
            placa: "AAA-002",
            kilometraje: 545555,
            revisionKm: { motivo: "UMBRAL_MANTENIMIENTO", umbral: 250_000 },
          }),
          vehiculo({
            id: 3,
            placa: "AAA-003",
            kilometraje: 1_000_000,
            revisionKm: { motivo: "SALTO_INUSUAL", salto: 900_000 },
          }),
        ]}
      />,
    );
    expect(within(filaCon("AAA-001")).queryByText("Revisar")).toBeNull();
    const umbral = within(filaCon("AAA-002")).getByText("Revisar");
    expect(umbral).toHaveClass("badge-warning");
    expect(umbral).toHaveTextContent("Supera el umbral de mantenimiento (250.000 km)");
    expect(within(filaCon("AAA-003")).getByText("Revisar")).toHaveTextContent(
      "Salto inusual: subió 900.000 km en la última edición, verifique el dato",
    );
  });

  it("subir el kilometraje más que el salto pide confirmación y la envía (D3)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.resumen).mockResolvedValue({ ...RESUMEN, kmSaltoConfirmar: 100_000 });
    vi.mocked(FlotaService.actualizarVehiculo).mockResolvedValue(FLOTA[0]);
    montar();
    await screen.findByText("PBA-1235");
    await waitFor(() => expect(FlotaService.resumen).toHaveBeenCalled());

    await usuario.click(within(filaCon("PBA-1235")).getByRole("button", { name: "Editar PBA-1235" }));
    const cajon = screen.getByRole("dialog", { name: "Editar vehículo" });
    const km = within(cajon).getByLabelText("Kilometraje");
    await usuario.clear(km);
    await usuario.type(km, "985000");
    expect(within(cajon).getByText(/Al guardar se le pedirá confirmar el dato/)).toBeInTheDocument();
    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));

    const modal = await screen.findByRole("alertdialog", { name: "¿Confirma el kilometraje?" });
    expect(FlotaService.actualizarVehiculo).not.toHaveBeenCalled();
    await usuario.click(within(modal).getByRole("button", { name: "Guardar igual" }));
    await waitFor(() =>
      expect(FlotaService.actualizarVehiculo).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ kilometraje: 985_000, confirmarSaltoKm: true }),
      ),
    );
  });

  it("una subida dentro del salto se guarda sin preguntar", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.actualizarVehiculo).mockResolvedValue(FLOTA[0]);
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(within(filaCon("PBA-1235")).getByRole("button", { name: "Editar PBA-1235" }));
    const cajon = screen.getByRole("dialog", { name: "Editar vehículo" });
    const km = within(cajon).getByLabelText("Kilometraje");
    await usuario.clear(km);
    await usuario.type(km, "90000");
    await usuario.click(within(cajon).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(FlotaService.actualizarVehiculo).toHaveBeenCalledWith(
        1,
        expect.not.objectContaining({ confirmarSaltoKm: true }),
      ),
    );
    expect(screen.queryByRole("alertdialog", { name: "¿Confirma el kilometraje?" })).toBeNull();
  });
});

/**
 * AUSENCIAS DE LOS CONDUCTORES (2026-10-16, plan «ausencias-conductores-flota»). Lo que se fija:
 * que la acción solo exista con `flota:ausencias`, que el distintivo diga en palabras si está
 * ausente o lo estará, que el registro envíe lo capturado, que los tramos que la ausencia NO retira
 * se avisen (A5), y que los rechazos del servidor queden en el cajón.
 */
describe("ausencias de los conductores", () => {
  it("el distintivo dice «Ausente» (en curso) o «Ausencia» (próxima), con las fechas", async () => {
    vi.mocked(FlotaService.ausenciasDeLaFlota).mockResolvedValue([
      { id: 1, conductorId: 10, estado: "VACACIONES", desde: "2000-01-01", hasta: "2099-12-31", momento: "EN_CURSO" },
      { id: 2, conductorId: 11, estado: "PERMISO", desde: "2099-01-01", hasta: "2099-01-05", momento: "PROXIMA" },
    ]);
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    expect(await within(filaCon("ESCALERAS KEVIN ANDRES")).findByText("Ausente 01/01–31/12")).toBeInTheDocument();
    expect(within(filaCon("QUISHPE JORGE")).getByText("Ausencia 01/01–05/01")).toBeInTheDocument();
    expect(FlotaService.ausenciasDeLaFlota).toHaveBeenCalledTimes(1);
  });

  it("sin el permiso `flota:ausencias` no se consultan las ausencias; «Turnos» sigue (2026-11-26)", async () => {
    const sinPermiso = permisosDeRoles(["ADMINISTRADOR_DAF"]).filter((p) => p !== "flota:ausencias");
    montar("/?tab=conductores", usuario(sinPermiso));
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    expect(screen.getByRole("button", { name: "Turnos de ESCALERAS KEVIN ANDRES" })).toBeInTheDocument();
    expect(FlotaService.ausenciasDeLaFlota).not.toHaveBeenCalled();
  });

  it("«Turnos» no cambia de página: abre el panel y pone ?turnos=ID; cerrarlo lo quita (2026-12-02)", async () => {
    const persona = userEvent.setup();
    montar("/?tab=conductores");
    await persona.click(await screen.findByRole("button", { name: "Turnos de ESCALERAS KEVIN ANDRES" }));

    const panel = await screen.findByRole("dialog", { name: "Escaleras Kevin Andres" });
    expect(within(panel).getByText("Turnos del conductor")).toBeInTheDocument();
    expect(screen.getByTestId("url")).toHaveTextContent("turnos=10");
    expect(screen.getByTestId("url")).not.toHaveTextContent("conductor=");
    expect(screen.queryByRole("dialog", { name: "Ausencias" })).not.toBeInTheDocument();

    // El aspa también se llama «Cerrar»: el del pie es el último.
    await persona.click(within(panel).getAllByRole("button", { name: "Cerrar" }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Escaleras Kevin Andres" })).toBeNull());
    expect(screen.getByTestId("url")).not.toHaveTextContent("turnos=");
  });

  it("?turnos=ID abre el panel al cargar y «Editar en Turnos del mes» navega", async () => {
    const persona = userEvent.setup();
    montar("/?tab=conductores&turnos=10");
    const panel = await screen.findByRole("dialog", { name: "Escaleras Kevin Andres" });
    await persona.click(within(panel).getByRole("button", { name: "Editar en Turnos del mes ↗" }));
    await waitFor(() => expect(screen.getByTestId("url")).toHaveTextContent("?conductor=10"));
  });

  it("registra con lo capturado, avisa los tramos que no retira y refresca el distintivo", async () => {
    const persona = userEvent.setup();
    vi.mocked(FlotaService.registrarAusenciaConductor).mockResolvedValue({
      id: 7,
      conductorId: 10,
      estado: "VACACIONES",
      desde: "2099-03-10",
      hasta: "2099-03-12",
      motivo: null,
      registradoPor: 1,
      momento: "PROXIMA",
      tramosAfectados: [
        { operativoId: 5, identificador: "OCF-001-10-MAR-2099", fecha: "2099-03-10", horaInicio: "08:00", horaFin: "08:30" },
      ],
    });
    const onCambio = vi.fn();
    // 2026-11-26 (D2): el cajón se abre desde Turnos de conductores; se prueba solo.
    render(<PanelAusenciasConductor conductor={conductor()} hoy="2026-11-26" onCambio={onCambio} onCerrar={vi.fn()} />);

    const cajon = await screen.findByRole("dialog", { name: "Ausencias" });
    expect(within(cajon).getByText("1720476900")).toBeInTheDocument();
    expect(FlotaService.ausenciasDeConductor).toHaveBeenCalledWith(10);

    const [desde, hasta] = within(cajon).getAllByLabelText(/^(Desde|Hasta)/);
    await persona.type(desde, "2099-03-10");
    await persona.type(hasta, "2099-03-12");
    await persona.click(within(cajon).getByRole("button", { name: "Registrar ausencia" }));

    await waitFor(() =>
      expect(FlotaService.registrarAusenciaConductor).toHaveBeenCalledWith(10, {
        estado: "VACACIONES",
        desde: "2099-03-10",
        hasta: "2099-03-12",
        motivo: undefined,
      }),
    );
    expect(
      await within(cajon).findByText(/Tiene un tramo asignado .*OCF-001-10-MAR-2099.*La ausencia no lo retira; reasígnelo en Planificar el día\./),
    ).toBeInTheDocument();
    // Tras registrar, la pantalla que lo abrió refresca lo suyo.
    await waitFor(() => expect(onCambio).toHaveBeenCalled());
  });

  it("un 409 de ausencia solapada queda en el cajón, tal cual", async () => {
    const persona = userEvent.setup();
    const delServidor = "El conductor ya tiene una ausencia registrada que se cruza con esas fechas.";
    vi.mocked(FlotaService.registrarAusenciaConductor).mockRejectedValue({
      status: 409,
      originalError: { response: { data: { codigo: "AUSENCIA_SOLAPADA", mensaje: delServidor } } },
    });
    render(<PanelAusenciasConductor conductor={conductor()} hoy="2026-11-26" onCambio={vi.fn()} onCerrar={vi.fn()} />);
    const cajon = await screen.findByRole("dialog", { name: "Ausencias" });

    const [desde, hasta] = within(cajon).getAllByLabelText(/^(Desde|Hasta)/);
    await persona.type(desde, "2099-03-10");
    await persona.type(hasta, "2099-03-12");
    await persona.click(within(cajon).getByRole("button", { name: "Registrar ausencia" }));

    expect(await within(cajon).findByText(delServidor)).toBeInTheDocument();
  });

  it("quitar una ausencia próxima la retira del conductor", async () => {
    const persona = userEvent.setup();
    vi.mocked(FlotaService.ausenciasDeConductor).mockResolvedValue([
      { id: 9, conductorId: 10, estado: "PERMISO", desde: "2099-01-01", hasta: "2099-01-05", motivo: null, registradoPor: 1, momento: "PROXIMA" },
    ]);
    vi.mocked(FlotaService.retirarAusenciaConductor).mockResolvedValue();
    render(<PanelAusenciasConductor conductor={conductor()} hoy="2026-11-26" onCambio={vi.fn()} onCerrar={vi.fn()} />);
    const cajon = await screen.findByRole("dialog", { name: "Ausencias" });

    await persona.click(await within(cajon).findByRole("button", { name: "Quitar" }));
    // DS de Ejecución: «Quitar» confirma con el mensaje estándar (`mensaje.confirmar`).
    await persona.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Sí, quitar" }));

    await waitFor(() => expect(FlotaService.retirarAusenciaConductor).toHaveBeenCalledWith(10, 9));
  });
});

describe("pestañas, indicadores y mantenimiento en Vehículos (2026-10-20)", () => {
  const DIA = (fecha: string) => ({
    fecha,
    hasta: fecha,
    vehiculos: [
      { vehiculoId: 1, placa: "PBA-1235", activo: true, disponibilidad: "DISPONIBLE" as const, enTaller: null, paradas: [] },
      {
        vehiculoId: 2,
        placa: "PMA7056",
        activo: true,
        disponibilidad: "EN_TALLER" as const,
        enTaller: { hasta: "2099-10-23", motivo: "Cambio de frenos" },
        paradas: [
          {
            id: 70,
            desde: fecha,
            hasta: "2099-10-23",
            motivo: "Cambio de frenos",
            estado: "EN_TALLER" as const,
            taller: null,
            hora: null,
          },
        ],
      },
      { vehiculoId: 3, placa: "ABM-999", activo: false, disponibilidad: "DE_BAJA" as const, enTaller: null, paradas: [] },
    ],
  });

  it("orden Conductores · Vehículos · Garajes, y Conductores por omisión", async () => {
    montar("/");
    const pestanas = await screen.findAllByRole("tab");
    expect(pestanas.map((una) => una.textContent?.replace(/\d+.*$/, "").trim())).toEqual([
      "Conductores",
      "Vehículos",
      "Garajes autorizados",
    ]);
    expect(screen.getByRole("tab", { name: /Conductores/ })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("ESCALERAS KEVIN ANDRES")).toBeInTheDocument();
  });

  it("seis indicadores en su orden; «En taller hoy» abre la Lista con el chip «Solo en taller ese día»", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.resumen).mockResolvedValue({
      ...RESUMEN,
      vehiculos: { ...RESUMEN.vehiculos, enTallerHoy: 1 },
    });
    vi.mocked(FlotaService.disponibilidad).mockImplementation((fecha: string) => Promise.resolve(DIA(fecha)));
    montar("/");
    await screen.findByText("ESCALERAS KEVIN ANDRES");

    const tarjetas = within(screen.getByRole("group", { name: "Indicadores de la flota" })).getAllByRole("button");
    expect(tarjetas.map((una) => una.getAttribute("aria-label")?.replace(/^[^.]+\. /, "").split(":")[0])).toEqual([
      "Conductores activos",
      "Vehículos activos",
      "En taller hoy",
      "Documentos por vencer",
      "Sin fechas de documentos",
      "Sin conductor habitual",
    ]);
    const enTaller = screen.getByRole("button", { name: /^Ver en taller\. En taller hoy: 1..*Requiere atención$/ });

    await usuario.click(enTaller);
    expect(screen.getByTestId("url")).toHaveTextContent("tab=vehiculos&filtro=en-taller");
    expect(screen.getByRole("button", { name: /^Quitar el filtro «En taller hoy»/ })).toBeInTheDocument();
    expect(await screen.findByText("PMA-7056")).toBeInTheDocument();
    expect(screen.queryByText("PBA-1235")).toBeNull();
  });

  it("«Disponibilidad del» pide la disponibilidad de esa fecha", async () => {
    montar();
    await screen.findByText("PBA-1235");

    fireEvent.change(screen.getByLabelText("Disponibilidad del"), { target: { value: "2026-10-23" } });
    await waitFor(() => expect(FlotaService.disponibilidad).toHaveBeenCalledWith("2026-10-23"));
  });

  it("el KPI «En taller» cuenta con la fecha de «Disponibilidad del», como la columna «Hoy» (2026-12-03)", async () => {
    montar();
    await screen.findByText("PBA-1235");

    fireEvent.change(screen.getByLabelText("Disponibilidad del"), { target: { value: "2026-10-23" } });
    await waitFor(() => expect(FlotaService.resumen).toHaveBeenCalledWith("2026-10-23"));
    expect(screen.getByRole("button", { name: /^Ver en taller\. En taller el 23\/10/ })).toBeInTheDocument();
  });

  it("el calendario semanal: barra con el motivo, día elegido resaltado, semanas ‹ › y el vacío", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.disponibilidad).mockImplementation((fecha: string) => Promise.resolve(DIA(fecha)));
    montar("/?tab=vehiculos&vista=calendario");

    const calendario = await screen.findByRole("table", { name: "Paradas de taller de la semana" });
    expect(within(calendario).getByText("Cambio de frenos")).toHaveClass("break-words");
    // Solo los activos con paradas: ni PBA-1235 (sin paradas) ni la de baja.
    expect(within(calendario).queryByText("PBA-1235")).toBeNull();
    expect(within(calendario).getByText("PMA-7056")).toBeInTheDocument();
    // El día elegido es el primero de la semana y se marca.
    const cabeceras = within(calendario).getAllByRole("columnheader");
    expect(cabeceras[1]).toHaveAttribute("aria-current", "date");
    expect(cabeceras[1]).toHaveClass("bg-primary/5");
    // Sin paginador en el calendario.
    expect(screen.queryByText(/^Mostrando/)).toBeNull();

    const llamadas = vi.mocked(FlotaService.disponibilidad).mock.calls.length;
    await usuario.click(screen.getByRole("button", { name: "Semana siguiente" }));
    await waitFor(() => expect(vi.mocked(FlotaService.disponibilidad).mock.calls.length).toBeGreaterThan(llamadas));
    // La semana siguiente ya no incluye el día elegido.
    const despues = within(screen.getByRole("table", { name: "Paradas de taller de la semana" }));
    expect(despues.getAllByRole("columnheader").some((una) => una.getAttribute("aria-current"))).toBe(false);

    vi.mocked(FlotaService.disponibilidad).mockResolvedValue({ fecha: "2026-10-20", hasta: "2026-10-26", vehiculos: [] });
    await usuario.click(screen.getByRole("button", { name: "Hoy" }));
    await usuario.click(screen.getByRole("button", { name: "Semana anterior" }));
    expect(await screen.findByText("Ningún vehículo en taller esta semana.")).toBeInTheDocument();
  });

  it("el calendario respeta el buscador", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.disponibilidad).mockImplementation((fecha: string) => Promise.resolve(DIA(fecha)));
    montar("/?tab=vehiculos&vista=calendario");
    await screen.findByText("Cambio de frenos");

    await usuario.type(screen.getByRole("searchbox", { name: /^Buscar/ }), "PBA");
    expect(await screen.findByText("Ningún vehículo en taller esta semana.")).toBeInTheDocument();
  });

  it("[Lista | Calendario semanal] escribe la vista en la URL", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "Calendario semanal" }));
    expect(screen.getByTestId("url")).toHaveTextContent("vista=calendario");
    await usuario.click(screen.getByRole("button", { name: "Lista" }));
    expect(screen.getByTestId("url")).not.toHaveTextContent("vista=");
  });

  it("«Enviar a taller» de la fila abre el cajón de mantenimiento con la placa", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    await usuario.click(screen.getByRole("button", { name: "Enviar a taller PBA-1235" }));
    const cajon = await screen.findByRole("dialog", { name: "Programar mantenimiento" });
    expect(cajon).toHaveTextContent("PBA-1235 · Camioneta");
  });
});

describe("plantilla visual (2026-10-24)", () => {
  /** La cabecera azul de `PanelTabla` que contiene a un elemento. */
  const cabeceraDe = (elemento: HTMLElement) => elemento.closest(".app-section-header");

  it("las pestañas van en la cabecera azul, con su número (2026-11-24), y «Nuevo …» en las acciones del encabezado", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText("PBA-1235");

    const pestanas = screen.getByRole("tablist", { name: "Maestro" });
    const cabecera = cabeceraDe(pestanas);
    expect(cabecera).not.toBeNull();
    expect(within(pestanas).getAllByRole("tab").map((una) => una.textContent)).toEqual([
      "Conductores2",
      "Vehículos2",
      "Garajes autorizados1",
    ]);
    expect(within(pestanas).getByLabelText("1 vigentes")).toBeInTheDocument();
    // DS de Ejecución (2026-11-26): el alta va en las acciones de `HeaderPage`, como la pantalla de ejemplo.
    expect(screen.getByRole("button", { name: "Nuevo vehículo" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("tab", { name: /^Conductores/ }));
    expect(screen.getByRole("button", { name: "Nuevo conductor" })).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: /^Garajes autorizados/ }));
    expect(screen.getByRole("button", { name: "Nuevo garaje" })).toBeInTheDocument();
  });

  it("sin el contador «X de Y» en la barra, y la ayuda de la pestaña como nota del pie", async () => {
    montar();
    await screen.findByText("PBA-1235");

    expect(screen.queryByText(/^\d+ de \d+$/)).toBeNull();
    const nota = screen.getByText(
      "Un vehículo sin conductor habitual no se propone automáticamente al planificar el día.",
    );
    expect(nota.closest("[data-nota-panel]")).not.toBeNull();
  });
});

describe("acciones con texto y «Eliminar» (2026-11-25, plan PLAN-flota-acciones-eliminar.md)", () => {
  it("las tres tablas: acciones cuadradas en el orden pedido y sus tonos del DS", async () => {
    montar("/?tab=vehiculos");
    await screen.findByText("PBA-1235");
    const fila = within(filaCon("PBA-1235"));
    expect(fila.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
      "Editar PBA-1235",
      "Enviar a taller PBA-1235",
      "Dar de baja PBA-1235",
      "Eliminar PBA-1235",
    ]);
    // Design System de Ejecución (2026-11-26): los tonos de Flota son los de todas las tablas.
    expect(fila.getByRole("button", { name: "Editar PBA-1235" })).toHaveClass("ds-btn-soft");
    expect(fila.getByRole("button", { name: "Dar de baja PBA-1235" })).toHaveClass("ds-btn-soft-error");
    expect(fila.getByRole("button", { name: "Eliminar PBA-1235" })).toHaveClass("ds-btn-soft-error");
  });

  it("Conductores dice «Turnos» y Garajes no tiene acción propia", async () => {
    const usuario = userEvent.setup();
    montar("/?tab=conductores");
    await screen.findByText("ESCALERAS KEVIN ANDRES");
    expect(
      within(filaCon("ESCALERAS KEVIN ANDRES"))
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual([
      "Editar ESCALERAS KEVIN ANDRES",
      "Turnos de ESCALERAS KEVIN ANDRES",
      "Dar de baja ESCALERAS KEVIN ANDRES",
      "Eliminar ESCALERAS KEVIN ANDRES",
    ]);

    await usuario.click(screen.getByRole("tab", { name: /Garajes/ }));
    await screen.findByText("Garaje Eloy Alfaro");
    expect(
      within(filaCon("Garaje Eloy Alfaro"))
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Editar Garaje Eloy Alfaro", "Dar de baja Garaje Eloy Alfaro", "Eliminar Garaje Eloy Alfaro"]);
  });

  it("con historial, «Eliminar» se ve apagado con el motivo y no abre el modal", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([
      vehiculo({ eliminable: false, motivoNoEliminable: "Tiene 3 traslados. Use «Dar de baja»." }),
    ]);
    montar("/?tab=vehiculos");
    const boton = await screen.findByRole("button", { name: "Eliminar PBA-1235" });
    expect(boton).toHaveAttribute("aria-disabled", "true");

    await usuario.hover(boton);
    // 2026-12-02: el motivo real del servidor, con «No se puede eliminar».
    expect(
      await screen.findByText("No se puede eliminar: tiene 3 traslados. Use «Dar de baja»."),
    ).toBeInTheDocument();
    await usuario.click(boton);
    expect(screen.queryByRole("dialog", { name: /Eliminar PBA-1235/ })).toBeNull();
  });

  it("sin historial: el botón rojo se habilita solo con la placa escrita; al eliminar, aviso y la tabla se relee", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValueOnce([
      vehiculo({ eliminable: true }),
      ...FLOTA.slice(1),
    ]);
    vi.mocked(FlotaService.eliminar).mockResolvedValue({ id: 1, nombre: "PBA-1235" });
    montar("/?tab=vehiculos");
    await usuario.click(await screen.findByRole("button", { name: "Eliminar PBA-1235" }));

    const modal = screen.getByRole("dialog", { name: "Eliminar PBA-1235" });
    expect(within(modal).getByText("ELIMINAR VEHÍCULO")).toBeInTheDocument();
    const confirmar = within(modal).getByRole("button", { name: "Eliminar" });
    const campo = within(modal).getByLabelText(/Escriba PBA-1235 para confirmar/);
    expect(confirmar).toHaveAttribute("aria-disabled", "true");

    await usuario.type(campo, "PBA-123");
    expect(confirmar).toHaveAttribute("aria-disabled", "true");
    await usuario.type(campo, "5");
    expect(confirmar).not.toHaveAttribute("aria-disabled", "true");

    // Tras borrar, el servidor ya no la trae: la fila y el contador de la pestaña se actualizan.
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue(FLOTA.slice(1));
    const resumenesAntes = vi.mocked(FlotaService.resumen).mock.calls.length;
    await usuario.click(confirmar);

    expect(FlotaService.eliminar).toHaveBeenCalledWith("vehiculo", vehiculo().id);
    await waitFor(() => expect(screen.queryByText("PBA-1235")).toBeNull());
    expect(screen.queryByRole("dialog", { name: "Eliminar PBA-1235" })).toBeNull();
    // Se relee el resumen: los contadores de las tarjetas.
    expect(vi.mocked(FlotaService.resumen).mock.calls.length).toBeGreaterThan(resumenesAntes);
  });

  it("la confirmación no distingue mayúsculas y normaliza la placa (D5)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarVehiculos).mockResolvedValue([vehiculo({ eliminable: true })]);
    montar("/?tab=vehiculos");
    await usuario.click(await screen.findByRole("button", { name: "Eliminar PBA-1235" }));
    const modal = screen.getByRole("dialog", { name: "Eliminar PBA-1235" });
    await usuario.type(within(modal).getByRole("textbox"), "pba1235");
    expect(within(modal).getByRole("button", { name: "Eliminar" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("un 409 del servidor (se asignó mientras tanto) queda en el mismo modal, tal cual", async () => {
    const usuario = userEvent.setup();
    const delServidor = "Tiene 1 traslado. Use «Dar de baja».";
    vi.mocked(FlotaService.listarConductores).mockResolvedValue([conductor({ eliminable: true })]);
    vi.mocked(FlotaService.eliminar).mockRejectedValue({
      status: 409,
      originalError: {
        response: { data: { codigo: "FLOTA_CON_HISTORIAL", mensaje: delServidor } },
      },
    });
    montar("/?tab=conductores");
    await usuario.click(
      await screen.findByRole("button", { name: "Eliminar ESCALERAS KEVIN ANDRES" }),
    );
    const modal = screen.getByRole("dialog", { name: "Eliminar ESCALERAS KEVIN ANDRES" });
    await usuario.type(within(modal).getByRole("textbox"), "escaleras kevin andres");
    await usuario.click(within(modal).getByRole("button", { name: "Eliminar" }));

    expect(await within(modal).findByText(delServidor)).toBeInTheDocument();
    expect(screen.getByText("ESCALERAS KEVIN ANDRES", { selector: "td *, td" })).toBeInTheDocument();
  });

  it("la dirección del garaje se muestra sin «, Quito», como en Traslados", () => {
    render(
      <TablaGarajes
        {...propsTabla}
        hoy="2026-11-25"
        garajes={[garaje({ direccion: "Alpallana y Francisco Flor, Quito" })]}
      />,
    );
    expect(screen.getByText("Alpallana y Francisco Flor")).toBeInTheDocument();
  });
});
