/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: panelEstadoJornada.spec.tsx
 * Responsabilidad: El panel «Estado de la jornada»: grupos por gravedad, «Ver», el plegado y su
 *   preferencia por usuario, y el chip «N alertas».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md` (D3 y D4). Lo que la página hace con
 * «Ver» sobre la tabla lo cubre `jornadaFranja.spec.tsx`; aquí, el componente y el hook solos.
 */

import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ChipPendientes } from "../ui/JornadaStatusPanel.tsx";
import PanelEstadoJornada from "./PanelEstadoJornada.tsx";
import { clavePanelEstado, plegadoInicial, usePanelEstadoPlegado } from "../../hooks/useJornadaAlertas.ts";
import type { AlertaJornada } from "../../utils/alertasJornada.util.ts";

const linea = (parcial: Partial<AlertaJornada> & Pick<AlertaJornada, "id" | "gravedad">): AlertaJornada => ({
  tipo: parcial.id,
  mensaje: parcial.id,
  detalle: "",
  contador: 1,
  operativos: [],
  accion: "ver",
  observada: false,
  ...parcial,
});

const BLOQUEA = linea({ id: "sin-personal", gravedad: "bloquea", mensaje: "Operativos sin personal", operativos: ["OCF-001", "OCF-002"], contador: 2 });
const DEPENDE = linea({ id: "daf-sin-conductor", gravedad: "depende_de_otros", mensaje: "La DAF no ha asignado conductor", operativos: ["OCPMO-003"] });
const INFO = linea({ id: "propios-vacios", gravedad: "info", mensaje: "Formulario propio sin operativos", accion: null });

/** El panel con el plegado de verdad (el hook), como lo usa la página. */
const Panel = ({ alertas, onVer = vi.fn(), usuario = 7 }: { alertas: AlertaJornada[]; onVer?: (a: AlertaJornada) => void; usuario?: number }) => {
  const hayBloqueos = alertas.some((una) => una.gravedad === "bloquea");
  const panel = usePanelEstadoPlegado(usuario, hayBloqueos);
  return (
    <PanelEstadoJornada
      alertas={alertas}
      plegado={panel.plegado}
      onAlternar={panel.alternar}
      filtroActivo={null}
      onVer={onVer}
      onAsignar={vi.fn()}
      envio={null}
      sinAprobacion={null}
    />
  );
};

const region = () => screen.getByRole("region", { name: "Estado de la jornada" });

describe("PanelEstadoJornada · grupos", () => {
  it("agrupa por gravedad con su nombre; el informativo arranca plegado", () => {
    render(<Panel alertas={[BLOQUEA, DEPENDE, INFO]} />);

    const grupos = [...region().querySelectorAll("[data-grupo-alertas]")];
    expect(grupos.map((g) => g.getAttribute("data-grupo-alertas"))).toEqual(["bloquea", "depende_de_otros", "info"]);
    expect(grupos[0]).toHaveTextContent("Bloquean el envío");
    expect(grupos[1]).toHaveTextContent("Dependen de otros");
    expect(grupos[2]).toHaveTextContent("Informativo");
    expect(region().querySelector('[data-alerta="propios-vacios"]')).toBeNull();

    fireEvent.click(within(grupos[2] as HTMLElement).getByRole("button", { name: "Mostrar ▸" }));
    expect(region().querySelector('[data-alerta="propios-vacios"]')).toHaveTextContent("Formulario propio sin operativos");
  });

  it("«Ver» entrega la alerta con los operativos que afecta", () => {
    const onVer = vi.fn();
    render(<Panel alertas={[BLOQUEA, DEPENDE]} onVer={onVer} />);

    const fila = region().querySelector('[data-alerta="sin-personal"]') as HTMLElement;
    fireEvent.click(within(fila).getByRole("button", { name: /Ver en la tabla/ }));

    expect(onVer).toHaveBeenCalledWith(expect.objectContaining({ id: "sin-personal", operativos: ["OCF-001", "OCF-002"] }));
  });
});

describe("PanelEstadoJornada · plegado", () => {
  it("sin bloqueos arranca plegado en una línea «Sin bloqueos · N avisos»", () => {
    render(<Panel alertas={[DEPENDE, INFO]} />);

    expect(region()).toHaveAttribute("data-plegado", "1");
    expect(region()).toHaveTextContent("Sin bloqueos · 2 avisos");
    expect(region()).toHaveTextContent("1 depende de otros");
    expect(region().querySelector("[data-pendientes]")).toBeNull();
    expect(screen.getByRole("button", { name: /Estado de la jornada/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("D4: con bloqueos arranca desplegado aunque se haya guardado plegado", () => {
    window.localStorage.setItem(clavePanelEstado(7), "1");
    render(<Panel alertas={[BLOQUEA]} />);

    expect(region()).toHaveAttribute("data-plegado", "0");
    expect(region()).toHaveTextContent("1 bloquea");
  });

  it("la cabecera alterna y guarda la elección por usuario", () => {
    render(<Panel alertas={[INFO]} />);

    fireEvent.click(screen.getByRole("button", { name: /Estado de la jornada/ }));
    expect(region()).toHaveAttribute("data-plegado", "0");
    expect(window.localStorage.getItem(clavePanelEstado(7))).toBe("0");
    expect(window.localStorage.getItem(clavePanelEstado(8))).toBeNull();
  });

  it("la regla de arranque, pura", () => {
    expect(plegadoInicial(true, "1")).toBe(false);
    expect(plegadoInicial(false, null)).toBe(true);
    expect(plegadoInicial(false, "0")).toBe(false);
  });

  it("si aparece un bloqueo, se despliega aunque lo hubiera plegado", () => {
    const { result, rerender } = renderHook(({ bloqueos }) => usePanelEstadoPlegado(7, bloqueos), {
      initialProps: { bloqueos: true },
    });
    act(() => result.current.alternar());
    expect(result.current.plegado).toBe(true);
    rerender({ bloqueos: false });
    rerender({ bloqueos: true });
    expect(result.current.plegado).toBe(false);
  });
});

describe("el chip «N alertas»", () => {
  it("cuenta las líneas que bloquean o dependen de otros (D3) y lleva al panel", () => {
    const Pagina = () => {
      const [idas, setIdas] = useState(0);
      return (
        <>
          <ChipPendientes pendientes={[BLOQUEA, DEPENDE, INFO]} onIrAlPanel={() => setIdas((n) => n + 1)} />
          <output data-testid="idas">{idas}</output>
        </>
      );
    };
    render(<Pagina />);

    fireEvent.click(screen.getByRole("button", { name: "2 pendientes: ver el estado de la jornada" }));
    expect(screen.getByTestId("idas")).toHaveTextContent("1");
  });

  it("sin bloqueos ni dependencias dice «✓ Sin bloqueos»", () => {
    render(<ChipPendientes pendientes={[INFO]} onIrAlPanel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Sin bloqueos/ })).toHaveTextContent("✓ Sin bloqueos");
  });
});
