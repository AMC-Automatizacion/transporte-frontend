/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Ventanas y parámetros
 * Archivo: horaTecleada.spec.ts
 * Responsabilidad: Fijar qué hora admite un parámetro de hora (de 00:00 a 23:59). Cómo se teclea
 *   lo fija `ui/TimePicker` (`interpretarHora`, 2026-12-02); `comoHoraTecleada` salió de `parametro.util.ts`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-24
 */

import { describe, expect, it } from "vitest";

import type { ParametroPolitica } from "../interfaces/Administracion.ts";
import { motivoDeRechazo } from "./parametro.util.ts";

const hora: ParametroPolitica = {
  clave: "HORA_LIMITE_CUADRO",
  valor: "16:30",
  tipo: "TEXTO",
  descripcion: "RN-57.",
  unidad: null,
  minimo: null,
  maximo: null,
  valorSiembra: "16:30",
  opciones: null,
  modificadoPor: null,
  modificadoPorNombre: null,
  modificadoEn: "2026-08-18T12:00:00.000Z",
};

describe("la hora se valida de 00:00 a 23:59", () => {
  it("admite 00:00 y 23:59; rechaza 24:00 y 7:5", () => {
    expect(motivoDeRechazo(hora, "00:00")).toBeNull();
    expect(motivoDeRechazo(hora, "23:59")).toBeNull();
    expect(motivoDeRechazo(hora, "24:00")).toContain("HH:MM");
    expect(motivoDeRechazo(hora, "7:5")).toContain("HH:MM");
  });
});
