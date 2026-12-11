/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: DevolverModal.spec.tsx
 * Responsabilidad: Verificar las decisiones del cuerpo de «Devolver»: el contador de marcadas, la
 *   casilla que avisa el cambio y la vista previa que dice qué falta sin motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import DevolverModal, { type ObservacionDevolver } from "./DevolverModal.tsx";

const SIN_PERSONAL: ObservacionDevolver = {
  id: "sin-personal",
  tipo: "sin-personal",
  titulo: "Operativos sin personal (2)",
  clase: { valor: "bloquea", texto: "Bloquea", variante: "error" },
  operativos: ["OCF-001", "OCL-001"],
};

const cuerpo = (props: Partial<Parameters<typeof DevolverModal>[0]> = {}) =>
  render(
    <DevolverModal
      observaciones={[SIN_PERSONAL]}
      marcadas={new Set(["sin-personal"])}
      onMarcar={vi.fn()}
      adicional=""
      onAdicional={vi.fn()}
      lineasMotivo={["Operativos sin personal (2): OCF-001, OCL-001"]}
      textoSinMotivo="Marque al menos una observación."
      {...props}
    />,
  );

describe("DevolverModal", () => {
  it("cuenta las marcadas y lista el motivo numerado", () => {
    cuerpo();
    expect(screen.getByText("1 de 1 seleccionadas")).toBeInTheDocument();
    expect(document.querySelector("[data-vista-previa-motivo] ol li")).toHaveTextContent("OCF-001, OCL-001");
  });

  it("desmarcar avisa a quien abre el modal", async () => {
    const onMarcar = vi.fn();
    cuerpo({ onMarcar });
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onMarcar).toHaveBeenCalledWith("sin-personal", false);
  });

  it("sin líneas, la vista previa dice qué falta", () => {
    cuerpo({ marcadas: new Set(), lineasMotivo: [] });
    expect(screen.getByText("0 de 1 seleccionadas")).toBeInTheDocument();
    expect(screen.getByText("Marque al menos una observación.")).toBeInTheDocument();
  });
});
