/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: lineaTiempo.spec.tsx
 * Responsabilidad: Verificar la asignación por tramos en la línea de tiempo, el optimizador, el fin
 *                  del día y la hoja de ruta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Se prueban las DECISIONES —qué se pide al servidor, con qué y qué se muestra de su respuesta—, no
 * el maquetado. El veredicto ✓/⚠/✕ y sus motivos son del servidor: aquí se comprueba que se pintan
 * en palabras (regla 6) y tal cual (regla 7), y que la ventana cerrada deja todo en solo lectura.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LineaTiempoTransporte from "./linea/LineaTiempoTransporte.tsx";
import type { Planificacion } from "../../interfaces/Planificacion.ts";

vi.mock("../../services/planificacion.service.ts", () => ({
  PlanificacionService: {
    consultar: vi.fn(),
    evaluar: vi.fn(),
    asignar: vi.fn(),
    asignarTarea: vi.fn(),
    quitar: vi.fn(),
    generarTramos: vi.fn(),
    activar: vi.fn(),
    desactivar: vi.fn(),
    optimizar: vi.fn(),
    confirmar: vi.fn(),
    pedirPriorizacion: vi.fn(),
    finDelDia: vi.fn(),
    guardarFinDelDia: vi.fn(),
    hojaDeRuta: vi.fn(),
    registrarChecklist: vi.fn(),
    registrarKilometraje: vi.fn(),
    registrarVale: vi.fn(),
    cambiarEstadoMantenimiento: vi.fn(),
  },
}));

vi.mock("../../services/traslados.service.ts", () => ({
  TrasladosService: { obtener: vi.fn(), guardar: vi.fn() },
}));

vi.mock("../../utils/banner.util.ts", () => ({
  descargarArchivo: vi.fn(),
}));

import { PlanificacionService } from "../../services/planificacion.service.ts";
import { TrasladosService } from "../../services/traslados.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";

const zonal = (id: number, nombre: string) => ({ id, nombre, sector: "NORTE" });

const PLAN: Planificacion = {
  fecha: "2026-10-07",
  inicioJornada: "05:00",
  ventanaNombramiento: { inicio: 180, fin: 690 },
  ventanasTurno: {
    DIA: { inicio: 60, fin: 780 },
    NOCHE: { inicio: 780, fin: 1500 },
    ECU_NOCHE: { inicio: 900, fin: 1440 },
  },
  operativos: [
    {
      id: 33,
      identificador: "ID-33",
      formulario: "8. Inspecciones",
      horaInicio: "08:00",
      horaFin: "10:00",
      tipoTransporte: "COMPLETO",
      esMacrooperativo: false,
      estadoTransporte: "PENDIENTE",
      departamento: "Inspección · Unidad de Operativos",
      departamentoCodigo: "DMIP_INSPECCIONES",
      zonal: zonal(1, "Eloy Alfaro"),
      funcionarios: [{ id: 9, nombre: "PÉREZ ANA" }],
      bloque: 0,
    },
    {
      id: 34,
      identificador: "ID-34",
      formulario: "8. Inspecciones",
      horaInicio: "10:00",
      horaFin: "12:00",
      tipoTransporte: "COMPLETO",
      esMacrooperativo: false,
      estadoTransporte: "PENDIENTE",
      departamento: "Inspección · Unidad de Operativos",
      departamentoCodigo: "DMIP_INSPECCIONES",
      zonal: zonal(1, "Eloy Alfaro"),
      funcionarios: [{ id: 9, nombre: "PÉREZ ANA" }],
      bloque: 0,
    },
    {
      id: 40,
      identificador: "ID-40",
      formulario: "2. PMO",
      horaInicio: "15:00",
      horaFin: "17:00",
      tipoTransporte: "COMPLETO",
      esMacrooperativo: false,
      estadoTransporte: "ASIGNADO",
      departamento: "Dirección de Operativos",
      departamentoCodigo: "DMIP_OPERATIVOS",
      zonal: zonal(2, "Calderón"),
      funcionarios: [{ id: 10, nombre: "LÓPEZ LUIS" }],
      bloque: null,
    },
  ],
  bloques: [{ operativoIds: [33, 34], funcionarioIds: [9], enCadena: true }],
  tramos: [
    {
      id: 900,
      operativoId: 40,
      identificador: "ID-40",
      tipo: "COMPLETO",
      horaInicio: "15:00",
      horaFin: "17:00",
      cruzaMedianoche: false,
      conductorId: 1,
      conductor: "VIVANCO JORGE",
      vehiculoId: 5,
      placa: "PMA7892",
      zonalOrigen: zonal(2, "Calderón"),
      zonalDestino: zonal(2, "Calderón"),
      compartidoConTramoId: null,
      descripcion: null,
    },
  ],
  conductores: [
    {
      id: 1,
      nombre: "VIVANCO JORGE",
      sector: "NORTE",
      tipoContrato: "OCASIONAL",
      parqueaderoAutorizado: true,
      actaVigente: true,
      turno: "DIA",
      activado: false,
      ausente: false,
      ultimoFinAyer: null,
      vehiculoHabitualId: 5,
    },
    {
      id: 2,
      nombre: "MORA PABLO",
      sector: "SUR",
      tipoContrato: "NOMBRAMIENTO",
      parqueaderoAutorizado: false,
      actaVigente: false,
      turno: "DIA",
      activado: false,
      ausente: false,
      ultimoFinAyer: 60,
      vehiculoHabitualId: null,
    },
    {
      id: 3,
      nombre: "RUIZ ELENA",
      sector: "NORTE",
      tipoContrato: "OCASIONAL",
      parqueaderoAutorizado: false,
      actaVigente: false,
      turno: "LIBRE",
      activado: false,
      ausente: false,
      ultimoFinAyer: null,
      vehiculoHabitualId: null,
    },
  ],
  vehiculos: [
    { id: 5, placa: "PMA7892", asientos: 4, enTaller: false, amaneceEn: null, llevadoPor: null, avisoCombustible: true },
    { id: 6, placa: "PMB1111", asientos: 4, enTaller: true, amaneceEn: null },
  ],
};

const pintar = (soloLectura = false) =>
  render(
    <LineaTiempoTransporte
      fecha="2026-10-07"
      soloLectura={soloLectura}
      ubicaciones={[{ id: 1, nombre: "Matriz", activo: true, garajeAutorizado: true }]}
    />,
  );

describe("Asignación de transporte · línea de tiempo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(PlanificacionService.consultar).mockResolvedValue(PLAN);
    vi.mocked(TrasladosService.obtener).mockRejectedValue(new Error("403"));
    vi.mocked(PlanificacionService.evaluar).mockResolvedValue([
      { conductorId: 1, nombre: "VIVANCO JORGE", estado: "OK", motivos: [], costo: 10, vehiculoId: 5 },
      {
        conductorId: 2,
        nombre: "MORA PABLO",
        estado: "DURO",
        motivos: [{ codigo: "NOMBRAMIENTO_FUERA_DE_HORARIO", mensaje: "Es de nombramiento y termina a las 16H30.", tipo: "DURO" }],
        costo: 0,
        vehiculoId: null,
      },
    ]);
  });

  it("los KPIs cuentan cubiertos, conductores en uso y vehículos hábiles (flota − taller)", async () => {
    pintar();
    expect(await screen.findByText("1 de 3")).toBeInTheDocument();
    expect(screen.getByText("Flota 2 − taller 1")).toBeInTheDocument();
  });

  it("«Por cubrir» agrupa por zonal y marca la cadena del funcionario", async () => {
    pintar();
    const panel = await screen.findByRole("region", { name: "Por cubrir" });
    expect(within(panel).getByText("Eloy Alfaro")).toBeInTheDocument();
    expect(within(panel).getByText("Cadena")).toBeInTheDocument();
    expect(within(panel).getByText(/ID-33 · ID-34/)).toBeInTheDocument();
    // Versión consolidada (2026-10-06): la pista va a la vista y la unidad, en palabras (nunca el código).
    expect(within(panel).getByText("Elija uno y pulse la fila del conductor.")).toBeInTheDocument();
    expect(within(panel).getByText("Inspección · Unidad de Operativos")).toBeInTheDocument();
    expect(within(panel).queryByText("DMIP_INSPECCIONES")).toBeNull();
  });

  it("hora local: el turno D 06:00–17:00 con la jornada a las 05:00 llega como {60, 720} y se dibuja 06H00–17H00, sin reconvertir", async () => {
    vi.mocked(PlanificacionService.consultar).mockResolvedValue({
      ...PLAN,
      ventanasTurno: { ...PLAN.ventanasTurno!, DIA: { inicio: 60, fin: 720 } },
      ventanaNombramiento: { inicio: 180, fin: 690 },
    });
    pintar();

    const fila = await screen.findByTestId("fila-conductor-1");
    expect(within(fila).getByTitle("Franja de su turno · 06H00–17H00")).toBeInTheDocument();
    // Nombramiento: el límite cae a las 16H30 (690 min desde las 05H00).
    expect(
      within(screen.getByTestId("fila-conductor-2")).getByTitle("Límite del nombramiento · 16H30"),
    ).toBeInTheDocument();
  });

  it("elegir un bloque pide la evaluación y pinta ✓ y ✕ con su motivo en palabras", async () => {
    const usuario = userEvent.setup();
    pintar();
    await usuario.click(await screen.findByRole("button", { name: /ID-33 · ID-34/ }));

    expect(PlanificacionService.evaluar).toHaveBeenCalledWith("2026-10-07", [33, 34], undefined);
    expect(await screen.findByText(/✓ Disponible/)).toBeInTheDocument();
    expect(screen.getByText(/✕ No puede/)).toBeInTheDocument();
    expect(screen.getByText("Es de nombramiento y termina a las 16H30.")).toBeInTheDocument();
    // El ✕ no ofrece asignar.
    expect(screen.queryByRole("button", { name: "Asignar a MORA PABLO" })).toBeNull();
  });

  it("clic en «Asignar» de una fila ✓ asigna el bloque con el vehículo sugerido", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.asignar).mockResolvedValue();
    pintar();
    await usuario.click(await screen.findByRole("button", { name: /ID-33 · ID-34/ }));
    await usuario.click(await screen.findByRole("button", { name: "Asignar a VIVANCO JORGE" }));

    expect(PlanificacionService.asignar).toHaveBeenCalledWith({
      fecha: "2026-10-07",
      operativoIds: [33, 34],
      conductorId: 1,
      vehiculoId: 5,
    });
  });

  it("un 409 muestra los motivos del servidor tal cual", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.asignar).mockRejectedValue({
      status: 409,
      originalError: {
        response: {
          data: {
            statusCode: 409,
            codigo: "ASIGNACION_NO_VIABLE",
            mensaje: "La asignación no es viable.",
            detalles: { motivos: [{ codigo: "NO_LLEGA", mensaje: "No llega desde Calderón." }] },
          },
        },
      },
    });
    pintar();
    await usuario.click(await screen.findByRole("button", { name: /ID-33 · ID-34/ }));
    await usuario.click(await screen.findByRole("button", { name: "Asignar a VIVANCO JORGE" }));

    expect(await screen.findByText("La asignación no es viable.")).toBeInTheDocument();
    expect(screen.getByText(/No llega desde Calderón\./)).toBeInTheDocument();
  });

  it("clic en un tramo asignado permite quitarlo", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.quitar).mockResolvedValue();
    pintar();
    await usuario.click(await screen.findByRole("button", { name: "ID-40 · Completo" }));
    await usuario.click(screen.getByRole("button", { name: "Quitar" }));

    expect(PlanificacionService.quitar).toHaveBeenCalledWith(900);
  });

  it("activar un libre exige motivo", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.activar).mockResolvedValue();
    pintar();
    await usuario.click(await screen.findByRole("button", { name: "Activar a RUIZ ELENA" }));

    const activar = screen.getByRole("button", { name: "Activar" });
    expect(activar).toBeDisabled();
    await usuario.type(screen.getByLabelText("Motivo de la activación"), "Falta un conductor del norte");
    await usuario.click(activar);

    expect(PlanificacionService.activar).toHaveBeenCalledWith(
      "2026-10-07",
      3,
      "Falta un conductor del norte",
    );
  });

  it("«Cubrir al máximo» muestra la propuesta; confirmar la aplica y «Pedir priorización» escala lo sin recurso", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.optimizar).mockResolvedValue({
      estrategia: "dificultad",
      cubiertos: 2,
      total: 3,
      avisos: 0,
      asignaciones: [
        {
          tramoIds: [901, 902],
          operativoIds: [33, 34],
          identificadores: ["ID-33", "ID-34"],
          conductorId: 1,
          conductor: "VIVANCO JORGE",
          vehiculoId: 5,
          placa: "PMA7892",
          avisos: [],
        },
      ],
      activaciones: [],
      compartidos: [],
      sinRecurso: [{ operativoId: 40, identificador: "ID-40", tramoIds: [900], motivo: "Ningún conductor llega." }],
    });
    vi.mocked(PlanificacionService.confirmar).mockResolvedValue({
      aplicadas: 1,
      omitidas: [],
      activados: [],
      compartidos: 0,
      compartidosOmitidos: [],
    });
    vi.mocked(PlanificacionService.pedirPriorizacion).mockResolvedValue({
      solicitudId: 1,
      creada: true,
      rolRequerido: "DMIP_OPERATIVOS",
      estado: "SOLICITADA",
      observacion: null,
    });
    pintar();
    await usuario.click(await screen.findByRole("button", { name: /Cubrir al máximo/ }));

    // «Activar libres» nace ENCENDIDO desde el 2026-10-06.
    expect(PlanificacionService.optimizar).toHaveBeenCalledWith("2026-10-07", true, true);
    expect(await screen.findByText(/Cubiertos 2 de 3/)).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Pedir priorización" }));
    expect(PlanificacionService.pedirPriorizacion).toHaveBeenCalledWith(40, "Ningún conductor llega.");
    expect(await screen.findByText("Solicitud enviada a DMIP_OPERATIVOS")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Confirmar" }));
    await waitFor(() => expect(PlanificacionService.confirmar).toHaveBeenCalled());
    expect(await screen.findByText(/Aplicadas 1/)).toBeInTheDocument();
  });

  it("ningún botón queda gris sin motivo: el `title` dice por qué (2026-10-06)", async () => {
    render(
      <LineaTiempoTransporte
        fecha="2026-10-07"
        soloLectura
        motivoBloqueo="Disponible a las 15H00"
        ubicaciones={[]}
      />,
    );

    const cubrir = await screen.findByRole("button", { name: /Cubrir al máximo/ });
    expect(cubrir).toBeDisabled();
    expect(cubrir).toHaveAttribute("title", "Cubrir al máximo: Disponible a las 15H00");
    expect(screen.getByRole("button", { name: "Activar a RUIZ ELENA" })).toHaveAttribute(
      "title",
      "Disponible a las 15H00",
    );
  });

  it("sin plan para el día, el estado vacío dice cuándo llegan los operativos", async () => {
    vi.mocked(PlanificacionService.consultar).mockRejectedValueOnce({
      originalError: { response: { data: { statusCode: 404, mensaje: "No hay planificación." } } },
    });
    pintar();

    expect(
      await screen.findByText(
        "Cuando el cuadro del 07/10 esté aprobado, aquí verá los operativos para asignar.",
      ),
    ).toBeInTheDocument();
  });

  it("con plan pero SIN operativos no pinta la línea de tiempo: solo el estado vacío", async () => {
    vi.mocked(PlanificacionService.consultar).mockResolvedValueOnce({ ...PLAN, operativos: [] });
    pintar();

    expect(
      await screen.findByText(
        "Cuando el cuadro del 07/10 esté aprobado, aquí verá los operativos para asignar.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cubrir al máximo/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Activar a/ })).toBeNull();
  });

  it("con la ventana cerrada no se asigna, no se activa ni se optimiza", async () => {
    const usuario = userEvent.setup();
    pintar(true);
    await usuario.click(await screen.findByRole("button", { name: /ID-33 · ID-34/ }));
    await screen.findByText(/✓ Disponible/);

    expect(screen.queryByRole("button", { name: "Asignar a VIVANCO JORGE" })).toBeNull();
    expect(screen.getByRole("button", { name: /Cubrir al máximo/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Activar a RUIZ ELENA" })).toBeDisabled();
  });

  it("«Fin del día» muestra la continuidad y el error de domicilio sin acta tal cual", async () => {
    const usuario = userEvent.setup();
    vi.mocked(PlanificacionService.finDelDia).mockResolvedValue([
      {
        vehiculoId: 5,
        placa: "PMA7892",
        tipo: "DOMICILIO",
        ubicacionId: null,
        ubicacion: null,
        conductorId: 1,
        tarde: true,
        motivo: "Termina tarde y tiene parqueadero.",
        continuidad: "Mismo conductor y vehículo mañana.",
        declarada: null,
        avisoCombustible: true,
      },
    ]);
    vi.mocked(PlanificacionService.guardarFinDelDia).mockResolvedValue({
      guardadas: 0,
      errores: [{ vehiculoId: 5, motivo: "El conductor no tiene acta de parqueadero vigente." }],
    });
    pintar();
    await usuario.click(await screen.findByRole("button", { name: /Fin del día/ }));

    expect(await screen.findByText("Mismo conductor y vehículo mañana.")).toBeInTheDocument();
    expect(screen.getAllByText(/Dejar con combustible para el siguiente turno/).length).toBeGreaterThan(0);

    await usuario.click(screen.getByRole("button", { name: "Guardar guardas" }));
    expect(
      await screen.findByText("El conductor no tiene acta de parqueadero vigente."),
    ).toBeInTheDocument();
  });

  it("«Hoja de ruta» descarga el PDF del vehículo (insumo de la orden oficial)", async () => {
    const usuario = userEvent.setup();
    const pdf = new Blob(["%PDF"], { type: "application/pdf" });
    vi.mocked(PlanificacionService.hojaDeRuta).mockResolvedValue(pdf);
    pintar();
    const fila = await screen.findByTestId("fila-conductor-1");
    await usuario.click(within(fila).getByRole("button", { name: "Hoja de ruta" }));

    expect(PlanificacionService.hojaDeRuta).toHaveBeenCalledWith("2026-10-07", 5);
    await waitFor(() =>
      expect(descargarArchivo).toHaveBeenCalledWith(pdf, "hoja-ruta-PMA7892-2026-10-07.pdf"),
    );
    expect(
      screen.getAllByText(/la orden de movilización oficial y su número se emiten en el sistema de órdenes de movilización/i).length,
    ).toBeGreaterThan(0);
  });
});
