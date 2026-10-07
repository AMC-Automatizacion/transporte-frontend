/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Administración de flota
 * Archivo: fichaVehiculo.spec.tsx
 * Responsabilidad: Verificar que la ficha del vehículo avisa EN PALABRAS los vencimientos que calcula el servidor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Versión consolidada (2026-10-06): el aviso sale de `alertasVencimiento` del servidor (umbral
 * `DAF_DIAS_AVISO_VENCIMIENTO`). El navegador ya no cuenta días contra un 30 fijo: una fecha
 * cercana SIN alerta del servidor no avisa, y eso es lo que fija la segunda prueba.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ModalVehiculo from "./ModalVehiculo.tsx";
import TablaVehiculos from "./TablaVehiculos.tsx";
import type { Vehiculo } from "../../interfaces/Transporte.ts";

const delModal = {
  abierto: true,
  guardando: false,
  aviso: null,
  onGuardar: vi.fn(),
  onCancelar: vi.fn(),
};

const CON_ALERTAS: Vehiculo = {
  id: 1,
  placa: "PEI-1234",
  descripcion: null,
  activo: true,
  soatVencimiento: "2020-01-31",
  matriculaVencimiento: "2026-10-18",
  alertasVencimiento: [
    { documento: "SOAT", vence: "2020-01-31", dias: -2440, estado: "VENCIDO" },
    { documento: "MATRICULA", vence: "2026-10-18", dias: 12, estado: "POR_VENCER" },
  ],
};

describe("la ficha del vehículo", () => {
  it("pinta las alertas del servidor con texto, no solo con color (regla 6)", () => {
    render(<ModalVehiculo {...delModal} vehiculo={CON_ALERTAS} />);

    expect(screen.getByText("SOAT: vencido desde el 2020-01-31")).toBeInTheDocument();
    expect(screen.getByText("Matrícula: vence en 12 días")).toBeInTheDocument();
  });

  it("sin alertas del servidor no avisa, aunque la fecha esté cerca (ya no hay 30 días fijos)", () => {
    render(
      <ModalVehiculo
        {...delModal}
        vehiculo={{
          ...CON_ALERTAS,
          soatVencimiento: "2026-10-07",
          alertasVencimiento: [],
        }}
      />,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("sin vehículo, no avisa nada", () => {
    render(<ModalVehiculo {...delModal} vehiculo={null} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("la tabla de vehículos también lleva las alertas del servidor", () => {
    render(
      <TablaVehiculos
        vehiculos={[CON_ALERTAS]}
        conductores={[]}
        procesando={false}
        onEditar={vi.fn()}
        onDarDeBaja={vi.fn()}
        mensajeVacio=""
      />,
    );

    expect(screen.getByText("SOAT: vencido desde el 2020-01-31")).toBeInTheDocument();
    expect(screen.getByText("Matrícula: vence en 12 días")).toBeInTheDocument();
  });
});
