/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: useCampana.spec.tsx
 * Responsabilidad: Fijar las rutas de `CampanaService` y que el hook toma el número de la campana del
 *   servidor, marca con `PATCH` y vuelve a preguntar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`
 * §2.3 a §2.5): `GET /campana` en tres secciones, `GET /campana/todas` con filtros, `PATCH
 * /campana/:id/leida` y `PATCH /campana/leidas`.
 */

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../api/httpClient.ts", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

import httpClient from "../api/httpClient.ts";
import type { AvisoCampana, PanelCampana } from "../interfaces/Aprobacion.ts";
import { CampanaService } from "../services/campana.service.ts";
import { useCampana } from "./useCampana.ts";

const aviso = (id: number, datos: Partial<AvisoCampana> = {}): AvisoCampana => ({
  id,
  texto: `Aviso ${id}`,
  enlace: null,
  leida: false,
  leidaEn: null,
  motivoCierre: null,
  creadaEn: "2026-11-19T09:00:00.000Z",
  tipo: "ENVIO",
  detalle: null,
  requiereAccion: false,
  fechaJornada: "2026-11-19",
  departamento: "DMIP_OPERATIVOS",
  departamentoCorto: "Operativos",
  eventos: 1,
  anteriores: [],
  ...datos,
});

const PANEL: PanelCampana = {
  atencion: [aviso(1, { requiereAccion: true })],
  hoy: [aviso(2)],
  anteriores: { total: 0, sinLeer: 0, items: [] },
  masEnVerTodas: 0,
  sinLeer: 2,
};

const PANEL_SIN_PENDIENTES: PanelCampana = { ...PANEL, atencion: [], sinLeer: 0 };

describe("CampanaService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("`listar` devuelve el panel tal como llega", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    await expect(CampanaService.listar()).resolves.toEqual(PANEL);
    expect(httpClient.get).toHaveBeenCalledWith("/campana");
  });

  it("`todas` pide 50 por página y solo los filtros elegidos", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: { semanas: [] } });

    await CampanaService.todas(2);
    expect(httpClient.get).toHaveBeenCalledWith("/campana/todas", { params: { pagina: 2, tamano: 50 } });

    await CampanaService.todas(1, { tipo: "DEVUELTO", estado: undefined, fechaJornada: "2026-11-20" });
    expect(httpClient.get).toHaveBeenLastCalledWith("/campana/todas", {
      params: { pagina: 1, tamano: 50, tipo: "DEVUELTO", fechaJornada: "2026-11-20" },
    });
  });

  it("marcar una y marcar todas van por PATCH", async () => {
    vi.mocked(httpClient.patch).mockResolvedValue({ data: undefined });
    await CampanaService.marcarLeida(7);
    expect(httpClient.patch).toHaveBeenCalledWith("/campana/7/leida");
    await CampanaService.marcarLeidas();
    expect(httpClient.patch).toHaveBeenLastCalledWith("/campana/leidas", {});
  });
});

describe("useCampana", () => {
  beforeEach(() => vi.clearAllMocks());

  it("el número sale del `sinLeer` del servidor", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    const { result } = renderHook(() => useCampana(true));

    await waitFor(() => expect(result.current.panel.atencion).toHaveLength(1));
    expect(result.current.noLeidos).toBe(2);
  });

  it("marcar una la descuenta en el acto y vuelve a preguntar al servidor", async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: PANEL }).mockResolvedValue({ data: PANEL_SIN_PENDIENTES });
    vi.mocked(httpClient.patch).mockResolvedValue({ data: undefined });
    const { result } = renderHook(() => useCampana(true));
    await waitFor(() => expect(result.current.panel.atencion).toHaveLength(1));

    await act(() => result.current.marcarLeida(1));
    expect(httpClient.patch).toHaveBeenCalledWith("/campana/1/leida");
    await waitFor(() => expect(result.current.noLeidos).toBe(0));
    expect(httpClient.get).toHaveBeenCalledTimes(2);
  });

  it("«marcar todas» deja el número en 0", async () => {
    vi.mocked(httpClient.get).mockResolvedValueOnce({ data: PANEL }).mockResolvedValue({ data: PANEL_SIN_PENDIENTES });
    vi.mocked(httpClient.patch).mockResolvedValue({ data: undefined });
    const { result } = renderHook(() => useCampana(true));
    await waitFor(() => expect(result.current.noLeidos).toBe(2));

    await act(() => result.current.marcarTodas());
    expect(httpClient.patch).toHaveBeenCalledWith("/campana/leidas", {});
    expect(result.current.noLeidos).toBe(0);
  });

  it("si marcar falla, el panel no cambia", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    vi.mocked(httpClient.patch).mockRejectedValue(new Error("sin red"));
    const { result } = renderHook(() => useCampana(true));
    await waitFor(() => expect(result.current.panel.atencion).toHaveLength(1));

    await act(() => result.current.marcarLeida(1));
    expect(result.current.noLeidos).toBe(2);
    expect(result.current.panel.atencion[0].leida).toBe(false);
  });
});
