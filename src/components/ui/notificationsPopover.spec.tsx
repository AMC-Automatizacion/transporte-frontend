/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: notificationsPopover.spec.tsx
 * Responsabilidad: Fijar lo propio de `NotificationsPopover` con el aspecto del DS: el kicker
 *   «Notificaciones» como encabezado y la cuenta de nuevas, los grupos en versalitas y el punto de lo
 *   no leído. Las secciones, pestañas y acciones las fija `navbar/campana.spec.tsx`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import NotificationsPopover from "./NotificationsPopover.tsx";
import type { AvisoCampana, PanelCampana } from "../../interfaces/Aprobacion.ts";

const AHORA = new Date("2026-11-20T17:00:00.000Z");

const AVISO = {
  id: 1,
  texto: "Salazar aprobó su parte",
  detalle: "DMIT · Instrucción · jornada 20/11",
  tipo: "APROBADO",
  leida: false,
  leidaEn: null,
  motivoCierre: null,
  enlace: null,
  creadaEn: "2026-11-20T16:20:00.000Z",
  requiereAccion: false,
  fechaJornada: "2026-11-20",
  departamento: "DMIT_INSTRUCTOR",
  departamentoCorto: "Instrucción",
  eventos: 1,
  anteriores: [],
} as unknown as AvisoCampana;

const panel = (sinLeer: number): PanelCampana => ({
  atencion: [],
  hoy: [AVISO],
  anteriores: { total: 0, sinLeer: 0, items: [] },
  masEnVerTodas: 0,
  sinLeer,
});

const montar = (sinLeer: number) =>
  render(
    <ul>
      <NotificationsPopover
        panel={panel(sinLeer)}
        onIr={vi.fn()}
        onMarcarLeidos={vi.fn()}
        onVerTodas={vi.fn()}
        ahora={AHORA}
      />
    </ul>,
  );

describe("NotificationsPopover", () => {
  it("el kicker «Notificaciones» es el encabezado y el título dice cuántas son nuevas", () => {
    montar(2);
    expect(screen.getByRole("heading", { name: "Notificaciones" })).toHaveClass("ds-capa-kicker");
    expect(screen.getByText("2 nuevas")).toBeInTheDocument();
  });

  it("sin nuevas lo dice en singular o con «Sin nuevas»", () => {
    const { unmount } = montar(1);
    expect(screen.getByText("1 nueva")).toBeInTheDocument();
    unmount();
    montar(0);
    expect(screen.getByText("Sin nuevas")).toBeInTheDocument();
  });

  it("los grupos van en versalitas y lo no leído lleva su punto", () => {
    const { container } = montar(1);
    expect(container.querySelector('[data-seccion-campana="hoy"]')).toHaveClass("ds-notif-grupo");
    expect(container.querySelector("[data-sin-leer]")).toHaveClass("ds-notif-punto");
  });
});
