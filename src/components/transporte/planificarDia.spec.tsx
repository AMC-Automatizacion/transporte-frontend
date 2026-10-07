/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día
 * Archivo: planificarDia.spec.tsx
 * Responsabilidad: Verificar «Antes de asignar», la capacidad calculada y los motivos de lo deshabilitado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Se prueban DECISIONES: qué ítem se da por listo y con qué enlace se resuelve; que confirmar la
 * capacidad envía lo calculado; que corregirla exige observación —y que el rechazo del servidor
 * se muestra tal cual (regla 7)—; y que ningún botón queda gris sin decir por qué.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AntesDeAsignar from "./AntesDeAsignar.tsx";
import KpiCapacidad from "./linea/KpiCapacidad.tsx";
import type { PreparacionTransporte } from "../../interfaces/Transporte.ts";
import { textoDeVentana } from "../../utils/ventanaCarga.util.ts";

vi.mock("../../services/transporte.service.ts", () => ({
  TransporteService: {
    consultarPreparacion: vi.fn(),
    consultarCapacidadCalculada: vi.fn(),
    declararCapacidad: vi.fn(),
  },
}));

import { TransporteService } from "../../services/transporte.service.ts";

const LISTA: PreparacionTransporte = {
  fecha: "2026-10-07",
  cuadro: { existe: true, estado: "APROBADO", operativos: 12, listo: true },
  turnos: { cargados: true, conductoresActivos: 8, conductoresConTurno: 8, estadoMes: "PUBLICADO", publicados: true },
  conductoresIncompletos: [],
};

const pintarAntes = (
  momento: "DENTRO" | "ANTES" | "DESPUES" = "DENTRO",
  horario: {
    horaApertura: string;
    horaCierre: string;
    motivoApertura?: string | null;
  } = { horaApertura: "15H00", horaCierre: "16H30" },
) =>
  render(
    <MemoryRouter>
      <AntesDeAsignar
        fecha="2026-10-07"
        momento={momento}
        cuentaAtras={{ minutosRestantes: 42, urgencia: "HOLGADA", tiempo: "42 min", texto: "para el cierre" }}
        horaApertura={horario.horaApertura}
        horaCierre={horario.horaCierre}
        motivoApertura={horario.motivoApertura ?? null}
        cargandoVentana={false}
      />
    </MemoryRouter>,
  );

describe("Planificar el día · «Antes de asignar»", () => {
  beforeEach(() => vi.clearAllMocks());

  it("con todo en regla se repliega a una sola línea «Todo listo para asignar»", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue(LISTA);
    pintarAntes();

    expect(await screen.findByText(/Todo listo para asignar/)).toBeInTheDocument();
    // Desplegable: los cuatro ítems siguen ahí, con su estado en palabras (regla 6).
    expect(screen.getByText(/Cuadro del 07\/10 aprobado: 12 operativos/)).toBeInTheDocument();
    expect(screen.getByText(/Ventana abierta: cierra en 42 min/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Antes de asignar" })).toBeNull();
  });

  it("cuadro sin aprobar: lo dice como pendiente", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({
      ...LISTA,
      cuadro: { existe: true, estado: "ABIERTO", operativos: 3, listo: false },
    });
    pintarAntes();

    const panel = await screen.findByRole("region", { name: "Antes de asignar" });
    expect(within(panel).getByText(/El cuadro del 07\/10 aún no está aprobado \(abierto\)/)).toBeInTheDocument();
  });

  it("sin cuadro: «Aún no hay cuadro»", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({
      ...LISTA,
      cuadro: { existe: false, estado: null, operativos: 0, listo: false },
    });
    pintarAntes();

    expect(await screen.findByText(/Aún no hay cuadro para el 07\/10/)).toBeInTheDocument();
  });

  it("turnos sin cargar: enlace «Cargar turnos del mes» con la fecha", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({
      ...LISTA,
      turnos: { cargados: false, conductoresActivos: 8, conductoresConTurno: 2 },
    });
    pintarAntes();

    const enlace = await screen.findByRole("link", { name: "Cargar turnos del mes" });
    expect(enlace).toHaveAttribute(
      "href",
      "/home/administracion/turnos-conductores?fecha=2026-10-07",
    );
    expect(screen.getByText(/Faltan los turnos del mes: 2 de 8/)).toBeInTheDocument();
  });

  it("turnos cargados en BORRADOR: «⚠ Turnos sin publicar» con «Publicar turnos del mes», y no cuentan como listos", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({
      ...LISTA,
      turnos: { cargados: true, conductoresActivos: 8, conductoresConTurno: 8, estadoMes: "BORRADOR", publicados: false },
    });
    pintarAntes();

    const panel = await screen.findByRole("region", { name: "Antes de asignar" });
    expect(within(panel).getByRole("heading", { name: "Antes de asignar · 3 de 4 listos" })).toBeInTheDocument();
    expect(within(panel).getByText(/Turnos sin publicar: 8 de 8/)).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: "Publicar turnos del mes" })).toHaveAttribute(
      "href",
      "/home/administracion/turnos-conductores?fecha=2026-10-07",
    );
  });

  it("ventana aún no abierta: «Abre a las 15H00»", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue(LISTA);
    pintarAntes("ANTES");

    expect(await screen.findByText(/Abre a las 15H00/)).toBeInTheDocument();
    // Sin «Pendiente:»: el estado lo dice el ⚠ y, para el lector de pantalla, «Falta:» (regla 6).
    expect(screen.queryByText(/Pendiente:/)).toBeNull();
    expect(screen.getByText(/Falta:/)).toBeInTheDocument();
  });

  it("UN solo horario con su motivo (bug 2026-10-06): «Abre a las 18H25, cuando cierra el registro de operativos», sin «15H00»", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue(LISTA);
    const { container } = pintarAntes("ANTES", {
      horaApertura: "18H25",
      horaCierre: "18H28",
      motivoApertura: "cuando cierra el registro de operativos",
    });

    expect(
      await screen.findByText(
        /Abre a las 18H25, cuando cierra el registro de operativos/,
      ),
    ).toBeInTheDocument();
    expect(container.textContent).not.toContain("15H00");
  });

  it("conductores incompletos: cada uno enlaza a su edición y dice qué le falta", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({
      ...LISTA,
      conductoresIncompletos: [{ id: 10, nombre: "PÉREZ JUAN", faltan: ["sector", "parqueadero"] }],
    });
    pintarAntes();

    const enlace = await screen.findByRole("link", { name: "Completar datos de PÉREZ JUAN" });
    expect(enlace).toHaveClass("btn", "btn-sm");
    expect(enlace).toHaveAttribute("href", "/home/administracion/flota?conductor=10");
    expect(screen.getByText(/falta sector, parqueadero/)).toBeInTheDocument();
    expect(screen.getByText(/1 conductor sin datos completos/)).toBeInTheDocument();
  });

  it.each([
    // [descripción, preparación, momento, listos]
    ["nada listo", { cuadro: { existe: false, estado: null, operativos: 0, listo: false }, turnos: { cargados: false, conductoresActivos: 8, conductoresConTurno: 0 }, conductoresIncompletos: [{ id: 1, nombre: "A", faltan: ["sector"] }] }, "ANTES", 0],
    ["solo el cuadro", { turnos: { cargados: false, conductoresActivos: 8, conductoresConTurno: 0 }, conductoresIncompletos: [{ id: 1, nombre: "A", faltan: ["sector"] }] }, "ANTES", 1],
    ["cuadro y turnos", { conductoresIncompletos: [{ id: 1, nombre: "A", faltan: ["sector"] }] }, "ANTES", 2],
    ["todo menos la ventana", {}, "ANTES", 3],
  ] as const)("título «Antes de asignar · N de 4 listos»: %s", async (_d, cambios, momento, listos) => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue({ ...LISTA, ...cambios } as PreparacionTransporte);
    const onListaVisible = vi.fn();
    render(
      <MemoryRouter>
        <AntesDeAsignar
          fecha="2026-10-07"
          momento={momento}
          cuentaAtras={null}
          horaApertura="15H00"
          horaCierre="16H30"
          cargandoVentana={false}
          onListaVisible={onListaVisible}
        />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: `Antes de asignar · ${listos} de 4 listos` }),
    ).toBeInTheDocument();
    // Cada ítem dice su estado en texto (regla 6): «Listo:» o «Falta:».
    expect(screen.queryAllByText(/^Listo:/)).toHaveLength(listos);
    expect(screen.queryAllByText(/^Falta:/)).toHaveLength(4 - listos);
    // Con la lista a la vista, la página oculta el banner de estado.
    await waitFor(() => expect(onListaVisible).toHaveBeenLastCalledWith(true));
  });

  it("4 de 4: se repliega y avisa que la lista ya no está a la vista", async () => {
    vi.mocked(TransporteService.consultarPreparacion).mockResolvedValue(LISTA);
    const onListaVisible = vi.fn();
    render(
      <MemoryRouter>
        <AntesDeAsignar
          fecha="2026-10-07"
          momento="DENTRO"
          cuentaAtras={null}
          horaApertura="15H00"
          horaCierre="16H30"
          cargandoVentana={false}
          onListaVisible={onListaVisible}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Todo listo para asignar/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Antes de asignar ·/ })).toBeNull();
    await waitFor(() => expect(onListaVisible).toHaveBeenLastCalledWith(false));
  });

  it("el mensaje de la ventana distingue antes, durante y después", () => {
    expect(textoDeVentana("DESPUES", null, "15H00", "16H30")).toEqual({
      ok: false,
      texto: "La ventana cerró a las 16H30",
    });
    expect(textoDeVentana("SIN_RESTRICCION", null, null, null).ok).toBe(true);
    expect(
      textoDeVentana(
        "ANTES",
        null,
        "18H25",
        "18H28",
        "cuando cierra el registro de operativos",
      ),
    ).toEqual({
      ok: false,
      texto: "Abre a las 18H25, cuando cierra el registro de operativos",
    });
  });
});

const CALCULADA = {
  fecha: "2026-10-07",
  calculada: { conductoresHabiles: 7, vehiculosHabiles: 5 },
  detalle: { conductoresConTurno: 8, conductoresAusentes: 2, libresActivados: 1, flota: 6, enTaller: 1 },
  declarada: null,
};

describe("Planificar el día · capacidad calculada", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(TransporteService.consultarCapacidadCalculada).mockResolvedValue(CALCULADA);
    vi.mocked(TransporteService.declararCapacidad).mockResolvedValue(
      {} as Awaited<ReturnType<typeof TransporteService.declararCapacidad>>,
    );
  });

  it("muestra lo calculado con su desglose, y «Confirmar» guarda exactamente eso", async () => {
    const usuario = userEvent.setup();
    render(<KpiCapacidad fecha="2026-10-07" soloLectura={false} motivoBloqueo={null} />);

    expect(await screen.findByText("Con turno 8 − ausentes 2 + libres activados 1")).toBeInTheDocument();
    expect(screen.getByText("Flota 6 − en taller 1")).toBeInTheDocument();
    expect(screen.getByText("Sin confirmar")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(TransporteService.declararCapacidad).toHaveBeenCalledWith("2026-10-07", {
      conductoresHabiles: 7,
      vehiculosHabiles: 5,
    });
  });

  it("ya confirmada, lo dice", async () => {
    vi.mocked(TransporteService.consultarCapacidadCalculada).mockResolvedValue({
      ...CALCULADA,
      declarada: { conductoresHabiles: 7, vehiculosHabiles: 5, observacion: null, declaradoEn: "2026-10-06T20:00:00Z" },
    });
    render(<KpiCapacidad fecha="2026-10-07" soloLectura={false} motivoBloqueo={null} />);

    expect(await screen.findByText("Capacidad confirmada")).toBeInTheDocument();
  });

  it("«Corregir» exige observación de al menos 5 caracteres antes de enviar", async () => {
    const usuario = userEvent.setup();
    render(<KpiCapacidad fecha="2026-10-07" soloLectura={false} motivoBloqueo={null} />);

    await usuario.click(await screen.findByRole("button", { name: "Corregir" }));
    const vehiculos = screen.getByLabelText("Vehículos hábiles");
    await usuario.clear(vehiculos);
    await usuario.type(vehiculos, "4");
    await usuario.type(screen.getByLabelText(/Observación/), "dos");
    await usuario.click(screen.getByRole("button", { name: "Guardar corrección" }));

    expect(screen.getByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(TransporteService.declararCapacidad).not.toHaveBeenCalled();

    await usuario.type(screen.getByLabelText(/Observación/), " vehículos sin llantas");
    await usuario.click(screen.getByRole("button", { name: "Guardar corrección" }));
    expect(TransporteService.declararCapacidad).toHaveBeenCalledWith("2026-10-07", {
      conductoresHabiles: 7,
      vehiculosHabiles: 4,
      observacion: "dos vehículos sin llantas",
    });
  });

  it("el 400 del servidor se muestra tal cual (regla 7)", async () => {
    const usuario = userEvent.setup();
    const mensaje =
      "Para corregir la capacidad calculada escriba una observación (calculado: 7 conductores y 5 vehículos).";
    vi.mocked(TransporteService.declararCapacidad).mockRejectedValue({
      originalError: {
        response: {
          data: { statusCode: 400, codigo: "VALIDACION", mensaje },
        },
      },
    });
    render(<KpiCapacidad fecha="2026-10-07" soloLectura={false} motivoBloqueo={null} />);

    await usuario.click(await screen.findByRole("button", { name: "Corregir" }));
    await usuario.type(screen.getByLabelText(/Observación/), "capacitación");
    await usuario.click(screen.getByRole("button", { name: "Guardar corrección" }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
  });

  it("con la ventana cerrada, Confirmar y Corregir dicen por qué no están disponibles", async () => {
    render(
      <KpiCapacidad fecha="2026-10-07" soloLectura motivoBloqueo="Disponible a las 15H00" />,
    );

    const confirmar = await screen.findByRole("button", { name: "Confirmar" });
    expect(confirmar).toBeDisabled();
    expect(confirmar).toHaveAttribute("title", "Disponible a las 15H00");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Corregir" })).toHaveAttribute(
        "title",
        "Disponible a las 15H00",
      ),
    );
  });
});
