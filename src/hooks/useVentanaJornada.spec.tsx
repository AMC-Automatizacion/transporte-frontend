/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: useVentanaJornada.spec.tsx
 * Responsabilidad: Fijar lo que decide el hook del registro por jornada: por qué fecha y qué rol
 *   pregunta, que la respuesta de otra fecha no vale, y que pasa a cerrado al llegar la hora.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-ventana-por-jornada.md`. Hora fija simulada, cierre 13:46 en
 * Quito (18:46 UTC). La regla la calcula el servidor: aquí el servicio responde lo que él diría.
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ROLES_DE_CARGA, type RolDepartamental } from "../config/env.ts";
import type { EstadoJornadaRegistro } from "../interfaces/Formulario.ts";
import { useVentanaJornada } from "./useVentanaJornada.ts";

vi.mock("../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { obtenerJornada: vi.fn() },
}));

const sesion = { roles: ["DMIP_OPERATIVOS"] as RolDepartamental[] };
vi.mock("./useUser.ts", () => ({
  useUser: () => ({ user: { rolCodes: sesion.roles } }),
}));

import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";

/** Un instante dicho en hora de Quito. */
const quito = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-05:00`);

const sumarUnDia = (fecha: string, dias: number) =>
  new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);

/** Lo que respondería el servidor para esa fecha en el reloj simulado: cierre el día anterior a las 13:46. */
const responder = (fecha: string): EstadoJornadaRegistro => {
  const ahora = new Date();
  const hoy = new Date(ahora.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
  const fechaCierre = sumarUnDia(fecha, -1);
  const cierre = quito(fechaCierre, "13:46");
  const manana = sumarUnDia(hoy, 1);
  const mananaAbierta = ahora < quito(hoy, "13:46");
  return {
    rol: "DMIP_OPERATIVOS",
    fecha,
    abierta: ahora < cierre,
    cierre: cierre.toISOString(),
    fechaCierre,
    horaCierre: "13:46",
    mensaje: "",
    hoy,
    manana: { fecha: manana, abierta: mananaAbierta },
    proximaAbierta: { fecha: mananaAbierta ? manana : sumarUnDia(hoy, 2), cierre: null },
    evaluadoEn: ahora.toISOString(),
  };
};

/** Deja que se resuelvan las promesas pendientes sin mover el reloj. */
const asentar = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

describe("useVentanaJornada · el registro de la fecha elegida", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    sesion.roles = ["DMIP_OPERATIVOS"];
    vi.mocked(CatalogoCuadroService.obtenerJornada).mockImplementation((fecha) =>
      Promise.resolve(responder(fecha)),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("1 dic 10:00 · la jornada del 2 dic está abierta y cierra hoy: quedan 3 h 46 min", async () => {
    vi.setSystemTime(quito("2026-12-01", "10:00"));
    const { result } = renderHook(() => useVentanaJornada("2026-12-02", ROLES_DE_CARGA));
    expect(result.current.abierta).toBe(false);
    expect(result.current.cargando).toBe(true);

    await asentar();

    expect(CatalogoCuadroService.obtenerJornada).toHaveBeenCalledWith("2026-12-02", "DMIP_OPERATIVOS");
    expect(result.current.abierta).toBe(true);
    expect(result.current.cargando).toBe(false);
    expect(result.current.minutosRestantes).toBe(226);
    expect(result.current.estado?.manana.abierta).toBe(true);
  });

  it("1 dic 14:00 · el 2 dic está cerrado y el 3 dic abierto; la próxima abierta es el 3", async () => {
    vi.setSystemTime(quito("2026-12-01", "14:00"));
    const { result, rerender } = renderHook(({ fecha }) => useVentanaJornada(fecha, ROLES_DE_CARGA), {
      initialProps: { fecha: "2026-12-02" },
    });
    await asentar();

    expect(result.current.abierta).toBe(false);
    expect(result.current.minutosRestantes).toBeNull();
    expect(result.current.estado?.proximaAbierta.fecha).toBe("2026-12-03");

    rerender({ fecha: "2026-12-03" });
    // La respuesta del 2 dic no vale para el 3: mientras llega la suya, no se habilita nada.
    expect(result.current.estado).toBeNull();
    expect(result.current.abierta).toBe(false);

    await asentar();
    expect(CatalogoCuadroService.obtenerJornada).toHaveBeenLastCalledWith("2026-12-03", "DMIP_OPERATIVOS");
    expect(result.current.abierta).toBe(true);
  });

  it("pasar las 1:46 PM con la pantalla abierta cambia a cerrado y avisa una vez", async () => {
    vi.setSystemTime(quito("2026-12-01", "13:44"));
    const alCerrar = vi.fn();
    const { result } = renderHook(() => useVentanaJornada("2026-12-02", ROLES_DE_CARGA, { alCerrar }));
    await asentar();
    expect(result.current.abierta).toBe(true);
    expect(result.current.minutosRestantes).toBe(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2 * 60_000 + 500);
    });

    expect(result.current.abierta).toBe(false);
    expect(alCerrar).toHaveBeenCalledTimes(1);
    expect(alCerrar).toHaveBeenCalledWith("2026-12-02");
  });

  it("el cierre del 2 dic no toca al 3 dic: sigue abierto al pasar la hora", async () => {
    vi.setSystemTime(quito("2026-12-01", "13:44"));
    const alCerrar = vi.fn();
    const { result } = renderHook(() => useVentanaJornada("2026-12-03", ROLES_DE_CARGA, { alCerrar }));
    await asentar();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 60_000);
    });

    expect(result.current.abierta).toBe(true);
    expect(alCerrar).not.toHaveBeenCalled();
  });

  it("pregunta por el rol de carga que la persona tiene, no por el primero de su lista", async () => {
    vi.setSystemTime(quito("2026-12-01", "10:00"));
    sesion.roles = ["DIRECTOR", "DAF", "DMIT_INSTRUCTOR"];
    renderHook(() => useVentanaJornada("2026-12-02", ROLES_DE_CARGA));
    await asentar();

    expect(CatalogoCuadroService.obtenerJornada).toHaveBeenCalledWith("2026-12-02", "DMIT_INSTRUCTOR");
  });

  it("si el servidor no responde, la jornada no se da por abierta", async () => {
    vi.setSystemTime(quito("2026-12-01", "10:00"));
    vi.mocked(CatalogoCuadroService.obtenerJornada).mockRejectedValue(new Error("sin red"));
    const { result } = renderHook(() => useVentanaJornada("2026-12-02", ROLES_DE_CARGA));
    await asentar();

    expect(result.current.abierta).toBe(false);
    expect(result.current.error).not.toBeNull();
    expect(result.current.cargando).toBe(false);
  });
});
