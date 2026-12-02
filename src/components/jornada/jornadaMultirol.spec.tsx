/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día · usuario multirol
 * Archivo: jornadaMultirol.spec.tsx
 * Responsabilidad: Fijar que, con varios roles que llenan, todo sigue al departamento elegido:
 *   pestañas, perfil, panel, barra, modal de envío y a quién se envía.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * Caso real: ldelaguerra llena Unidad de Operativos e Instrucción. Con el combo envió Operativos
 * creyendo que enviaba Instrucción; el perfil seguía diciendo Operativos.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import type {
  DepartamentoElegible,
  Jornada,
  SeccionJornada,
} from "../../interfaces/Jornada.ts";
import { AprobacionService } from "../../services/aprobacion.service.ts";
import { JornadaService } from "../../services/jornada.service.ts";

const sesion = vi.hoisted(() => ({
  user: {
    rolCodes: ["DMIP_OPERATIVOS", "DMIT_INSTRUCTOR"] as string[],
    apruebaDepartamentos: [] as string[],
    rolName: "De La Guerra Portugal Lider Franklin",
    displayName: "De La Guerra Portugal Lider Franklin",
    permisos: [] as string[],
  },
}));
vi.mock("../../hooks/useUser.ts", () => ({ useUser: () => ({ user: sesion.user }) }));
vi.mock("../../services/jornada.service.ts", () => ({
  JornadaService: { consultarJornada: vi.fn(), exportarJornada: vi.fn() },
}));
vi.mock("../../services/aprobacion.service.ts", () => ({
  AprobacionService: {
    ejecutar: vi.fn(),
    observar: vi.fn(),
    resolver: vi.fn(),
    historial: vi.fn().mockResolvedValue([]),
  },
}));
// RN-56 por jornada (2026-12-01): el registro de la fecha que se mira, abierto o cerrado.
vi.mock("../../hooks/useVentanaJornada.ts", async () => {
  const { usoDeJornadaDePrueba } = await import("../../pruebas/jornadaDePrueba.ts");
  return {
    useVentanaJornada: (fecha: string) => usoDeJornadaDePrueba(fecha, true),
  };
});
vi.mock("../cuadro/EditarOperativoDrawer.tsx", () => ({ default: () => null }));

const DMIT_APROBADORES = [
  "Salazar Villavicencio Daniela Shantale",
  "Aguilera Jarrin Rotsen Romina",
];

const DEPARTAMENTOS: DepartamentoElegible[] = [
  {
    departamento: "DMIP_OPERATIVOS",
    nombre: "DMIP · Unidad de Operativos",
    papel: "LLENA",
    conAprobador: true,
    estado: "EN_REVISION",
    aprobadores: ["Navarrete Jungal Franklin Fernando"],
    enviadoEn: "2026-11-18T21:09:00.000Z",
  },
  {
    departamento: "DMIT_INSTRUCTOR",
    nombre: "DMIT · Instrucción",
    papel: "LLENA",
    conAprobador: true,
    estado: "BORRADOR",
    aprobadores: DMIT_APROBADORES,
  },
];

const seccion = (
  numero: number,
  nombre: string,
  total: number,
  acceso: SeccionJornada["acceso"],
): SeccionJornada => ({
  numero,
  codigo: `F${numero}`,
  nombre,
  colorFondo: "#FFFFFF",
  colorAcento: "#000000",
  colorNombre: "blanco",
  responsable: "DMIT · Instrucción",
  acceso,
  puedeEditarPersonal: false,
  totalOperativos: total,
  filas: [],
  evidencia: null,
});

const vistaDmit: EstadoAprobacionVista = {
  departamento: "DMIT_INSTRUCTOR",
  departamentoNombre: "DMIT · Instrucción",
  estado: "BORRADOR",
  estadoNombre: "Borrador",
  aprobadores: DMIT_APROBADORES,
  aprobadoPor: null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo: null,
};

const jornadaDmit: Jornada = {
  cabecera: {
    ordenTrabajo: "AMC-2026-11-19",
    fecha: "2026-11-19",
    fechaNatural: "jueves 19 de noviembre de 2026",
    nroSemana: 47,
    anioSemana: 2026,
    estado: "BORRADOR",
    totalOperativos: 3,
    totalAlertas: 1,
    formulariosSinCarga: 0,
  },
  secciones: [
    seccion(4, "PATRULLA ECU DIURNA", 1, "APORTA"),
    seccion(7, "OPERATIVOS E INTERVENCIONES DMIT-DMIP", 2, "ESCRITURA"),
  ],
  aprobacion: vistaDmit,
  departamentos: DEPARTAMENTOS,
  departamento: "DMIT_INSTRUCTOR",
};

const montar = async (ruta = "/") => {
  vi.mocked(JornadaService.consultarJornada).mockResolvedValue(jornadaDmit);
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <JornadaDiaPage />
    </MemoryRouter>,
  );
  return screen.findByRole("tablist", { name: "Jornada de" });
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("Jornada multirol · todo sigue al departamento elegido", () => {
  it("las pestañas dicen el estado y a quién va cada jornada", async () => {
    const pestanas = await montar();

    const operativos = within(pestanas).getByRole("tab", {
      name: /DMIP · Unidad de Operativos/,
    });
    const instruccion = within(pestanas).getByRole("tab", { name: /DMIT · Instrucción/ });
    expect(operativos).toHaveTextContent("En revisión con Navarrete Jungal desde 4:09 PM");
    expect(instruccion).toHaveTextContent(
      "Se enviará a Salazar Villavicencio y Aguilera Jarrin · basta con que apruebe uno",
    );
    expect(instruccion).toHaveAttribute("aria-selected", "true");
  });

  it("el perfil, el panel y la barra dicen el departamento elegido, no el primer rol", async () => {
    await montar();

    expect(screen.getByText("Perfil: DMIT · Instrucción")).toBeInTheDocument();
    expect(screen.queryByText("Perfil: DMIP · Unidad de Operativos")).toBeNull();
    expect(screen.getByText("Jornada · DMIT · Instrucción")).toBeInTheDocument();
    expect(screen.getByText("3 operativos")).toBeInTheDocument();
    const barra = screen.getByRole("region", { name: "Aprobación de la jornada" });
    expect(barra).toHaveTextContent("DMIT · Instrucción · Complete los operativos");
  });

  it("cambiar de pestaña pide la jornada de ese departamento", async () => {
    const pestanas = await montar();

    fireEvent.click(
      within(pestanas).getByRole("tab", { name: /DMIP · Unidad de Operativos/ }),
    );

    await vi.waitFor(() =>
      expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
      ),
    );
  });

  it("?dpto= abre esa pestaña al cargar", async () => {
    await montar("/?fecha=2026-11-19&dpto=DMIT_INSTRUCTOR");

    expect(JornadaService.consultarJornada).toHaveBeenCalledWith(
      "2026-11-19",
      "DMIT_INSTRUCTOR",
    );
  });

  it("el modal de envío nombra el departamento, sus Aprobadores, el resumen y lo que NO se envía", async () => {
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue({
      ...vistaDmit,
      estado: "EN_REVISION",
    });
    await montar();
    const barra = screen.getByRole("region", { name: "Aprobación de la jornada" });

    fireEvent.click(within(barra).getByRole("button", { name: /Enviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: "Enviar la jornada de DMIT · Instrucción",
    });

    expect(within(modal).getByText("Salazar Villavicencio Daniela Shantale")).toBeInTheDocument();
    expect(within(modal).getByText("Aguilera Jarrin Rotsen Romina")).toBeInTheDocument();
    expect(within(modal).getByText(/Basta con que apruebe uno/)).toBeInTheDocument();
    // El conteo por formulario (sumaba los aportes) se retiró el 2026-11-19: cuenta la parte.
    expect(within(modal).queryByText(/Se envían/)).toBeNull();
    const noSeEnvia = within(modal).getByRole("region", { name: "No se envía" });
    expect(noSeEnvia).toHaveTextContent("DMIP · Unidad de Operativos");

    fireEvent.click(
      within(modal).getByRole("button", {
        name: "➤ Enviar a Salazar Villavicencio y Aguilera Jarrin",
      }),
    );
    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIT_INSTRUCTOR",
        "enviar",
        null,
      ),
    );
  });

  it("el modal sigue el estándar: antetítulo con la fecha y botón principal a la derecha", async () => {
    // Fecha fija: sin ella la página abre la jornada de mañana y la prueba dependía del día.
    await montar("/?fecha=2026-11-19");
    const barra = screen.getByRole("region", { name: "Aprobación de la jornada" });

    fireEvent.click(within(barra).getByRole("button", { name: /Enviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog", { name: "Enviar la jornada de DMIT · Instrucción" });

    expect(modal).toHaveAttribute("data-con-encabezado");
    expect(within(modal).getByText("Enviar a aprobación · 19/11/2026")).toBeInTheDocument();
    const botones = within(modal.querySelector("footer") as HTMLElement).getAllByRole("button");
    expect(botones.map((b) => b.textContent)).toEqual([
      "Cancelar",
      "➤ Enviar a Salazar Villavicencio y Aguilera Jarrin",
    ]);
  });

  it("con un solo departamento no hay pestañas", async () => {
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaDmit,
      departamentos: [DEPARTAMENTOS[1]],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });

    await screen.findByRole("region", { name: "Aprobación de la jornada" });
    expect(screen.queryByRole("tablist", { name: "Jornada de" })).toBeNull();
  });
});

/*
  AJUSTES DEL 2026-11-18 (segunda vuelta): el chip dice el estado del departamento elegido, un aporte
  vacío se dice en neutro, el modal advierte los formularios propios vacíos y «Asignar Aprobador»
  solo para quien administra Cuentas del cuadro.
*/
describe("Jornada multirol · estado, aportes vacíos y Aprobador", () => {
  const conSecciones = (secciones: SeccionJornada[], extra: Partial<Jornada> = {}): Jornada => ({
    ...jornadaDmit,
    secciones,
    ...extra,
  });

  it("la tarjeta de estado dice el del departamento, no el del cuadro ni el de otro departamento", async () => {
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaDmit,
      cabecera: { ...jornadaDmit.cabecera, estado: "APROBADO" },
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await screen.findByRole("tablist", { name: "Jornada de" });

    expect(screen.queryByText("Listo para aprobar")).toBeNull();
    const titulo = document.querySelector("[data-titulo-estado]");
    expect(titulo).toHaveTextContent("Borrador · sin enviar");
    // Operativos está «En revisión»: eso solo lo dice su pestaña, no la tarjeta.
    expect(titulo).not.toHaveTextContent("En revisión");
  });

  it("un aporte sin personal se dice en neutro; el rojo queda para los formularios propios", async () => {
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(
      conSecciones([
        {
          ...seccion(4, "PATRULLA ECU DIURNA", 0, "APORTA"),
          evidencia: {
            leyenda: "La información de este formulario no fue ingresada.",
            responsable: "DMIP · Unidad de Operativos",
            horaCierre: "16:55",
          },
        },
        seccion(7, "OPERATIVOS E INTERVENCIONES DMIT-DMIP", 2, "ESCRITURA"),
      ]),
    );
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await screen.findByRole("tablist", { name: "Jornada de" });

    const fila = document.querySelector("[data-aporte-sin-personal]");
    expect(fila).toHaveTextContent(
      "DMIT · Instrucción no aportó personal en este formulario.",
    );
    expect(fila).not.toHaveClass("bg-error-fondo");
    expect(screen.queryByText("La información de este formulario no fue ingresada.")).toBeNull();
    expect(screen.getByText(/1 aporte sin personal/)).toBeInTheDocument();
    expect(screen.queryByText(/formularios? propios? sin operativos/)).toBeNull();
  });

  it("el aviso superior separa los formularios propios vacíos de los aportes vacíos", async () => {
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(
      conSecciones([
        seccion(4, "PATRULLA ECU DIURNA", 0, "APORTA"),
        seccion(7, "OPERATIVOS E INTERVENCIONES DMIT-DMIP", 2, "ESCRITURA"),
        seccion(9, "OPERATIVO DE CONTROL AMC-CBQ", 0, "ESCRITURA"),
      ]),
    );
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await screen.findByRole("tablist", { name: "Jornada de" });

    expect(
      screen.getByText(/1 formulario propio sin operativos: 9\. OPERATIVO DE CONTROL AMC-CBQ/),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 aporte sin personal: 4\. PATRULLA ECU DIURNA/)).toBeInTheDocument();
  });

  it("el modal advierte los formularios propios sin operativos, sin bloquear el envío", async () => {
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue({ ...vistaDmit, estado: "EN_REVISION" });
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(
      conSecciones([
        seccion(4, "PATRULLA ECU DIURNA", 0, "APORTA"),
        seccion(7, "OPERATIVOS E INTERVENCIONES DMIT-DMIP", 2, "ESCRITURA"),
        seccion(9, "OPERATIVO DE CONTROL AMC-CBQ", 0, "ESCRITURA"),
      ]),
    );
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    const barra = await screen.findByRole("region", { name: "Aprobación de la jornada" });

    fireEvent.click(within(barra).getByRole("button", { name: /Enviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog", { name: "Enviar la jornada de DMIT · Instrucción" });

    expect(modal).toHaveTextContent("No tiene operativos: 9. OPERATIVO DE CONTROL AMC-CBQ");
    // El aporte vacío (4) no se reclama.
    expect(modal).not.toHaveTextContent("No tiene operativos: 4.");
    fireEvent.click(
      within(modal).getByRole("button", { name: "➤ Enviar a Salazar Villavicencio y Aguilera Jarrin" }),
    );
    await vi.waitFor(() => expect(AprobacionService.ejecutar).toHaveBeenCalled());
  });

  const SIN_APROBADOR: DepartamentoElegible = {
    departamento: "DMIP_INSPECCIONES",
    nombre: "DMIP · Inspecciones Técnicas y Generales",
    papel: "LLENA",
    conAprobador: false,
    estado: null,
    aprobadores: [],
  };

  it("«Asignar aprobador» (un solo aviso) solo para quien administra Cuentas del cuadro", async () => {
    sesion.user.permisos = ["usuarios:administrar"];
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaDmit,
      departamentos: [...DEPARTAMENTOS, SIN_APROBADOR],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await screen.findByRole("tablist", { name: "Jornada de" });

    const aviso = document.querySelector("[data-aviso-sin-aprobador]") as HTMLElement;
    expect(aviso).toHaveTextContent(/1 departamento sin aprobador \(.*Inspecciones.*\): sus operativos no pasan por aprobación/);
    expect(within(aviso).getByRole("button", { name: "Asignar aprobador" })).toBeInTheDocument();
    sesion.user.permisos = [];
  });

  it("sin ese permiso, la pestaña sin Aprobador solo lo dice", async () => {
    sesion.user.permisos = [];
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaDmit,
      departamentos: [...DEPARTAMENTOS, SIN_APROBADOR],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    const pestanas = await screen.findByRole("tablist", { name: "Jornada de" });

    const pestana = within(pestanas).getByRole("tab", { name: /Inspecciones/ });
    expect(pestana).toHaveTextContent("Sin aprobador");
    expect(pestana).toHaveTextContent("No pasa por aprobación");
    expect(document.querySelector("[data-aviso-sin-aprobador]")).toHaveTextContent("1 departamento sin aprobador");
    expect(screen.queryByRole("button", { name: "Asignar aprobador" })).toBeNull();
  });
});
