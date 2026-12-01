/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: KpiCard.spec.tsx
 * Responsabilidad: Verificar la tarjeta KPI: nombre accesible, marca de activa y atención.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import KpiCard from "./KpiCard.tsx";

describe("KpiCard", () => {
  it("la acción abre el nombre accesible, seguida del dato", () => {
    const alPulsar = vi.fn();
    render(
      <KpiCard
        etiqueta="Vehículos"
        valor={24}
        detalle="activos"
        accion="Ver vehículos"
        icono="flota"
        onClick={alPulsar}
      />,
    );
    const tarjeta = screen.getByRole("button", { name: "Ver vehículos. Vehículos: 24. activos" });
    expect(tarjeta).toHaveAttribute("title", "Ver vehículos");
    fireEvent.click(tarjeta);
    expect(alPulsar).toHaveBeenCalledTimes(1);
  });

  it("activa: pulsada, con el mismo «›» de todas (el borde y el anillo los pone la hoja)", () => {
    render(<KpiCard titulo="Disponibles" valor={15} activa tono="success" onClick={vi.fn()} />);
    const tarjeta = screen.getByRole("button", { name: /Disponibles/ });
    expect(tarjeta).toHaveAttribute("aria-pressed", "true");
    expect(tarjeta.querySelector("[data-chevron]")).toHaveTextContent("›");
  });

  it("la atención no pinta la tarjeta: la marca va al icono y al nombre accesible", () => {
    render(<KpiCard titulo="Sin conductor" valor={17} atencion icono="alerta" onClick={vi.fn()} />);
    const tarjeta = screen.getByRole("button", { name: /Requiere atención/ });
    expect(tarjeta).toHaveAttribute("data-atencion", "fuerte");
    expect(tarjeta).toHaveClass("ds-kpi");
  });

  it("sin onClick es informativa: un grupo con su dato, sin botón ni chevron", () => {
    render(<KpiCard titulo="Avisos" valor={3} detalle="En los carriles" icono="alerta" tono="warning" />);
    expect(screen.queryByRole("button")).toBeNull();
    const tarjeta = screen.getByRole("group", { name: "Avisos: 3. En los carriles" });
    expect(tarjeta).not.toHaveAttribute("aria-pressed");
    expect(tarjeta.querySelector("[data-chevron]")).toBeNull();
    expect(tarjeta).toHaveTextContent("3");
  });

  it("sin dato pinta «—»; la atención se dice en el nombre", () => {
    render(<KpiCard titulo="En taller" valor={null} atencion onClick={vi.fn()} />);
    const tarjeta = screen.getByRole("button", { name: "En taller: sin dato. Requiere atención" });
    expect(tarjeta).toHaveTextContent("—");
    expect(tarjeta).toHaveAttribute("data-atencion", "fuerte");
  });
});
