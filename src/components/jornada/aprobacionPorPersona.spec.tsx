/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación por persona en los formularios compartidos
 * Archivo: aprobacionPorPersona.spec.tsx
 * Responsabilidad: Fijar en P-13 el caso OCECU-001-20-NOV-2026: el Aprobador de Instrucción ve a
 *   Camila como aporte en el formulario compartido, aprueba solo su parte y envía sus asignaciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * El servidor calcula la atribución y el estado compartido; aquí se prueba que la pantalla los dice
 * con los textos del prototipo «Aprobación por persona» y que pide exactamente la parte que mostró.
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import type {
  AprobacionCompartida,
  EstadoAprobacionVista,
} from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, Jornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { AprobacionService } from "../../services/aprobacion.service.ts";
import { JornadaService } from "../../services/jornada.service.ts";
import { toast } from "../../utils/mensaje.ts";

const sesion = vi.hoisted(() => ({
  user: {
    rolCodes: ["APROBADOR_DMIT_INSTRUCCION"] as string[],
    apruebaDepartamentos: ["DMIT_INSTRUCTOR"] as string[],
    rolName: "Salazar Villavicencio Daniela Shantale",
    displayName: "Salazar Villavicencio Daniela Shantale",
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

const DMIP = "DMIP · Unidad de Operativos";
const DMIT = "DMIT · Instrucción";
const textoDelChip = (etiqueta: Element) =>
  etiqueta.querySelector("[data-chip-atribucion]")?.textContent;
const ID = "OCECU-001-20-NOV-2026";

const compartida = (estado: AprobacionCompartida["estado"]): AprobacionCompartida => ({
  aprobados: estado === "TODOS" ? 2 : estado === "PARCIAL" ? 1 : 0,
  total: 2,
  estado,
  texto:
    estado === "TODOS"
      ? "Aprobado por todos"
      : estado === "PARCIAL"
        ? "Aprobación parcial · 1 de 2"
        : "Pendiente",
  detalle: [
    {
      departamento: "DMIP_OPERATIVOS",
      nombre: DMIP,
      aprobadoEn: estado === "PENDIENTE" ? null : "2026-11-19T14:21:00.000Z",
    },
    {
      departamento: "DMIT_INSTRUCTOR",
      nombre: DMIT,
      aprobadoEn: estado === "TODOS" ? "2026-11-19T15:05:00.000Z" : null,
    },
  ],
});

const persona = {
  telefono: null,
  cargo: null,
  esResponsable: false,
  horaInicio: "08:00",
  horaFin: "16:30",
};

const FILA_ECU = (estado: AprobacionCompartida["estado"] = "PARCIAL"): FilaJornada => ({
  id: 320,
  identificador: ID,
  grupoRegistro: "registro-320",
  esLote: false,
  esAdicional: false,
  origen: null,
  horario: "08H00 A 16H30",
  personal: [
    {
      ...persona,
      funcionarioId: 154,
      nombre: "CAMILA NICOLLE AYALA GALÁRRAGA",
      asignacionId: 501,
      departamento: "DMIT_INSTRUCTOR",
      departamentoNombre: DMIT,
      aprobacion: { estado: "PENDIENTE", en: null },
    },
    {
      ...persona,
      funcionarioId: 162,
      nombre: "BOLANOS YUNDA JHON JAIRO",
      asignacionId: 502,
      departamento: "DMIP_OPERATIVOS",
      departamentoNombre: DMIP,
      aprobacion: { estado: "APROBADA", en: "2026-11-19T14:21:00.000Z" },
    },
  ],
  aprobacionCompartida: compartida(estado),
  zonales: ["DMQ"],
  puntoEncuentro: "AMC Eloy Alfaro",
  tipoControl: "Alertas ECU 911",
  instituciones: ["AMC"],
  conductor: null,
  placa: null,
  observaciones: [],
  estadoTransporte: "PENDIENTE",
  esNocturno: false,
  areasPendientesDelRol: [],
  composicionPorInformar: [],
  alertas: [],
});

/** Un operativo propio de Instrucción, de un formulario no compartido: sin etiquetas nuevas. */
const FILA_PROPIA: FilaJornada = {
  ...FILA_ECU(),
  id: 400,
  identificador: "OCA-001-20-NOV-2026",
  grupoRegistro: "registro-400",
  personal: [
    {
      ...persona,
      funcionarioId: 170,
      nombre: "PEREZ LOPEZ ANA",
      asignacionId: 600,
      departamento: "DMIT_INSTRUCTOR",
      departamentoNombre: DMIT,
      aprobacion: { estado: "PENDIENTE", en: null },
    },
  ],
  aprobacionCompartida: null,
};

const seccion = (parcial: Partial<SeccionJornada>): SeccionJornada => ({
  numero: 4,
  codigo: "OCECU",
  nombre: "PATRULLA ECU DIURNA",
  colorFondo: "#D9D9D9",
  colorAcento: "#000000",
  colorNombre: "gris",
  responsable: `${DMIP} + ${DMIT}`,
  acceso: "APORTA",
  puedeEditarPersonal: false,
  compartido: true,
  personasDelDepartamento: 1,
  totalOperativos: 1,
  filas: [FILA_ECU()],
  evidencia: null,
  ...parcial,
});

const vista = (parcial: Partial<EstadoAprobacionVista> = {}): EstadoAprobacionVista => ({
  departamento: "DMIT_INSTRUCTOR",
  departamentoNombre: DMIT,
  estado: "EN_REVISION",
  estadoNombre: "En revisión",
  aprobadores: ["Salazar Villavicencio Daniela Shantale"],
  aprobadoPor: null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo: "En revisión",
  parte: {
    asignaciones: [
      {
        asignacionId: 501,
        operativoId: 320,
        identificador: ID,
        funcionarioId: 154,
        nombre: "CAMILA NICOLLE AYALA GALÁRRAGA",
        estado: "PENDIENTE",
      },
    ],
    compartidos: [
      {
        operativoId: 320,
        identificador: ID,
        otros: [{ departamento: "DMIP_OPERATIVOS", nombre: DMIP }],
      },
    ],
  },
  ...parcial,
});

const jornada = (
  secciones: SeccionJornada[],
  aprobacion: EstadoAprobacionVista | null = vista(),
  personas = 1,
): Jornada => ({
  cabecera: {
    ordenTrabajo: "AMC-2026-11-20",
    fecha: "2026-11-20",
    fechaNatural: "viernes 20 de noviembre de 2026",
    nroSemana: 47,
    anioSemana: 2026,
    estado: "BORRADOR",
    totalOperativos: 1,
    totalAlertas: 0,
    formulariosSinCarga: 0,
    personasDelDepartamento: personas,
  },
  secciones,
  aprobacion,
  departamento: "DMIT_INSTRUCTOR",
});

/** El 4 con Camila y el 6 sin personal de Instrucción. */
const caso = () =>
  jornada([
    seccion({}),
    seccion({
      numero: 6,
      codigo: "REACN",
      nombre: "PATRULLA ECU NOCTURNA",
      responsable: `DMIP · Inspecciones + ${DMIT}`,
      personasDelDepartamento: 0,
      totalOperativos: 0,
      filas: [],
    }),
  ]);

const montar = async (datos: Jornada) => {
  vi.mocked(JornadaService.consultarJornada).mockResolvedValue(datos);
  render(<JornadaDiaPage />, { wrapper: MemoryRouter });
  return screen.findByRole("region", { name: "Aprobación de la jornada" });
};

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  sesion.user.rolCodes = ["APROBADOR_DMIT_INSTRUCCION"];
  sesion.user.apruebaDepartamentos = ["DMIT_INSTRUCTOR"];
});

describe("Jornada · aprobación por persona (Aprobador de Instrucción)", () => {
  it("ve OCECU-001 con Camila como aporte del formulario compartido, con el conteo de su gente", async () => {
    await montar(caso());

    expect(await screen.findByText(ID)).toBeInTheDocument();
    expect(screen.getByText("CAMILA NICOLLE AYALA GALÁRRAGA")).toBeInTheDocument();
    expect(screen.getAllByText("APORTE DE PERSONAL")).toHaveLength(2);
    expect(screen.getAllByText("COMPARTIDO")).toHaveLength(2);
    expect(screen.getByText(new RegExp(`${DMIP} \\+ ${DMIT}`))).toBeInTheDocument();
    expect(screen.getByText("1 operativo · 1 persona de su departamento")).toBeInTheDocument();

    // «no aportó» solo en el 6, donde Instrucción no tiene personas; nunca en el 4.
    const sinAporte = screen.getAllByText(`${DMIT} no aportó personal en este formulario.`);
    expect(sinAporte).toHaveLength(1);
  });

  it("cada persona dice quién la aprueba, y el operativo su aprobación parcial con el detalle", async () => {
    await montar(caso());
    await screen.findByText(ID);

    // Texto corto en una línea; el nombre completo, en el tooltip (2026-11-19).
    const etiquetas = [...document.querySelectorAll("[data-departamento-persona]")];
    expect(etiquetas.map(textoDelChip)).toEqual(["Usted aprueba", "Lo aprueba Operativos"]);
    expect(screen.getByText(`Usted aprueba · ${DMIT}`)).toHaveClass("sr-only");
    expect(screen.getByText(`Lo aprueba ${DMIP}`)).toHaveClass("sr-only");
    const chip = etiquetas[0].querySelector("[data-chip-atribucion] .badge");
    // Sin «…» (tablas completas, 2026-11-27): el chip se lee entero.
    expect(chip?.className).not.toContain("text-ellipsis");
    expect(screen.getByText("◐ Aprobación parcial · 1 de 2")).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${DMIP} · aprobó 9:21 AM`))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${DMIT} · falta`))).toBeInTheDocument();
  });

  it("la barra dice que aprueba solo a su gente y ofrece «Aprobar mi parte»", async () => {
    const barra = await montar(caso());

    expect(barra).toHaveTextContent(
      `Usted aprueba solo al personal de ${DMIT}. En los formularios compartidos, el resto del personal lo aprueba su propio departamento.`,
    );
    expect(within(barra).getByRole("button", { name: /Devolver con observaciones/ })).toBeInTheDocument();
    expect(within(barra).getByRole("button", { name: /Aprobar mi parte/ })).toBeInTheDocument();
  });

  it("el modal lista la parte y los compartidos, envía las asignaciones y avisa «aprobado por todos»", async () => {
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(vista({ estado: "APROBADO" }));
    const exito = vi.spyOn(toast, "exito").mockImplementation(() => undefined);
    const barra = await montar(caso());
    // Tras aprobar, la jornada releída trae el operativo completo.
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(
      jornada([seccion({ filas: [FILA_ECU("TODOS")] })], vista({ estado: "APROBADO" })),
    );

    fireEvent.click(within(barra).getByRole("button", { name: /Aprobar mi parte/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: `Aprobar la parte de ${DMIT}`,
    });
    expect(
      within(modal).getByText(`Personal de ${DMIT} · 1 persona en 1 operativo`),
    ).toBeInTheDocument();
    expect(
      within(modal).getByText("OCECU-001 · CAMILA NICOLLE AYALA GALÁRRAGA"),
    ).toBeInTheDocument();
    // Sin los estados simulados (servidor anterior), la caja dice el texto de antes.
    expect(within(modal).getByText("Resultado al aprobar")).toBeInTheDocument();
    expect(
      within(modal).getByText(
        `OCECU-001: el personal de ${DMIP} lo aprueba su departamento. El operativo quedará aprobado cuando aprueben todos.`,
      ),
    ).toBeInTheDocument();
    expect(within(modal).getByLabelText("Comentario (opcional)")).toBeInTheDocument();

    fireEvent.click(within(modal).getByRole("button", { name: "✓ Aprobar mi parte" }));
    await waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIT_INSTRUCTOR",
        "aprobar",
        null,
        [501],
      ),
    );
    await waitFor(() =>
      expect(exito).toHaveBeenCalledWith("✓ OCECU-001 aprobado por todos los departamentos"),
    );
  });

  it("si el operativo queda parcial, el aviso lo dice con N de M", async () => {
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(vista({ estado: "APROBADO" }));
    const exito = vi.spyOn(toast, "exito").mockImplementation(() => undefined);
    const barra = await montar(caso());

    fireEvent.click(within(barra).getByRole("button", { name: /Aprobar mi parte/ }));
    const modal = await screen.findByRole("alertdialog", { name: `Aprobar la parte de ${DMIT}` });
    fireEvent.click(within(modal).getByRole("button", { name: "✓ Aprobar mi parte" }));

    await waitFor(() =>
      expect(exito).toHaveBeenCalledWith(
        "✓ Su parte aprobada · OCECU-001 queda con aprobación parcial 1 de 2",
      ),
    );
  });

  it("«Devolver» exige el motivo y avisa que la otra parte no cambia", async () => {
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(vista({ estado: "DEVUELTO" }));
    vi.spyOn(toast, "exito").mockImplementation(() => undefined);
    const barra = await montar(caso());

    fireEvent.click(within(barra).getByRole("button", { name: /Devolver con observaciones/ }));
    const modal = await screen.findByRole("alertdialog", { name: `Devolver la parte de ${DMIT}` });
    expect(
      within(modal).getByText(`Personal de ${DMIT} · 1 persona en 1 operativo`),
    ).toBeInTheDocument();
    expect(within(modal).getByText(/Su parte no cambia\./)).toBeInTheDocument();
    expect(
      within(modal).getByText("La parte de los demás departamentos no cambia."),
    ).toBeInTheDocument();

    fireEvent.click(within(modal).getByRole("button", { name: "↩ Devolver" }));
    expect(await within(modal).findByRole("alert")).toHaveTextContent("Escriba el motivo.");
    expect(AprobacionService.ejecutar).not.toHaveBeenCalled();

    fireEvent.change(within(modal).getByLabelText("Motivo de la devolución"), {
      target: { value: "Falta el horario de Camila" },
    });
    fireEvent.click(within(modal).getByRole("button", { name: "↩ Devolver" }));
    await waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIT_INSTRUCTOR",
        "devolver",
        "Falta el horario de Camila",
        [501],
      ),
    );
  });

  it("si el personal cambió (409 PARTE_CAMBIO), relee la jornada y el modal muestra el motivo", async () => {
    vi.mocked(AprobacionService.ejecutar).mockRejectedValue({
      status: 409,
      originalError: {
        response: {
          data: {
            statusCode: 409,
            codigo: "PARTE_CAMBIO",
            mensaje: "El personal cambió mientras revisaba: vuelva a cargar la jornada.",
          },
        },
      },
    });
    const barra = await montar(caso());
    const lecturas = vi.mocked(JornadaService.consultarJornada).mock.calls.length;

    fireEvent.click(within(barra).getByRole("button", { name: /Aprobar mi parte/ }));
    const modal = await screen.findByRole("alertdialog", { name: `Aprobar la parte de ${DMIT}` });
    fireEvent.click(within(modal).getByRole("button", { name: "✓ Aprobar mi parte" }));

    await waitFor(() =>
      expect(vi.mocked(JornadaService.consultarJornada).mock.calls.length).toBeGreaterThan(lecturas),
    );
    expect(
      await screen.findByText("El personal cambió mientras revisaba: vuelva a cargar la jornada."),
    ).toBeInTheDocument();
  });

  it("con personasDelDepartamento 0 en un compartido dice «no aportó personal»", async () => {
    await montar(
      jornada(
        [seccion({ personasDelDepartamento: 0, totalOperativos: 0, filas: [] })],
        vista(),
        0,
      ),
    );

    expect(
      await screen.findByText(`${DMIT} no aportó personal en este formulario.`),
    ).toBeInTheDocument();
    expect(screen.getByText(/· 0 personas de su departamento$/)).toBeInTheDocument();
  });
});

describe("Jornada · aprobación por persona: quien llena y los no compartidos", () => {
  it("quien llena ve solo el departamento de cada persona, sin «Usted aprueba»", async () => {
    sesion.user.rolCodes = ["DMIT_INSTRUCTOR"];
    sesion.user.apruebaDepartamentos = [];
    await montar(caso());
    await screen.findByText(ID);

    const etiquetas = [...document.querySelectorAll("[data-departamento-persona]")];
    expect(etiquetas.map(textoDelChip)).toEqual(["DMIT", "Operativos"]);
    expect(screen.queryByText(/Usted aprueba/)).toBeNull();
    expect(screen.queryByText(/Lo aprueba/)).toBeNull();
    // El conteo por persona es del Aprobador.
    expect(screen.queryByText(/de su departamento/)).toBeNull();
  });

  it("un formulario no compartido no lleva etiquetas nuevas ni estado compartido", async () => {
    await montar(
      jornada([
        seccion({
          numero: 7,
          codigo: "OCA",
          nombre: "OPERATIVOS E INTERVENCIONES DMIT-DMIP",
          responsable: DMIT,
          acceso: "ESCRITURA",
          compartido: false,
          filas: [FILA_PROPIA],
        }),
      ]),
    );
    await screen.findByText("OCA-001-20-NOV-2026");

    expect(screen.queryByText("COMPARTIDO")).toBeNull();
    expect(screen.queryByText("APORTE DE PERSONAL")).toBeNull();
    expect(document.querySelector("[data-departamento-persona]")).toBeNull();
    expect(document.querySelector("[data-aprobacion-compartida]")).toBeNull();
    expect(screen.queryByText(/no aportó personal/)).toBeNull();
  });
});

/*
  ENTREGA UNIFICADA (2026-11-19): la columna «Aprobación» con `aprobacionOperativo`, el departamento
  sin Aprobador («no requiere aprobación») y el modal con los campos nuevos de la parte.
*/
describe("Jornada · columna «Aprobación» y modal con el contrato unificado", () => {
  const INSPECCIONES = "DMIP · Inspecciones Técnicas y Generales";

  /** OCECU-001 aprobado por Instrucción; Inspecciones no tiene Aprobador. */
  const FILA_UNIFICADA = (): FilaJornada => ({
    ...FILA_ECU(),
    personal: [
      FILA_ECU().personal[0],
      {
        ...FILA_ECU().personal[1],
        funcionarioId: 180,
        nombre: "SUAREZ CARRERA DARIO FROILAN",
        departamento: "DMIP_INSPECCIONES",
        departamentoNombre: INSPECCIONES,
        aprobacion: { estado: "NO_REQUIERE", en: null },
      },
    ],
    aprobacionOperativo: {
      compartido: true,
      aprobados: 1,
      total: 1,
      estado: "APROBADO",
      texto: "Aprobado",
      detalle: [
        {
          departamento: "DMIT_INSTRUCTOR",
          nombre: DMIT,
          estado: "APROBO",
          aprobadoEn: "2026-11-19T15:05:00.000Z",
        },
        {
          departamento: "DMIP_INSPECCIONES",
          nombre: INSPECCIONES,
          estado: "NO_REQUIERE",
          aprobadoEn: null,
        },
      ],
      faltan: [],
      noRequieren: [INSPECCIONES],
    },
  });

  it("un solo distintivo, el detalle por departamento y «Validación: …» en la columna «Aprobación»", async () => {
    await montar(jornada([seccion({ filas: [FILA_UNIFICADA()] })]));
    await screen.findByText(ID);

    expect(screen.getByRole("columnheader", { name: "Aprobación" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Estado" })).toBeNull();
    const celda = document.querySelector("[data-aprobacion-operativo]") as HTMLElement;
    expect(celda).toHaveAttribute("data-aprobacion-operativo", "APROBADO");
    // Un solo distintivo: ya no está el «Pendiente» de transporte arriba.
    expect(celda.querySelectorAll(".badge")).toHaveLength(1);
    expect(celda).toHaveTextContent("✓ Aprobado");
    expect(celda).toHaveTextContent(`✓ ${DMIT} · aprobó 10:05 AM`);
    expect(celda).toHaveTextContent(`— ${INSPECCIONES} · no requiere aprobación`);
    expect(celda).toHaveTextContent("Validación: pendiente");
    expect(document.querySelector("[data-aprobacion-compartida]")).toBeNull();
  });

  it("la persona de un departamento sin Aprobador lleva «No requiere aprobación» con borde punteado", async () => {
    await montar(jornada([seccion({ filas: [FILA_UNIFICADA()] })]));
    await screen.findByText(ID);

    const etiqueta = document.querySelector("[data-departamento-persona='noRequiere']");
    expect(etiqueta && textoDelChip(etiqueta)).toBe("No requiere aprobación");
    expect(etiqueta).toHaveTextContent(`${INSPECCIONES} no tiene Aprobador`);
    expect(etiqueta?.querySelector("[data-chip-atribucion] .badge")?.className).toContain("badge-outline");
  });

  it("en un operativo no compartido no hay detalle por departamento", async () => {
    await montar(
      jornada([
        seccion({
          filas: [
            {
              ...FILA_PROPIA,
              estadoVisible: "PROPIOS_MEDIOS",
              aprobacionOperativo: {
                compartido: false,
                aprobados: 0,
                total: 1,
                estado: "EN_REVISION",
                texto: "En revisión",
                detalle: [],
                faltan: [DMIT],
                noRequieren: [],
              },
            },
          ],
        }),
      ]),
    );
    await screen.findByText("OCA-001-20-NOV-2026");

    const celda = document.querySelector("[data-aprobacion-operativo]") as HTMLElement;
    expect(celda).toHaveTextContent("⟳ En revisión");
    expect(celda.querySelector("ul")).toBeNull();
    expect(celda).toHaveTextContent("Validación: propios medios");
  });

  it("el modal cuenta solo el personal propio y dice el resultado simulado de cada compartido", async () => {
    const parte: NonNullable<EstadoAprobacionVista["parte"]> = {
      operativos: 2,
      asignaciones: [
        {
          asignacionId: 501,
          operativoId: 320,
          identificador: ID,
          funcionarioId: 154,
          nombre: "CAMILA NICOLLE AYALA GALÁRRAGA",
          estado: "PENDIENTE",
          formularioNumero: 4,
          formularioNombre: "PATRULLA ECU DIURNA",
          identificadorCorto: "OCECU-001",
        },
        {
          asignacionId: 503,
          operativoId: 330,
          identificador: "INECU-001-20-NOV-2026",
          funcionarioId: 190,
          nombre: "ESCOBAR MONTATIXE MARIA CRISTINA",
          estado: "PENDIENTE",
          formularioNumero: 6,
          formularioNombre: "PATRULLA ECU NOCTURNA",
          identificadorCorto: "INECU-001 +2",
        },
      ],
      compartidos: [
        {
          operativoId: 320,
          identificador: ID,
          identificadorCorto: "OCECU-001",
          otros: [{ departamento: "DMIP_OPERATIVOS", nombre: DMIP }],
          alAprobar: {
            compartido: true,
            aprobados: 1,
            total: 2,
            estado: "PARCIAL",
            texto: "Aprobación parcial · 1 de 2",
            detalle: [],
            faltan: [DMIP],
            noRequieren: [],
          },
        },
        {
          operativoId: 330,
          identificador: "INECU-001-20-NOV-2026",
          identificadorCorto: "INECU-001 +2",
          otros: [{ departamento: "DMIP_INSPECCIONES", nombre: INSPECCIONES }],
          alAprobar: {
            compartido: true,
            aprobados: 1,
            total: 1,
            estado: "APROBADO",
            texto: "Aprobado",
            detalle: [],
            faltan: [],
            noRequieren: [INSPECCIONES],
          },
        },
      ],
    };
    const barra = await montar(jornada([seccion({})], vista({ parte })));

    fireEvent.click(within(barra).getByRole("button", { name: /Aprobar mi parte/ }));
    const modal = await screen.findByRole("alertdialog", { name: `Aprobar la parte de ${DMIT}` });
    expect(
      within(modal).getByRole("region", {
        name: `Personal de ${DMIT} · 2 personas en 2 operativos`,
      }),
    ).toHaveTextContent("6 · INECU-001 +2 · ESCOBAR MONTATIXE MARIA CRISTINA");
    expect(within(modal).getByText("4 · OCECU-001 · CAMILA NICOLLE AYALA GALÁRRAGA")).toBeInTheDocument();

    const resultado = within(modal).getByRole("region", { name: "Resultado al aprobar" });
    expect(resultado).toHaveTextContent("◐ Aprobación parcial · 1 de 2");
    expect(resultado).toHaveTextContent(`falta ${DMIP}`);
    expect(resultado).toHaveTextContent("✓ Aprobado");
    expect(resultado).toHaveTextContent(`${INSPECCIONES} no requiere aprobación`);
  });
});
