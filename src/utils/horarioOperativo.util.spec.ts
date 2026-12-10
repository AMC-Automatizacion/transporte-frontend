/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Horario de los operativos
 * Archivo: horarioOperativo.util.spec.ts
 * Responsabilidad: Probar la notación del cuadro («08H00 a 16H30»), el parse y la duración nocturna.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { interpretarHora24, minutosDelHorario } from "./horario.util.ts";
import {
  formatHoraOperativo,
  formatHorarioOperativo,
  horarioOperativoDeTexto,
} from "./horarioOperativo.util.ts";
import { textoDuracion } from "./registroConfigurable.util.ts";

describe("formatHorarioOperativo (2026-12-04)", () => {
  it.each([
    ["08:00", "16:30", "08H00 a 16H30"],
    ["16:30", "00:30", "16H30 a 00H30"],
    ["20:00", "04:00", "20H00 a 04H00"],
    ["00:00", "08:00", "00H00 a 08H00"],
  ])("%s a %s se lee «%s», sin marca de medianoche", (inicio, fin, esperado) => {
    expect(formatHorarioOperativo(inicio, fin)).toBe(esperado);
  });

  it("sin una de las horas, «—»", () => {
    expect(formatHorarioOperativo("", "16:30")).toBe("—");
    expect(formatHorarioOperativo("08:00", null)).toBe("—");
    expect(formatHorarioOperativo(undefined, undefined)).toBe("—");
  });

  it("una hora: dos dígitos y «H» mayúscula", () => {
    expect(formatHoraOperativo("08:00")).toBe("08H00");
    expect(formatHoraOperativo("16:30")).toBe("16H30");
    expect(formatHoraOperativo("00:00")).toBe("00H00");
    expect(formatHoraOperativo("8:00")).toBe("08H00");
  });

  it("el texto del servidor pasa a la notación del cuadro", () => {
    expect(horarioOperativoDeTexto("08H00 A 16H30")).toBe("08H00 a 16H30");
    expect(horarioOperativoDeTexto("20:00–04:00")).toBe("20H00 a 04H00");
    expect(horarioOperativoDeTexto("")).toBe("—");
    expect(horarioOperativoDeTexto("Sin horario")).toBe("Sin horario");
  });
});

describe("parse del TimePicker en 24 h (2026-12-04)", () => {
  it.each(["0800", "08:00", "08.00", "08h00", "08H00"])("«%s» → 08:00", (texto) => {
    expect(interpretarHora24(texto)).toBe("08:00");
  });
});

describe("duración de un turno que cruza la medianoche", () => {
  it("20:00 a 04:00 son 8 h", () => {
    const minutos = minutosDelHorario("20:00", "04:00");
    expect(minutos).toBe(480);
    expect(textoDuracion(minutos ?? 0)).toBe("8 h");
  });
});

/**
 * NINGUNA VISTA DICE «+1 día» (2026-12-04): se retiró del TimePicker y no hay otro sitio que lo pinte.
 * Se revisa el código de las pantallas: un literal «+1 día» en un texto o en JSX lo devolvería.
 */
describe("sin «+1 día» en ninguna vista", () => {
  const archivos = (carpeta: string): string[] =>
    readdirSync(carpeta).flatMap((nombre) => {
      const ruta = join(carpeta, nombre);
      if (statSync(ruta).isDirectory()) return archivos(ruta);
      return /\.(tsx?)$/.test(nombre) && !/\.spec\.tsx?$/.test(nombre) ? [ruta] : [];
    });

  it("ningún componente ni utilidad pinta el texto «+1 día»", () => {
    const raiz = resolve(__dirname, "..");
    const conMarca = archivos(raiz).filter((ruta) =>
      /["'`>]\s*\+1 d[ií]a/.test(readFileSync(ruta, "utf8")),
    );
    expect(conMarca).toEqual([]);
  });
});
