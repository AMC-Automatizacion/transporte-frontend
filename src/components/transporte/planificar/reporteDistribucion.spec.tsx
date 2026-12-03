/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Reporte de distribución
 * Archivo: reporteDistribucion.spec.tsx
 * Responsabilidad: Fijar la vista «Reporte de distribución» del paso 4: la vista previa del modelo del
 *   servidor (título, cambio de custodio, taller, sin cubrir), las descargas y las notas y citas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ReporteDistribucion from "./ReporteDistribucion.tsx";
import type { ModeloDistribucion } from "../../../interfaces/Distribucion.ts";
import type { ResumenJornadaDaf } from "../../../interfaces/JornadaDaf.ts";
import { DistribucionService } from "../../../services/distribucion.service.ts";

vi.mock("../../../services/distribucion.service.ts", () => ({
  DistribucionService: {
    modelo: vi.fn(),
    excelDelDia: vi.fn(),
    excelDelMes: vi.fn(),
    pdfDelDia: vi.fn(),
    notas: vi.fn(),
    agregarNota: vi.fn(),
    quitarNota: vi.fn(),
  },
}));
vi.mock("../../../utils/banner.util.ts", () => ({ descargarArchivo: vi.fn() }));

const MODELO: ModeloDistribucion = {
  fecha: "2026-12-03",
  titulo: "DISTRIBUCIÓN PERSONAL - VEHICULAR JUEVES 03 DE DICIEMBRE 2026",
  hoja: "3 DICIEMBRE",
  filas: [
    {
      dia: { conductor: "Vinueza Christian", domicilio: "SUR", placa: "PMA-7893", actividad: ["ELOY ALFARO", "09H00 A 13H00"] },
      coordinacion: { texto: "COORDINAR RECEPCIÓN CONFORME ASIGNACIÓN", custodio: true },
      cambioCustodio: "ENTREGA A DOMINGUEZ TAPIA JOSE STALIN",
      noche: { conductor: "Dominguez Tapia Jose Stalin", domicilio: "SUR", placa: "PMA-7893", actividad: ["ECU NOCHE", "18H00 A 01H00"] },
    },
    {
      dia: { conductor: "Castro Marcos", domicilio: "NORTE", placa: "PMA-7056", actividad: ["CHOCO ANDINO", "08H00 A 12H00"] },
      coordinacion: { texto: "DEJAR VEHÍCULO EN CALDERÓN", custodio: false },
      cambioCustodio: null,
      noche: null,
    },
  ],
  supervisor: { nombre: "PABLO OSORIO", placa: "PMA-9211" },
  horarios: { dia: "08H00 - 16H30", noche: "17H30 A 02H00" },
  sinAsignar: [{ placa: "PMA-7901", ubicacion: "TALLER", taller: true }],
  totalVehiculos: 25,
  citas: [],
  notas: [],
  sinCubrir: ["OCL-001 · LA MARISCAL · 10H00 A 12H00"],
};

const resumen = {
  conductores: [{ id: 1, nombre: "DOMINGUEZ TAPIA JOSE STALIN" }],
  vehiculos: { lista: [{ id: 15, placa: "PMA-7550" }] },
} as unknown as ResumenJornadaDaf;

const montar = (onAviso = vi.fn()) =>
  render(<ReporteDistribucion fecha="2026-12-03" resumen={resumen} onAviso={onAviso} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(DistribucionService.modelo).mockResolvedValue(MODELO);
  vi.mocked(DistribucionService.notas).mockResolvedValue([]);
  vi.mocked(DistribucionService.excelDelDia).mockResolvedValue(new Blob());
  vi.mocked(DistribucionService.excelDelMes).mockResolvedValue(new Blob());
  vi.mocked(DistribucionService.pdfDelDia).mockResolvedValue(new Blob());
});

describe("ReporteDistribucion", () => {
  it("la vista previa dice el título, el cambio de custodio, el taller y lo sin cubrir", async () => {
    montar();
    expect(await screen.findByText(MODELO.titulo, { selector: "[data-titulo-reporte]" })).toBeInTheDocument();
    const filas = document.querySelectorAll("[data-fila-distribucion]");
    expect(filas).toHaveLength(2);
    expect(within(filas[0] as HTMLElement).getByText("ENTREGA A DOMINGUEZ TAPIA JOSE STALIN")).toBeInTheDocument();
    expect(filas[0].querySelector("[data-coordinacion]")).toHaveAttribute("data-coordinacion", "custodio");
    expect(filas[1].querySelector("[data-coordinacion]")).toHaveAttribute("data-coordinacion", "guarda");
    expect(screen.getByText("TALLER")).toHaveClass("bg-warning");
    expect(screen.getByText("TOTAL 25 VEHÍCULOS")).toBeInTheDocument();
    expect(document.querySelector("[data-sin-cubrir]")).toHaveTextContent("OCL-001 · LA MARISCAL · 10H00 A 12H00");
  });

  it("descarga el Excel del día, el del mes y el PDF", async () => {
    const usuario = userEvent.setup();
    montar();
    await screen.findByText(MODELO.titulo, { selector: "[data-titulo-reporte]" });
    await usuario.click(screen.getByRole("button", { name: "Descargar Excel del día" }));
    await usuario.click(screen.getByRole("button", { name: "Excel del mes" }));
    await usuario.click(screen.getByRole("button", { name: "PDF" }));
    expect(DistribucionService.excelDelDia).toHaveBeenCalledWith("2026-12-03");
    expect(DistribucionService.excelDelMes).toHaveBeenCalledWith("2026-12");
    expect(DistribucionService.pdfDelDia).toHaveBeenCalledWith("2026-12-03");
  });

  it("agregar una cita de taller la guarda por jornada y vuelve a pedir el reporte", async () => {
    const usuario = userEvent.setup();
    const onAviso = vi.fn();
    vi.mocked(DistribucionService.agregarNota).mockResolvedValue({
      id: 9,
      tipo: "CITA",
      conductor: "DOMINGUEZ TAPIA JOSE STALIN",
      placa: "PMA-7550",
      detalle: "Cita Ambacar 08:00",
    });
    montar(onAviso);
    await screen.findByText(MODELO.titulo, { selector: "[data-titulo-reporte]" });

    await usuario.click(screen.getByRole("button", { name: "Agregar nota o cita de taller" }));
    const modal = screen.getByRole("dialog", { name: "Agregar nota o cita de taller" });
    await usuario.selectOptions(within(modal).getByLabelText("Conductor"), "DOMINGUEZ TAPIA JOSE STALIN");
    await usuario.selectOptions(within(modal).getByLabelText("Placa"), "PMA-7550");
    await usuario.type(within(modal).getByLabelText(/Detalle/), "Cita Ambacar 08:00");
    await usuario.click(within(modal).getByRole("button", { name: "Agregar" }));

    expect(DistribucionService.agregarNota).toHaveBeenCalledWith("2026-12-03", {
      tipo: "CITA",
      conductor: "DOMINGUEZ TAPIA JOSE STALIN",
      placa: "PMA-7550",
      detalle: "Cita Ambacar 08:00",
    });
    await waitFor(() => expect(DistribucionService.modelo).toHaveBeenCalledTimes(2));
    expect(onAviso).toHaveBeenCalledWith("Cita de taller agregada al reporte.");
  });
});
