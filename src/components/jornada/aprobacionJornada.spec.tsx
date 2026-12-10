/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: aprobacionJornada.spec.tsx
 * Responsabilidad: Fijar el flujo de aprobación en P-13: la barra y sus botones por papel, los
 *   modales, la edición bloqueada, las observaciones por fila y el reenvío con observaciones abiertas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * El servidor es la autoridad (403/409); aquí se prueba que la pantalla no ofrece lo que daría
 * error y que pide al servidor exactamente lo que el prototipo dibuja.
 *
 * Desde el 2026-11-19 (entrega unificada): el modal único `ModalFlujoAprobacion`, «Edición
 * bloqueada» y «Solo durante la revisión», Reabierta frente a Devuelta, el aviso de propios vacíos
 * neutral o de advertencia, las observaciones plegadas por envío, el chip «editado», el Historial
 * con iconos y, para la Dirección, las tarjetas y el aviso del departamento sin Aprobador.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import type { EstadoAprobacion, EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import type { FilaJornada, Jornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { AprobacionService } from "../../services/aprobacion.service.ts";
import { JornadaService } from "../../services/jornada.service.ts";
import { lineaDeAlerta, regionAprobacion } from "../../pruebas/panelEstado.ts";
import { mensaje } from "../../utils/mensaje.ts";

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
    useVentanaJornada: (fecha: string) => usoDeJornadaDePrueba(fecha, true, { horaCierre: "14:21" }),
  };
});

// El cajón «Editar operativo» tiene sus propias pruebas (`editarEnJornada.spec.tsx`): aquí basta
// saber si se abrió y sobre qué operativo.
vi.mock("../cuadro/EditarOperativoDrawer.tsx", () => ({
  default: ({ operativoId }: { operativoId: number }) => (
    <div data-testid="cajon-editar">{operativoId}</div>
  ),
}));

const FILA: FilaJornada = {
  id: 11,
  identificador: "OCPMO-001-13-NOV-2026",
  grupoRegistro: "registro-11",
  esLote: false,
  esAdicional: false,
  origen: null,
  horario: "08H00 A 16H00",
  personal: [
    {
      funcionarioId: 1,
      nombre: "VELASQUEZ ARIAS CHRISTIAN GUSTAVO",
      telefono: "0991234567",
      cargo: null,
      esResponsable: true,
      horaInicio: "08:00",
      horaFin: "16:00",
    },
  ],
  zonales: ["Zonal Calderón"],
  puntoEncuentro: "PMO Centro Histórico",
  tipoControl: "CONTROL CONFORME A LAS COMPETENCIAS DE AMC",
  instituciones: ["AMC"],
  conductor: null,
  placa: null,
  observaciones: [],
  estadoTransporte: "PENDIENTE",
  esNocturno: false,
  areasPendientesDelRol: [],
  composicionPorInformar: [],
  alertas: [],
};

const SECCION: SeccionJornada = {
  numero: 2,
  codigo: "PMO",
  nombre: "CONTROL DE PUNTO DE MANDO OPERATIVO (PMO)",
  colorFondo: "#FDE3C7",
  colorAcento: "#000000",
  colorNombre: "naranja claro",
  responsable: "DMIP · Unidad de Operativos",
  acceso: "ESCRITURA",
  puedeEditarPersonal: false,
  totalOperativos: 1,
  filas: [FILA],
  evidencia: null,
};

const aprobacion = (
  estado: EstadoAprobacion,
  parcial: Partial<EstadoAprobacionVista> = {},
): EstadoAprobacionVista => ({
  departamento: "DMIP_OPERATIVOS",
  departamentoNombre: "DMIP · Unidad de Operativos",
  estado,
  estadoNombre: estado,
  aprobadores: ["Pablo Osorio"],
  aprobadoPor: null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo:
    estado === "EN_REVISION"
      ? "En revisión: use «Retirar envío» para editar."
      : estado === "APROBADO"
        ? "Jornada aprobada: no se puede editar."
        : null,
  ...parcial,
});

const jornadaCon = (vista: EstadoAprobacionVista): Jornada => ({
  cabecera: {
    ordenTrabajo: "AMC-2026-11-13",
    fecha: "2026-11-13",
    fechaNatural: "viernes 13 de noviembre de 2026",
    nroSemana: 46,
    anioSemana: 2026,
    estado: "BORRADOR",
    totalOperativos: 1,
    totalAlertas: 0,
    formulariosSinCarga: 0,
  },
  secciones: [{ ...SECCION, filas: [{ ...FILA, observacionesRevision: vista.observaciones }] }],
  aprobacion: vista,
});

const OBSERVACION = {
  id: 7,
  operativoId: 11,
  texto: "El punto no corresponde a la zonal",
  autor: "Pablo Osorio",
  creadaEn: "2026-11-13T14:20:00.000Z",
  resuelta: false,
};

const comoLlena = () => {
  sesion.user.rolCodes = ["DMIP_OPERATIVOS"];
  sesion.user.apruebaDepartamentos = [];
};
const comoAprobador = () => {
  sesion.user.rolCodes = ["APROBADOR_DMIP_OPERATIVOS"];
  sesion.user.apruebaDepartamentos = ["DMIP_OPERATIVOS"];
};

const montar = async (vista: EstadoAprobacionVista) => {
  vi.mocked(JornadaService.consultarJornada).mockResolvedValue(jornadaCon(vista));
  render(<JornadaDiaPage />, { wrapper: MemoryRouter });
  return regionAprobacion();
};

afterEach(() => {
  vi.clearAllMocks();
  comoLlena();
});

describe("Jornada · quien llena", () => {
  it("en borrador envía a aprobación desde el modal, con comentario opcional", async () => {
    comoLlena();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("EN_REVISION"));
    const barra = await montar(aprobacion("BORRADOR"));

    // La tarjeta de estado (2026-12-01) dice el estado una sola vez, en palabras.
    expect(within(barra).getByText("Borrador · sin enviar")).toBeInTheDocument();
    expect(barra).toHaveTextContent("antes de las 2:21 PM");
    expect(screen.getByText("Edición habilitada")).toBeInTheDocument();

    fireEvent.click(within(barra).getByRole("button", { name: /Enviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: "Enviar la jornada de DMIP · Unidad de Operativos",
    });
    expect(within(modal).getByText("Pablo Osorio")).toBeInTheDocument();
    expect(modal).toHaveTextContent("Mientras se revisa, la edición queda bloqueada.");
    fireEvent.change(within(modal).getByLabelText("Comentario (opcional)"), {
      target: { value: "Se agregó el PMO" },
    });
    fireEvent.click(within(modal).getByRole("button", { name: "➤ Enviar a Pablo Osorio" }));

    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        "DMIP_OPERATIVOS",
        "enviar",
        "Se agregó el PMO",
      ),
    );
  });

  it("en revisión la edición se bloquea: ✎ apagado y «Retirar envío»", async () => {
    comoLlena();
    const barra = await montar(aprobacion("EN_REVISION"));

    expect(screen.getAllByText("Edición bloqueada").length).toBeGreaterThan(0);
    const editar = screen.getByRole("button", { name: "Editar operativo OCPMO-001-13-NOV-2026" });
    expect(editar).toHaveAttribute("aria-disabled", "true");
    // El tooltip del ✎ que bloquea la aprobación (2026-11-19).
    expect(editar).toHaveAccessibleDescription("Edición bloqueada");
    fireEvent.click(editar);
    expect(screen.queryByTestId("cajon-editar")).not.toBeInTheDocument();

    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("BORRADOR"));
    fireEvent.click(within(barra).getByRole("button", { name: "Retirar envío" }));
    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        "retirar",
        null,
      ),
    );
  });

  it("aprobada, tampoco se edita", async () => {
    comoLlena();
    const barra = await montar(aprobacion("APROBADO", { aprobadoPor: "Pablo Osorio" }));

    expect(
      screen.getByRole("button", { name: "Editar operativo OCPMO-001-13-NOV-2026" }),
    ).toHaveAttribute("aria-disabled", "true");
    // Reabrir es del Aprobador (2026-11-18): quien llena no lo ve.
    expect(within(barra).queryByRole("button", { name: /Reabrir jornada/ })).toBeNull();
  });

  it("en borrador, ✎ abre «Editar operativo» sobre ese operativo sin salir de la Jornada", async () => {
    comoLlena();
    await montar(aprobacion("BORRADOR"));

    fireEvent.click(screen.getByRole("button", { name: "Editar operativo OCPMO-001-13-NOV-2026" }));

    expect(await screen.findByTestId("cajon-editar")).toHaveTextContent("11");
  });

  it("devuelta: la observación general arriba, la del operativo bajo su fila con «Marcar resuelta»", async () => {
    comoLlena();
    vi.mocked(AprobacionService.resolver).mockResolvedValue();
    await montar(
      aprobacion("DEVUELTO", {
        general: { ...OBSERVACION, id: 8, operativoId: null, texto: "Revise los puntos" },
        observaciones: [OBSERVACION],
        abiertas: 1,
      }),
    );

    expect(screen.getByText("Observación general de Pablo Osorio")).toBeInTheDocument();
    expect(screen.getByText("«Revise los puntos»")).toBeInTheDocument();
    const lista = screen.getByRole("list", {
      name: "Observaciones del Aprobador sobre OCPMO-001-13-NOV-2026",
    });
    expect(lista).toHaveTextContent("El punto no corresponde a la zonal");

    fireEvent.click(within(lista).getByRole("button", { name: "Marcar resuelta" }));
    await vi.waitFor(() => expect(AprobacionService.resolver).toHaveBeenCalledWith(7));
  });

  it("no reenvía con observaciones abiertas: no abre el modal ni llama al servidor", async () => {
    comoLlena();
    const barra = await montar(
      aprobacion("DEVUELTO", { observaciones: [OBSERVACION], abiertas: 1 }),
    );

    expect(barra).toHaveTextContent("1 observación abierta");
    fireEvent.click(within(barra).getByRole("button", { name: /Reenviar a aprobación/ }));

    expect(screen.queryByLabelText("Comentario para el Aprobador (opcional)")).toBeNull();
    expect(AprobacionService.ejecutar).not.toHaveBeenCalled();
  });
});

describe("Jornada · devuelta con observaciones (2026-12-09)", () => {
  it("el motivo se lee numerado y cada alerta incluida dice «observado por el aprobador»", async () => {
    comoLlena();
    const sinPersonal = { texto: "El operativo OCF-001-13-NOV-2026 no tiene personal asignado.", operativos: ["OCF-001-13-NOV-2026"] };
    const aporteFaltante = {
      texto: "Falta el personal que aporta DMIT · Instrucción en 1 operativo de formulario compartido: OCECU-001-13-NOV-2026 (PATRULLA ECU DIURNA).",
      operativos: 1,
    };
    await montar(
      aprobacion("DEVUELTO", {
        sinPersonal,
        aporteFaltante,
        general: {
          id: 9,
          operativoId: null,
          texto: "1. Operativos sin personal (1): OCF-001.\n2. Falta el personal que aporta DMIT · Instrucción.\n3. Revisar el punto.",
          autor: "Pablo Osorio",
          creadaEn: "2026-11-13T14:20:00.000Z",
          resuelta: false,
          alertas: [
            { tipo: "sin-personal", operativos: ["OCF-001-13-NOV-2026"] },
            { tipo: "aporte-faltante", operativos: ["OCECU-001-13-NOV-2026"] },
          ],
        },
      }),
    );

    const lista = document.querySelector("[data-cita-aprobador] [data-cita-lista]") as HTMLElement;
    expect(within(lista).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Operativos sin personal (1): OCF-001.",
      "Falta el personal que aporta DMIT · Instrucción.",
      "Revisar el punto.",
    ]);
    expect(document.querySelector("[data-cita-relacionada]")).toBeNull();
    expect(await lineaDeAlerta("sin-personal")).toHaveTextContent("observado por el aprobador");
    expect(await lineaDeAlerta("aporte-faltante")).toHaveTextContent("observado por el aprobador");
  });
});

describe("Jornada · el Aprobador", () => {
  it("en revisión devuelve: sin comentario no se envía; con él, sí", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("DEVUELTO"));
    const barra = await montar(aprobacion("EN_REVISION"));

    expect(screen.getAllByText("Modo revisión").length).toBeGreaterThan(0);
    expect(within(barra).queryByRole("button", { name: /Enviar a aprobación/ })).toBeNull();

    // Devolver con observaciones (2026-12-09): sin nada marcado ni escrito, «Devolver» no se envía.
    fireEvent.click(within(barra).getByRole("button", { name: /Devolver con observaciones/ }));
    const devolver = await screen.findByRole("button", { name: "↩ Devolver" });
    expect(devolver).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(devolver);
    expect(document.querySelector("[data-vista-previa-motivo]")).toHaveTextContent(
      "Marque al menos una observación o escriba una observación adicional.",
    );
    expect(AprobacionService.ejecutar).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Observación adicional"), {
      target: { value: "Revise los puntos" },
    });
    expect(devolver).not.toHaveAttribute("aria-disabled");
    fireEvent.click(devolver);
    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        "devolver",
        "1. Revise los puntos.",
      ),
    );
  });

  it("con un aporte compartido pendiente: el aviso, «Aprobar» apagado y «Devolver» con la observación escrita (2026-11-16)", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("DEVUELTO"));
    const texto =
      "Falta el personal que aporta DMIT · Instrucción en 1 operativo de formulario compartido: OCECU-001-17-NOV-2026 (PATRULLA ECU DIURNA).";
    const barra = await montar(
      aprobacion("EN_REVISION", { aporteFaltante: { texto, operativos: 1 } }),
    );

    expect(screen.getByText("Falta el aporte de otro departamento")).toBeInTheDocument();
    expect(screen.getByText(/devuelva la jornada con esta observación/)).toBeInTheDocument();
    const aprobar = within(barra).getByRole("button", { name: /Aprobar/ });
    expect(aprobar).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(aprobar);
    expect(screen.queryByRole("alertdialog")).toBeNull();

    // El aporte faltante depende de otro departamento: va marcado, con el texto del servidor.
    fireEvent.click(within(barra).getByRole("button", { name: /Devolver con observaciones/ }));
    const item = (await screen.findAllByRole("checkbox")).find((casilla) =>
      casilla.closest("[data-observacion='aporte-faltante']"),
    );
    expect(item).toBeChecked();
    const motivo =
      "1. Falta el personal que aporta DMIT · Instrucción en 1 operativo de formulario compartido: OCECU-001 (PATRULLA ECU DIURNA).";
    expect(document.querySelector("[data-vista-previa-motivo] ol")).toHaveTextContent(
      "Falta el personal que aporta DMIT · Instrucción",
    );
    fireEvent.click(screen.getByRole("button", { name: "↩ Devolver" }));
    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        "devolver",
        motivo,
        undefined,
        [expect.objectContaining({ tipo: "aporte-faltante" })],
      ),
    );
  });

  it("con operativos sin personal: el aviso, «Aprobar» apagado y «Devolver» con la observación escrita (2026-12-08)", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("DEVUELTO"));
    const texto = "El operativo OCF-001-09-DIC-2026 no tiene personal asignado.";
    const barra = await montar(
      aprobacion("EN_REVISION", { sinPersonal: { texto, operativos: ["OCF-001-09-DIC-2026"] } }),
    );

    // Bloquea: el panel arranca desplegado y la línea va en «Bloquean la aprobación».
    const aviso = (await lineaDeAlerta("sin-personal")) as HTMLElement;
    expect(aviso).toHaveAttribute("data-gravedad", "bloquea");
    expect(aviso.closest("[data-grupo-alertas]")).toHaveTextContent("Bloquean la aprobación");
    expect(aviso).toHaveTextContent("Operativos sin personal");
    expect(aviso).toHaveTextContent("No se puede aprobar: devuelva la jornada");
    const aprobar = within(barra).getByRole("button", { name: /Aprobar/ });
    expect(aprobar).toHaveAttribute("aria-disabled", "true");
    expect(aprobar).toHaveAttribute("title", expect.stringContaining("al menos una persona"));

    // Lo que bloquea va marcado y entra en el motivo numerado con sus identificadores.
    fireEvent.click(within(barra).getByRole("button", { name: /Devolver con observaciones/ }));
    const item = await screen.findByRole("checkbox", { name: /Operativos sin personal/ });
    expect(item).toBeChecked();
    expect(item.closest("[data-observacion]")).toHaveAttribute("data-clase", "bloquea");
    expect(document.querySelector("[data-vista-previa-motivo] ol")).toHaveTextContent(
      "Operativos sin personal (1): OCF-001",
    );
  });

  it("quien llena ve el aviso de operativos sin personal para completarlos antes de enviar (2026-12-08)", async () => {
    comoLlena();
    await montar(
      aprobacion("BORRADOR", {
        sinPersonal: { texto: "El operativo OCL-001-09-DIC-2026 no tiene personal asignado.", operativos: ["OCL-001-09-DIC-2026"] },
      }),
    );

    expect(await lineaDeAlerta("sin-personal")).toHaveTextContent(
      "Asígnelo antes de enviar: sin personal no se puede enviar la jornada.",
    );
    // 2026-12-10: el botón queda activo; al pulsarlo, un mensaje informativo dice qué falta y no
    // se abre el modal de envío (el servidor daría 409 OPERATIVO_SIN_PERSONAL).
    const info = vi.spyOn(mensaje, "info").mockResolvedValue(true);
    const enviar = screen.getByRole("button", { name: /Enviar a aprobación/ });
    expect(enviar).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(enviar);

    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ titulo: "Falta personal en los operativos" }),
    );
    const { container } = render(<>{info.mock.calls[0][0].mensaje}</>);
    expect(container).toHaveTextContent(
      "No puede enviar la jornada a aprobación: este operativo no tiene personal asignado.OCL-001-09-DIC-2026Asigne al menos una persona a cada operativo y vuelva a enviar.",
    );
    expect(screen.queryByRole("dialog", { name: /Enviar la jornada/ })).toBeNull();
    info.mockRestore();
  });

  it("observa un operativo con 💬: el modal dice identificador, persona y punto", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.observar).mockResolvedValue(aprobacion("EN_REVISION"));
    await montar(aprobacion("EN_REVISION"));

    expect(
      screen.queryByRole("button", { name: "Editar operativo OCPMO-001-13-NOV-2026" }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Agregar observación OCPMO-001-13-NOV-2026" }),
    );
    expect(await screen.findByText("Observación · OCPMO-001-13-NOV-2026")).toBeInTheDocument();
    expect(
      screen.getByText("VELASQUEZ ARIAS CHRISTIAN GUSTAVO · PMO Centro Histórico"),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Observación sobre este operativo"), {
      target: { value: "Falta el conductor" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar observación" }));
    await vi.waitFor(() =>
      expect(AprobacionService.observar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        11,
        "Falta el conductor",
      ),
    );
  });

  it("aprobada, la reabre con motivo obligatorio para operativos de urgencia (2026-11-18)", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("DEVUELTO"));
    const barra = await montar(aprobacion("APROBADO", { aprobadoPor: "Pablo Osorio" }));

    fireEvent.click(within(barra).getByRole("button", { name: /Reabrir jornada/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: "Reabrir la parte de DMIP · Unidad de Operativos",
    });
    expect(modal).toHaveTextContent(
      "La parte de DMIP · Unidad de Operativos vuelve a quedar editable para quien llena, aunque la ventana de carga haya cerrado, y deberá reenviarse.",
    );
    const reabrir = within(modal).getByRole("button", { name: "↺ Reabrir" });
    expect(reabrir).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(reabrir);
    expect(await within(modal).findByRole("alert")).toHaveTextContent("Escriba el motivo.");
    expect(AprobacionService.ejecutar).not.toHaveBeenCalled();

    fireEvent.change(within(modal).getByLabelText("Motivo de reapertura"), {
      target: { value: "Operativos de urgencia" },
    });
    fireEvent.click(reabrir);
    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        "reabrir",
        "Operativos de urgencia",
      ),
    );
  });

  it("aprueba desde el modal único: título de la parte y «✓ Aprobar mi parte» en verde", async () => {
    comoAprobador();
    vi.mocked(AprobacionService.ejecutar).mockResolvedValue(aprobacion("APROBADO"));
    const barra = await montar(aprobacion("EN_REVISION", { observaciones: [OBSERVACION] }));

    fireEvent.click(within(barra).getByRole("button", { name: /^Aprobar$/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: "Aprobar la parte de DMIP · Unidad de Operativos",
    });
    const principal = within(modal).getByRole("button", { name: "✓ Aprobar mi parte" });
    expect(principal).toHaveAttribute("data-accion", "firmar");
    fireEvent.click(principal);

    await vi.waitFor(() =>
      expect(AprobacionService.ejecutar).toHaveBeenCalledWith(
        expect.any(String),
        "DMIP_OPERATIVOS",
        "aprobar",
        null,
      ),
    );
  });

  it("fuera de la revisión, el 💬 se ve apagado con su motivo", async () => {
    comoAprobador();
    await montar(aprobacion("BORRADOR"));

    expect(screen.getAllByText("Solo lectura").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Agregar observación OCPMO-001-13-NOV-2026" }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});

describe("Jornada · sin Aprobador", () => {
  it("si el departamento no tiene Aprobador, no hay barra de estado", async () => {
    comoLlena();
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaCon(aprobacion("BORRADOR")),
      aprobacion: null,
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });

    await screen.findByText(/AMC-2026-11-13/);
    expect(screen.queryByRole("region", { name: "Aprobación de la jornada" })).toBeNull();
  });
});

/*
  APROBADORES POR DEPARTAMENTO (2026-11-13). Quien aprueba dos departamentos elige en «Jornada de»
  cuál mira: cada uno es una aprobación independiente, y la pantalla la pide por `?departamento=`.
*/
describe("Jornada · un Aprobador con dos departamentos", () => {
  it("«Jornada de» cambia el departamento y vuelve a pedir la jornada", async () => {
    sesion.user.rolCodes = ["APROBADOR_DMIP_OPERATIVOS", "APROBADOR_DMIT_INSTRUCCION"];
    sesion.user.apruebaDepartamentos = ["DMIP_OPERATIVOS", "DMIT_INSTRUCTOR"];
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaCon(aprobacion("EN_REVISION")),
      departamentos: [
        { departamento: "DMIP_OPERATIVOS", nombre: "DMIP · Unidad de Operativos", papel: "APRUEBA" },
        { departamento: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción", papel: "APRUEBA" },
      ],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });

    const pestanas = await screen.findByRole("tablist", { name: "Jornada de" });
    expect(
      within(pestanas).getByRole("tab", { name: /DMIP · Unidad de Operativos/ }),
    ).toHaveAttribute("aria-selected", "true");
    expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith(expect.any(String), "");

    fireEvent.click(within(pestanas).getByRole("tab", { name: /DMIT · Instrucción/ }));

    await vi.waitFor(() =>
      expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith(
        expect.any(String),
        "DMIT_INSTRUCTOR",
      ),
    );
  });

  it("con un solo departamento no hay selector", async () => {
    comoAprobador();
    await montar(aprobacion("EN_REVISION"));

    expect(screen.queryByLabelText("Jornada de")).toBeNull();
  });
});

/*
  LA VISTA DEL APROBADOR POR ESTADO (2026-11-13, prototipo «Aprobador · revisión»).
*/
/*
  Desde el 2026-12-01 (plan `PLAN-jornada-dia-franja.md`) el modo va en el distintivo del panel y la
  franja de cada formulario lleva 🔒 cuando no se edita; ya no hay chips en la cabecera.
*/
describe("Jornada · textos del Aprobador por estado", () => {
  const chipModo = () => document.querySelector("[data-modo-panel]");
  const candados = () => document.querySelectorAll("[data-solo-lectura]");

  it("en revisión: subtítulo de revisión, «Modo revisión», franjas con candado y sin «editables»", async () => {
    comoAprobador();
    await montar(aprobacion("EN_REVISION"));

    expect(
      screen.getByText(
        "Revise la jornada de su departamento y apruébela o devuélvala con observaciones.",
      ),
    ).toBeInTheDocument();
    expect(chipModo()).toHaveTextContent("Modo revisión");
    expect(candados().length).toBeGreaterThan(0);
    expect(within((await regionAprobacion())).getByText("En revisión")).toBeInTheDocument();
    expect(screen.queryByText(/formularios\s+editables/)).toBeNull();
    expect(screen.getByRole("button", { name: "Exportar Excel" })).toHaveAttribute(
      "title",
      expect.stringContaining("Solo los operativos de DMIP · Unidad de Operativos"),
    );
  });

  it("aprobada: «solo lectura» en el chip y en las franjas", async () => {
    comoAprobador();
    await montar(aprobacion("APROBADO"));

    expect(
      screen.getByText("Jornada aprobada de su departamento. Se muestra en solo lectura."),
    ).toBeInTheDocument();
    expect(chipModo()).toHaveTextContent("Solo lectura");
    expect(candados().length).toBeGreaterThan(0);
  });

  it("devuelta: también en solo lectura", async () => {
    comoAprobador();
    await montar(aprobacion("DEVUELTO"));

    expect(chipModo()).toHaveTextContent("Solo lectura");
    expect(candados().length).toBeGreaterThan(0);
  });

  it("quien llena ve «Edición habilitada» y sus franjas sin candado", async () => {
    comoLlena();
    await montar(aprobacion("BORRADOR"));

    expect(chipModo()).toHaveTextContent("Edición habilitada");
    expect(candados()).toHaveLength(0);
  });

  it("tras aprobar, el 💬 queda apagado y dice «Solo durante la revisión»", async () => {
    comoAprobador();
    await montar(aprobacion("APROBADO"));
    const observar = screen.getByRole("button", {
      name: "Agregar observación OCPMO-001-13-NOV-2026",
    });
    expect(observar).toHaveAttribute("aria-disabled", "true");
    expect(observar).toHaveAccessibleDescription("Solo durante la revisión");
  });

  it("en revisión, el 💬 va con borde azul y activo", async () => {
    comoAprobador();
    await montar(aprobacion("EN_REVISION"));
    const observar = screen.getByRole("button", {
      name: "Agregar observación OCPMO-001-13-NOV-2026",
    });
    expect(observar).not.toHaveAttribute("aria-disabled");
    expect(observar.className).toContain("ds-btn-soft");
  });
});

describe("Jornada · observaciones de revisión", () => {
  const RESUELTAS = [
    { ...OBSERVACION, id: 21, texto: "Falta agregar otra persona", resuelta: true },
    { ...OBSERVACION, id: 22, texto: "Horario hasta las 16:30", resuelta: true },
  ];

  it("llevan la etiqueta «Revisión»", async () => {
    comoLlena();
    await montar(aprobacion("DEVUELTO", { observaciones: [OBSERVACION], abiertas: 1 }));

    const lista = screen.getByRole("list", {
      name: "Observaciones del Aprobador sobre OCPMO-001-13-NOV-2026",
    });
    expect(within(lista).getByText("Revisión")).toBeInTheDocument();
  });

  it("aprobada, las resueltas se pliegan en el chip «✓ N revisiones resueltas» y el mismo chip las cierra", async () => {
    comoAprobador();
    await montar(aprobacion("APROBADO", { observaciones: RESUELTAS }));

    expect(screen.queryByText(/Falta agregar otra persona/)).toBeNull();
    const chip = screen.getByRole("button", { name: "✓ 2 revisiones resueltas" });
    expect(chip).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(chip);
    expect(chip).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Falta agregar otra persona/)).toBeInTheDocument();
    expect(within(document.querySelector("[data-tabla-jornada]") as HTMLElement).queryByRole("button", { name: /Ocultar/ })).toBeNull();
    fireEvent.click(chip);
    expect(screen.queryByText(/Falta agregar otra persona/)).toBeNull();
  });

  it("en revisión, las resueltas también empiezan plegadas y las abiertas se ven", async () => {
    comoAprobador();
    await montar(aprobacion("EN_REVISION", { observaciones: [OBSERVACION, ...RESUELTAS] }));

    expect(screen.getByText("El punto no corresponde a la zonal")).toBeInTheDocument();
    expect(screen.queryByText(/Falta agregar otra persona/)).toBeNull();
    expect(screen.getByRole("button", { name: "✓ 2 revisiones resueltas" })).toBeInTheDocument();
  });
});

describe("Jornada · abierta desde un aviso de la campana", () => {
  it("con ?fecha, ?departamento e ?historial=1 pide esa jornada y abre el Historial", async () => {
    comoAprobador();
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(
      jornadaCon(aprobacion("EN_REVISION")),
    );
    render(
      <MemoryRouter
        initialEntries={["/home/cuadro/jornada?fecha=2026-11-14&departamento=DMIP_OPERATIVOS&historial=1"]}
      >
        <JornadaDiaPage />
      </MemoryRouter>,
    );

    await vi.waitFor(() =>
      expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith(
        "2026-11-14",
        "DMIP_OPERATIVOS",
      ),
    );
    expect(await screen.findByRole("dialog", { name: /Historial/ })).toBeInTheDocument();
  });
});

/*
  ENTREGA UNIFICADA (2026-11-19, plan `PLAN-aprobacion-jornada-unificada.md`).
*/
describe("Jornada · reabierta frente a devuelta", () => {
  const MOTIVO = {
    accion: "REABRIR" as const,
    autor: "Pablo Osorio",
    texto: "Agregar operativos de urgencia",
    momento: "2026-11-13T17:00:00.000Z",
  };

  it("reabierta: «↺ Reabierta», «Reabierta por X» y el motivo de reapertura (no «Observación general»)", async () => {
    comoLlena();
    const barra = await montar(
      aprobacion("DEVUELTO", {
        situacion: "REABIERTA",
        devueltoPor: "Pablo Osorio",
        motivo: MOTIVO,
        general: { ...OBSERVACION, id: 8, operativoId: null, texto: MOTIVO.texto },
      }),
    );

    expect(within(barra).getByText("Reabierta")).toBeInTheDocument();
    expect(barra).toHaveTextContent("Reabierta por Pablo Osorio");
    expect(screen.getByText("Motivo de reapertura · Pablo Osorio:")).toBeInTheDocument();
    expect(screen.queryByText(/Observación general de/)).toBeNull();
    // ✎ habilitado en Reabierta.
    expect(
      screen.getByRole("button", { name: "Editar operativo OCPMO-001-13-NOV-2026" }),
    ).not.toHaveAttribute("aria-disabled");
  });

  it("devuelta: conserva «↩ Devuelto» y «Observación general»", async () => {
    comoLlena();
    const barra = await montar(
      aprobacion("DEVUELTO", {
        situacion: "DEVUELTA",
        devueltoPor: "Pablo Osorio",
        motivo: { ...MOTIVO, accion: "DEVOLVER", texto: "Revise los puntos" },
        general: { ...OBSERVACION, id: 8, operativoId: null, texto: "Revise los puntos" },
      }),
    );

    expect(within(barra).getByText("Devuelta · corrija y reenvíe")).toBeInTheDocument();
    expect(barra).toHaveTextContent("Devuelta por Pablo Osorio");
    expect(screen.getByText("Observación general de Pablo Osorio")).toBeInTheDocument();
    expect(screen.queryByText(/Motivo de reapertura/)).toBeNull();
  });

  it("al reenviar una reabierta, «DESDE LA REAPERTURA» con el motivo y los operativos editados", async () => {
    comoLlena();
    const barra = await montar(
      aprobacion("DEVUELTO", {
        situacion: "REABIERTA",
        motivo: MOTIVO,
        envios: 1,
        editados: [
          {
            operativoId: 11,
            identificador: "OCPMO-001-13-NOV-2026",
            identificadorCorto: "OCPMO-001",
          },
        ],
      }),
    );

    fireEvent.click(within(barra).getByRole("button", { name: /Reenviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog", {
      name: "Reenviar la jornada de DMIP · Unidad de Operativos",
    });
    const desde = within(modal).getByRole("region", { name: "Desde la reapertura" });
    expect(desde).toHaveTextContent("Motivo de reapertura: «Agregar operativos de urgencia»");
    expect(desde).toHaveTextContent("1 operativo editado: OCPMO-001");
    expect(within(modal).getByRole("button", { name: "➤ Reenviar a Pablo Osorio" })).toBeInTheDocument();
  });

  it("sin cambios desde la devolución, lo dice", async () => {
    comoLlena();
    const barra = await montar(
      aprobacion("DEVUELTO", {
        situacion: "DEVUELTA",
        motivo: { ...MOTIVO, accion: "DEVOLVER", texto: "Revise" },
        editados: [],
      }),
    );

    fireEvent.click(within(barra).getByRole("button", { name: /Reenviar a aprobación/ }));
    const modal = await screen.findByRole("alertdialog");
    expect(within(modal).getByRole("region", { name: "Desde la devolución" })).toHaveTextContent(
      "Sin cambios desde la devolución",
    );
  });
});

describe("Jornada · formularios propios sin operativos", () => {
  const VACIA: SeccionJornada = {
    ...SECCION,
    numero: 1,
    codigo: "FIJOS",
    nombre: "OPERATIVOS DE CONTROL FIJOS",
    totalOperativos: 0,
    filas: [],
  };
  const montarConVacia = async (vista: EstadoAprobacionVista) => {
    const base = jornadaCon(vista);
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...base,
      secciones: [VACIA, ...base.secciones],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await screen.findByRole("region", { name: "Estado de la jornada" });
    return lineaDeAlerta("propios-vacios");
  };

  // Desde el 2026-12-08 (panel «Estado de la jornada») va siempre en «Informativo»: no bloquea el
  // envío ni depende de otros, lo vea quien lo vea.
  it.each([
    ["quien llena con la jornada editable", "llena", "BORRADOR"],
    ["quien llena en revisión", "llena", "EN_REVISION"],
    ["el Aprobador en revisión", "aprobador", "EN_REVISION"],
    ["el Aprobador con la jornada aprobada", "aprobador", "APROBADO"],
  ] as const)("informativo para %s", async (_caso, quien, estado) => {
    if (quien === "llena") comoLlena();
    else comoAprobador();
    const linea = await montarConVacia(aprobacion(estado));
    expect(linea).toHaveAttribute("data-gravedad", "info");
    expect(linea).toHaveTextContent("Formulario propio sin operativos");
    expect(linea).toHaveTextContent("1. OPERATIVOS DE CONTROL FIJOS");
  });
});

describe("Jornada · observaciones por envío y chip «editado»", () => {
  const ANTERIOR = {
    ...OBSERVACION,
    id: 31,
    texto: "Revisar el punto de encuentro",
    resuelta: true,
    envio: 1,
  };

  it("desplegadas, cada resuelta dice «<Apellido>: <texto>» y «dd/mm 9:20 AM · envío K»", async () => {
    comoLlena();
    await montar(
      aprobacion("DEVUELTO", {
        envios: 2,
        observaciones: [ANTERIOR, { ...OBSERVACION, envio: 2 }],
        abiertas: 1,
      }),
    );

    expect(screen.getByText("El punto no corresponde a la zonal")).toBeInTheDocument();
    expect(screen.queryByText(/Revisar el punto de encuentro/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "✓ 1 revisión resuelta" }));

    const tarjeta = screen.getByRole("list", { name: "Revisiones resueltas de OCPMO-001-13-NOV-2026" });
    expect(tarjeta).toHaveTextContent("Pablo: Revisar el punto de encuentro");
    expect(tarjeta).toHaveTextContent("13/11 9:20 AM · envío 1");
  });

  it("lo desplegado es de cada operativo: abrir uno no abre el otro", async () => {
    comoAprobador();
    const DEL_OTRO = { ...ANTERIOR, id: 32, operativoId: 12, texto: "Otra cosa" };
    const vista = aprobacion("APROBADO", { envios: 1, observaciones: [ANTERIOR, DEL_OTRO] });
    const OTRA = {
      ...FILA,
      id: 12,
      identificador: "OCPMO-002-13-NOV-2026",
      grupoRegistro: "registro-12",
      personal: [{ ...FILA.personal[0], funcionarioId: 2, nombre: "AYALA GALARRAGA CAMILA NICOLLE" }],
    };
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaCon(vista),
      secciones: [
        {
          ...SECCION,
          totalOperativos: 2,
          filas: [FILA, OTRA],
        },
      ],
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });
    await regionAprobacion();

    const chips = screen.getAllByRole("button", { name: "✓ 1 revisión resuelta" });
    expect(chips).toHaveLength(2);
    fireEvent.click(chips[0]);
    expect(chips[0]).toHaveAttribute("aria-expanded", "true");
    expect(chips[1]).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(/Revisar el punto de encuentro/)).toBeInTheDocument();
    expect(screen.queryByText(/Otra cosa/)).toBeNull();
  });

  it("varias resueltas del mismo envío van en plural", async () => {
    comoLlena();
    await montar(
      aprobacion("BORRADOR", {
        envios: 2,
        observaciones: [ANTERIOR, { ...ANTERIOR, id: 32, texto: "Otra" }],
      }),
    );

    expect(screen.getByRole("button", { name: "✓ 2 revisiones resueltas" })).toBeInTheDocument();
  });

  it("«editado» junto al Id del operativo editado desde la devolución", async () => {
    comoLlena();
    await montar(
      aprobacion("DEVUELTO", {
        editados: [
          {
            operativoId: 11,
            identificador: "OCPMO-001-13-NOV-2026",
            identificadorCorto: "OCPMO-001",
          },
        ],
      }),
    );

    const celda = screen.getByText("OCPMO-001-13-NOV-2026").closest("td");
    expect(celda).toHaveTextContent("editado");
  });

  it("sin `editados` (servidor anterior), no hay chip", async () => {
    comoLlena();
    await montar(aprobacion("DEVUELTO"));
    expect(screen.queryByText("editado")).toBeNull();
  });
});

describe("Jornada · Historial con iconos", () => {
  it("un icono circular por tipo; sin tipo, sale de la acción; tres líneas por evento", async () => {
    comoLlena();
    vi.mocked(AprobacionService.historial).mockResolvedValue([
      {
        accion: "REENVIAR",
        tipo: "envio",
        titulo: "Reenviada a aprobación (envío 2)",
        autor: "De La Guerra Portugal",
        rol: "DMIP_OPERATIVOS",
        departamentoNombre: "DMIP · Unidad de Operativos",
        envio: 2,
        momento: "2026-11-13T17:55:00.000Z",
        comentario: "OK",
      },
      {
        accion: "REABRIR",
        titulo: "Reabierta por Pablo Osorio",
        autor: "Pablo Osorio",
        rol: "Aprobador",
        momento: "2026-11-13T17:53:00.000Z",
        comentario: null,
      },
    ]);
    const barra = await montar(aprobacion("EN_REVISION"));

    fireEvent.click(within(barra).getByRole("button", { name: "Historial" }));
    const lista = await screen.findByRole("list", { name: "Línea de tiempo de la aprobación" });
    const eventos = within(lista).getAllByRole("listitem");
    expect(eventos.map((e) => e.getAttribute("data-tipo-evento"))).toEqual(["envio", "reabierto"]);
    expect(eventos[0]).toHaveTextContent("➤");
    expect(eventos[0]).toHaveTextContent(
      "De La Guerra Portugal · DMIP · Unidad de Operativos · 13/11 12:55",
    );
    expect(within(eventos[0]).getByText("«OK»").tagName).toBe("EM");
    expect(eventos[1]).toHaveTextContent("↺");
    expect(screen.getByRole("dialog", { name: /Historial/ })).toHaveTextContent(
      "Aprobación · jornada",
    );
  });
});

describe("Jornada · la Dirección y los departamentos sin Aprobador", () => {
  const JORNADAS_DEL_DIA: NonNullable<Jornada["jornadasDelDia"]> = [
    {
      departamento: "DMIP_OPERATIVOS",
      departamentoNombre: "DMIP · Unidad de Operativos",
      conAprobador: true,
      estado: "EN_REVISION",
      estadoNombre: "En revisión",
      situacion: "EN_REVISION",
      aprobadores: ["Navarrete Jungal Franklin Fernando"],
      enviadoEn: null,
      aprobadoPor: null,
      aprobadoEn: null,
      devueltoPor: null,
    },
    {
      departamento: "DMIP_INSPECCIONES",
      departamentoNombre: "DMIP · Inspecciones Técnicas y Generales",
      conAprobador: false,
      estado: null,
      estadoNombre: null,
      situacion: null,
      aprobadores: [],
      enviadoEn: null,
      aprobadoPor: null,
      aprobadoEn: null,
      devueltoPor: null,
    },
    {
      departamento: "DMIT_INSTRUCTOR",
      departamentoNombre: "DMIT · Instrucción",
      conAprobador: true,
      estado: "DEVUELTO",
      estadoNombre: "Devuelto",
      situacion: "REABIERTA",
      aprobadores: ["Salazar Villavicencio Daniela Shantale"],
      enviadoEn: null,
      aprobadoPor: null,
      aprobadoEn: null,
      devueltoPor: "Salazar Villavicencio Daniela Shantale",
    },
  ];

  it("tarjetas de las tres jornadas y UN aviso con «Asignar aprobador» (2026-12-01)", async () => {
    sesion.user.rolCodes = ["DIRECTOR"];
    sesion.user.apruebaDepartamentos = [];
    sesion.user.permisos = ["usuarios:administrar"];
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaCon(aprobacion("BORRADOR")),
      aprobacion: null,
      departamento: null,
      jornadasDelDia: JORNADAS_DEL_DIA,
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });

    const tarjetas = await screen.findByRole("list", { name: "Jornadas del día" });
    expect(tarjetas).toHaveTextContent("En revisión con Navarrete Jungal");
    expect(tarjetas).toHaveTextContent("Sin aprobador");
    expect(tarjetas).toHaveTextContent("No pasa por aprobación");
    expect(tarjetas).toHaveTextContent("↺ Reabierta");
    expect(tarjetas).toHaveTextContent("Reabierta por Salazar Villavicencio");

    // Un solo aviso para todos los departamentos sin Aprobador.
    const aviso = (await lineaDeAlerta("sin-aprobador")) as HTMLElement;
    expect(aviso).toHaveTextContent("1 departamento sin aprobador");
    expect(aviso).toHaveTextContent(
      "DMIP · Inspecciones Técnicas y Generales: sus operativos no pasan por aprobación.",
    );
    expect(aviso).toHaveAttribute("data-gravedad", "info");
    expect(within(aviso).getByRole("button", { name: "Asignar aprobador" })).toBeInTheDocument();
    sesion.user.permisos = [];
  });

  it("quien llena un solo departamento ve las tarjetas, con la suya resaltada", async () => {
    comoLlena();
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue({
      ...jornadaCon(aprobacion("BORRADOR")),
      departamento: "DMIP_OPERATIVOS",
      jornadasDelDia: JORNADAS_DEL_DIA,
    });
    render(<JornadaDiaPage />, { wrapper: MemoryRouter });

    const tarjetas = await screen.findByRole("list", { name: "Jornadas del día" });
    expect(tarjetas.querySelector("[data-jornada-del-dia='DMIP_OPERATIVOS']")).toHaveAttribute(
      "aria-current",
      "true",
    );
    // El aviso del departamento sin Aprobador es solo de la Dirección.
    expect(screen.queryByText(/su personal en formularios compartidos/)).toBeNull();
  });
});
