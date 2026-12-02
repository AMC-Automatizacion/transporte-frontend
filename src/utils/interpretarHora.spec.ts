/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución · selector de hora
 * Archivo: interpretarHora.spec.ts
 * Responsabilidad: Fijar qué se acepta al escribir una hora a mano y cómo se lleva a «HH:mm», y la
 *   duración de un horario con cruce de medianoche.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import { describe, expect, it } from "vitest";

import { esHoraDeReloj, interpretarHora, minutosDelHorario } from "./horario.util.ts";

describe("interpretarHora", () => {
  it.each([
    ["8", "08:00"],
    ["8:30", "08:30"],
    ["830", "08:30"],
    ["8.30", "08:30"],
    ["8p", "20:00"],
    ["8:30 pm", "20:30"],
    ["830p", "20:30"],
    ["20:30", "20:30"],
    ["2030", "20:30"],
    ["4 pm", "16:00"],
    ["8:00 AM", "08:00"],
    ["12 am", "00:00"],
    ["12:30 AM", "00:30"],
    ["12 pm", "12:00"],
    ["8 p.m.", "20:00"],
    ["08H00", "08:00"],
    ["0", "00:00"],
    ["13:49", "13:49"],
  ])("«%s» → %s", (texto, esperado) => {
    expect(interpretarHora(texto)).toBe(esperado);
  });

  it("vacío devuelve vacío", () => {
    expect(interpretarHora("   ")).toBe("");
  });

  it.each(["25", "24:00", "8:60", "13pm", "0am", "8:3", "abc", "8:30:00", "12345"])(
    "«%s» no es una hora",
    (texto) => {
      expect(interpretarHora(texto)).toBeNull();
    },
  );
});

describe("esHoraDeReloj y minutosDelHorario", () => {
  it("cualquier minuto es una hora de reloj; fuera de rango, no", () => {
    expect(esHoraDeReloj("13:49")).toBe(true);
    expect(esHoraDeReloj("24:00")).toBe(false);
    expect(esHoraDeReloj("8:00")).toBe(false);
  });

  it("cuenta los minutos con el cruce de medianoche", () => {
    expect(minutosDelHorario("08:00", "16:30")).toBe(510);
    expect(minutosDelHorario("20:00", "04:00")).toBe(480);
    expect(minutosDelHorario("08:00", "08:00")).toBeNull();
    expect(minutosDelHorario("", "08:00")).toBeNull();
  });
});
