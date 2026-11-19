/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: useCampana.spec.tsx
 * Responsabilidad: Fijar la forma nueva de `GET /campana` y `GET /campana/todas`, y que marcar
 *   leídos descuenta el `sinLeer` del servidor sin bajar de 0.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §4 y
 * §6): el número de la campana es el `sinLeer` del servidor, no un conteo de los avisos cargados.
 */

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../api/httpClient.ts", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import httpClient from "../api/httpClient.ts";
import type { AvisoCampana, PanelCampana } from "../interfaces/Aprobacion.ts";
import { CampanaService } from "../services/campana.service.ts";
import { useCampana } from "./useCampana.ts";

const aviso = (id: number, leida = false): AvisoCampana => ({
  id,
  texto: `Aviso ${id}`,
  enlace: null,
  leida,
  leidaEn: leida ? "2026-11-19T10:00:00.000Z" : null,
  motivoCierre: leida ? "LEIDA" : null,
  creadaEn: "2026-11-19T09:00:00.000Z",
  tipo: "ENVIO",
  detalle: null,
  anteriores: [],
});

/** `sinLeer` del servidor mayor que los sin leer cargados: cuenta todos los de 7 días. */
const PANEL: PanelCampana = { avisos: [aviso(1), aviso(2), aviso(3, true)], sinLeer: 3, masAntiguas: 4 };

describe("CampanaService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("`listar` devuelve el panel con avisos, `sinLeer` y `masAntiguas`", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    await expect(CampanaService.listar()).resolves.toEqual(PANEL);
    expect(httpClient.get).toHaveBeenCalledWith("/campana");
  });

  it("`todas` pide la página con 50 por omisión y nunca más de 50", async () => {
    const pagina = { items: [], total: 0, pagina: 2, paginas: 2 };
    vi.mocked(httpClient.get).mockResolvedValue({ data: pagina });

    await expect(CampanaService.todas(2)).resolves.toEqual(pagina);
    expect(httpClient.get).toHaveBeenCalledWith("/campana/todas", { params: { pagina: 2, tamano: 50 } });

    await CampanaService.todas(1, 80);
    expect(httpClient.get).toHaveBeenLastCalledWith("/campana/todas", {
      params: { pagina: 1, tamano: 50 },
    });
  });
});

describe("useCampana", () => {
  beforeEach(() => vi.clearAllMocks());

  it("el número sale del `sinLeer` del servidor", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    const { result } = renderHook(() => useCampana(true));

    await waitFor(() => expect(result.current.avisos).toHaveLength(3));
    expect(result.current.noLeidos).toBe(3);
  });

  it("marcar uno descuenta `sinLeer` y lo deja leído; «marcar todas» lo deja en 0", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    vi.mocked(httpClient.post).mockResolvedValue({ data: undefined });
    const { result } = renderHook(() => useCampana(true));
    await waitFor(() => expect(result.current.avisos).toHaveLength(3));

    await act(() => result.current.marcarLeidos([1]));
    expect(httpClient.post).toHaveBeenCalledWith("/campana/leidas", { ids: [1] });
    expect(result.current.noLeidos).toBe(2);
    expect(result.current.avisos[0]).toMatchObject({ leida: true, motivoCierre: "LEIDA" });
    expect(result.current.avisos[0].leidaEn).not.toBeNull();

    // Uno ya leído no descuenta.
    await act(() => result.current.marcarLeidos([3]));
    expect(result.current.noLeidos).toBe(2);

    await act(() => result.current.marcarLeidos());
    expect(httpClient.post).toHaveBeenLastCalledWith("/campana/leidas", {});
    expect(result.current.noLeidos).toBe(0);
    expect(result.current.avisos.every((a) => a.leida)).toBe(true);
  });

  it("si marcar falla, el panel no cambia", async () => {
    vi.mocked(httpClient.get).mockResolvedValue({ data: PANEL });
    vi.mocked(httpClient.post).mockRejectedValue(new Error("sin red"));
    const { result } = renderHook(() => useCampana(true));
    await waitFor(() => expect(result.current.avisos).toHaveLength(3));

    await act(() => result.current.marcarLeidos([1]));
    expect(result.current.noLeidos).toBe(3);
    expect(result.current.avisos[0].leida).toBe(false);
  });
});
