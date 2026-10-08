/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: adminVentanasRn56.spec.tsx
 * Responsabilidad: Verificar que RN-56 se ve como ERROR de configuración y que el 400 se muestra tal cual.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * El bug del 2026-10-06: la DAF podía quedar abriendo antes de que cerrara el registro de
 * operativos y nadie lo veía. Desde entonces el servidor lo rechaza al guardar (400) y expone
 * las incoherencias vigentes; esta pantalla las pinta como `alert alert-error`, y el modal de la
 * DAF dice desde qué hora puede empezar.
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useCatalogoRoles.ts", () => ({
  useCatalogoRoles: () => ({ nombreDe: (rol: string) => rol }),
}));

vi.mock("../hooks/usePermiso.ts", () => ({
  usePermiso: () => true,
}));

vi.mock("../services/administracion.service.ts", () => ({
  AdministracionService: {
    listarParametros: vi.fn(),
    listarVentanas: vi.fn(),
    erroresConfiguracionVentanas: vi.fn(),
    actualizarParametro: vi.fn(),
    actualizarVentana: vi.fn(),
  },
}));

import AdminVentanasPage from "./AdminVentanasPage.tsx";
import ModalVentana from "../components/administracion/ModalVentana.tsx";
import type { VentanaCarga } from "../interfaces/Administracion.ts";
import { AdministracionService } from "../services/administracion.service.ts";

const ventanaDaf = (parcial: Partial<VentanaCarga> = {}): VentanaCarga =>
  ({
    rol: "DAF",
    tipo: "DIARIO",
    diaApertura: null,
    horaApertura: "18:25",
    diaCierre: null,
    horaCierre: "18:28",
    zonaHoraria: "America/Guayaquil",
    mensajeCierre:
      "La ventana de asignación de transporte va de 18H25 a 18H28.",
    activo: true,
    ...parcial,
  }) as VentanaCarga;

const ERROR_RN56 =
  "La ventana de transporte debe empezar cuando cierra el registro de operativos (18H25) o después. Hoy abre a las 15H00.";

describe("Ventanas y parámetros · RN-56 como error (2026-10-06)", () => {
  beforeEach(() => {
    vi.mocked(AdministracionService.listarParametros).mockResolvedValue([]);
    vi.mocked(AdministracionService.listarVentanas).mockResolvedValue([]);
  });

  it("con la configuración incoherente muestra «Error de configuración: …»", async () => {
    vi.mocked(
      AdministracionService.erroresConfiguracionVentanas,
    ).mockResolvedValue([ERROR_RN56]);

    await act(async () => {
      render(<AdminVentanasPage />);
    });

    const alerta = await screen.findByText(/Error de configuración:/);
    expect(alerta).toHaveTextContent(ERROR_RN56);
    expect(alerta.closest(".alert")).toHaveClass("alert-error");
  });

  it("con la configuración coherente no pinta el error", async () => {
    vi.mocked(
      AdministracionService.erroresConfiguracionVentanas,
    ).mockResolvedValue([]);

    await act(async () => {
      render(<AdminVentanasPage />);
    });

    expect(
      AdministracionService.erroresConfiguracionVentanas,
    ).toHaveBeenCalled();
    expect(screen.queryByText(/Error de configuración/)).toBeNull();
  });
});

describe("ModalVentana · la DAF y RN-56", () => {
  const pintar = (aviso: string | null, cierreRegistro: string | null) =>
    render(
      <ModalVentana
        ventana={ventanaDaf()}
        cierreRegistro={cierreRegistro}
        guardando={false}
        aviso={aviso}
        onGuardar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

  it("el 400 del servidor se muestra tal cual (regla 7)", () => {
    const rechazo =
      "La ventana de transporte debe empezar cuando cierra el registro de operativos (18H25) o después.";
    pintar(rechazo, "18:25");

    expect(screen.getByText(rechazo)).toBeInTheDocument();
  });

  it("la ayuda de la DAF dice desde qué hora puede empezar", () => {
    pintar(null, "18:25");

    // Va en el MISMO bloque de ayuda que el horario (ajuste del 2026-10-07), así que se busca
    // como parte de ese texto.
    expect(
      screen.getByText(
        /Debe empezar cuando cierra el registro de operativos \(18H25\) o después\./,
      ),
    ).toBeInTheDocument();
  });

  it("sin cierre de registro conocido no inventa la ayuda", () => {
    pintar(null, null);

    expect(
      screen.queryByText(/Debe empezar cuando cierra el registro/),
    ).toBeNull();
  });
});

/** 2026-10-07: guardar cierra el modal, refresca y resalta la fila, y avisa sin modal de éxito. */
describe("Ventanas y parámetros · guardar una ventana", () => {
  it("actualiza la fila, la resalta en verde y muestra «Ventana de <Rol> actualizada»", async () => {
    vi.mocked(AdministracionService.listarParametros).mockResolvedValue([]);
    vi.mocked(AdministracionService.erroresConfiguracionVentanas).mockResolvedValue([]);
    vi.mocked(AdministracionService.listarVentanas).mockResolvedValue([ventanaDaf()]);
    vi.mocked(AdministracionService.actualizarVentana).mockResolvedValue({
      ventana: ventanaDaf({ horaCierre: "18:40", mensajeResuelto: "Hasta las 18H40." }),
      advertencias: [],
    });

    await act(async () => {
      render(<AdminVentanasPage />);
    });

    await userEvent.click(await screen.findByRole("button", { name: "Editar" }));
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Hora de cierre"), {
        target: { value: "18:40" },
      });
    });
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(AdministracionService.actualizarVentana).toHaveBeenCalledWith(
      "DAF",
      expect.objectContaining({ horaCierre: "18:40" }),
    );
    const aviso = await screen.findByText("Ventana de DAF actualizada");
    expect(aviso.closest("[role=status]")).not.toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();

    const fila = screen.getByText("Hasta las 18H40.").closest("tr");
    expect(fila).toHaveClass("bg-success/10");
  });
});
