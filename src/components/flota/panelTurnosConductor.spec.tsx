/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Administración de flota
 * Archivo: panelTurnosConductor.spec.tsx
 * Responsabilidad: Fijar el panel «Turnos del conductor»: lee el mes del servicio de siempre, cambiar
 *   de mes lo vuelve a pedir, muestra solo lo publicado con su estado, el aviso de hoy y el vacío.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PanelTurnosConductor from "./PanelTurnosConductor.tsx";
import type { CeldaCobertura, MatrizCobertura } from "../../interfaces/Cobertura.ts";
import type { Conductor } from "../../interfaces/Transporte.ts";
import { TurnosConductoresService } from "../../services/turnosConductores.service.ts";

vi.mock("../../services/turnosConductores.service.ts", () => ({
  TurnosConductoresService: { obtenerMatriz: vi.fn() },
}));

const VALOR: Record<string, string | null> = { D: "DIA", N: "NOCHE", L: "LIBRE", V: "VACACIONES", "-": null };

/** La matriz de un mes con el conductor 10: una letra por día desde el 1. */
const matriz = (mes: string, letras: string, estadoMes: MatrizCobertura["estadoMes"] = "PUBLICADO"): MatrizCobertura => {
  const celdas: CeldaCobertura[] = [...letras].map((letra, indice) => {
    const turno = VALOR[letra] ?? null;
    const esAusencia = letra === "V";
    return {
      fecha: `${mes}-${String(indice + 1).padStart(2, "0")}`,
      estado: turno,
      esAusencia,
      publicado: esAusencia || estadoMes === "BORRADOR" ? null : turno,
    };
  });
  return {
    mes,
    dias: celdas.map((uno) => uno.fecha),
    personas: [
      { funcionarioId: 10, nombre: "ESCALERAS KEVIN ANDRES", cargo: null, zonalId: null, zona: "Sur", denominacion: null, avisos: 0, celdas },
    ],
    totales: [],
    estadoMes,
    avisosConfigurados: false,
  } as unknown as MatrizCobertura;
};

const conductor = {
  id: 10,
  nombreCompleto: "ESCALERAS KEVIN ANDRES",
  cedula: "1720476900",
  sector: "SUR",
  vehiculoHabitual: null,
  activo: true,
} as unknown as Conductor;

const montar = (props: Partial<Parameters<typeof PanelTurnosConductor>[0]> = {}) =>
  render(
    <PanelTurnosConductor
      conductor={conductor}
      turnoBase="Día"
      hoy="2026-12-02"
      onCerrar={vi.fn()}
      onEditarEnTurnos={vi.fn()}
      {...props}
    />,
  );

beforeEach(() => {
  vi.clearAllMocks();
});

describe("PanelTurnosConductor", () => {
  it("cabecera estándar y el mes en curso: resumen, aviso de hoy, estado y calendario con ausencias", async () => {
    // El 1 de diciembre de 2026 es martes: D D L V — D L N.
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue(matriz("2026-12", "DDLV-DLN"));
    montar();

    const panel = screen.getByRole("dialog", { name: "Escaleras Kevin Andres" });
    expect(within(panel).getByText("Turnos del conductor")).toBeInTheDocument();
    expect(within(panel).getByText("Sector Sur · Turno base: Día · sin vehículo habitual")).toBeInTheDocument();
    expect(TurnosConductoresService.obtenerMatriz).toHaveBeenCalledWith("2026-12");

    expect(await within(panel).findByText("Publicado")).toBeInTheDocument();
    const resumen = panel.querySelector("[data-resumen-turnos]") as HTMLElement;
    expect(resumen).toHaveTextContent("3Días de turno");
    expect(resumen).toHaveTextContent("1Noches");
    expect(resumen).toHaveTextContent("2Libres");
    expect(resumen).toHaveTextContent("1Sin turno");
    expect(within(panel).getByText(/Hoy \(mié 2\):/)).toHaveTextContent("Hoy (mié 2): turno de día · próximo libre: jue 3");

    const calendario = within(panel).getByRole("grid", { name: "Turnos de diciembre de 2026" });
    expect(within(calendario).getByRole("gridcell", { name: "vie 4: Vacaciones" })).toHaveTextContent("V");
    expect(within(calendario).getByRole("gridcell", { name: "sáb 5: Sin turno" })).toHaveTextContent("—");
    expect(within(calendario).getByRole("gridcell", { name: "mié 2: Día (hoy)" })).toHaveAttribute("data-hoy", "true");
    expect(within(calendario).getByRole("gridcell", { name: "mar 1: Día" })).toHaveClass("ds-turno-pasado");
    expect(within(panel).getByText(/Solo consulta/)).toBeInTheDocument();
  });

  it("cambiar de mes vuelve a pedir la matriz y redibuja el calendario; fuera del mes en curso no hay aviso de hoy", async () => {
    const usuario = userEvent.setup();
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockImplementation(async (mes: string) =>
      mes === "2027-01" ? matriz("2027-01", "NNL", "PUBLICADO_CON_CAMBIOS") : matriz("2026-12", "DDL"),
    );
    montar();
    await screen.findByRole("grid", { name: "Turnos de diciembre de 2026" });

    await usuario.click(screen.getByRole("button", { name: "Mes siguiente" }));
    expect(TurnosConductoresService.obtenerMatriz).toHaveBeenLastCalledWith("2027-01");
    const calendario = await screen.findByRole("grid", { name: "Turnos de enero de 2027" });
    expect(within(calendario).getByRole("gridcell", { name: "vie 1: Noche" })).toBeInTheDocument();
    expect(screen.getByText("Con cambios pendientes")).toBeInTheDocument();
    expect(screen.queryByText(/Hoy \(/)).toBeNull();
  });

  it("un mes sin turnos publicados dice «Aún no hay turnos para <mes>»", async () => {
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue(matriz("2026-12", "DDL", "BORRADOR"));
    montar();
    expect(await screen.findByText("Aún no hay turnos para diciembre de 2026")).toBeInTheDocument();
    expect(screen.queryByRole("grid")).toBeNull();
    expect(screen.queryByText("Publicado")).toBeNull();
  });

  it("«Editar en Turnos del mes ↗» y «Cerrar» avisan a la página", async () => {
    const usuario = userEvent.setup();
    const onEditarEnTurnos = vi.fn();
    const onCerrar = vi.fn();
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockResolvedValue(matriz("2026-12", "D"));
    montar({ onEditarEnTurnos, onCerrar });
    await usuario.click(screen.getByRole("button", { name: "Editar en Turnos del mes ↗" }));
    expect(onEditarEnTurnos).toHaveBeenCalledTimes(1);
    await usuario.keyboard("{Escape}");
    expect(onCerrar).toHaveBeenCalled();
  });
});
