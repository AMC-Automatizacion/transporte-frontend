/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: ventanaCarga.spec.ts
 * Responsabilidad: Verificar que «todavía no» y «ya no» no se confundan.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * SON LOS CASOS 7 Y 8 DEL PLAN DE M-24, y el motivo por el que esta lógica es una función
 * pura y no unas líneas dentro de la pantalla: depende de la hora, y una prueba puede
 * fijar la hora mientras que abrir el navegador a las 14H30 no es un plan de verificación.
 *
 * La hora se construye siempre en UTC y se compara contra `America/Guayaquil`, que es
 * UTC−5: 20H00 UTC son las 15H00 en Quito. Escribirlo así deja la prueba a salvo del huso
 * de la máquina donde se ejecute.
 */

import { describe, expect, it } from "vitest";

import { momentoRespectoDeVentana } from "./ventanaCarga.util";
import type { EstadoVentana } from "../interfaces/Formulario";

/** La ventana de la DAF: de 15H00 a 16H30, hora de Quito. */
const ventanaDaf = (parcial: Partial<EstadoVentana> = {}): EstadoVentana => ({
  rol: "DAF",
  abierta: false,
  activo: true,
  zonaHoraria: "America/Guayaquil",
  horaApertura: "15:00",
  horaCierre: "16:30",
  diaApertura: null,
  diaCierre: null,
  mensaje: "La ventana de la DAF va de 15H00 a 16H30.",
  evaluadoEn: "2026-07-31T19:00:00.000Z",
  ...parcial,
});

/** `hora` y `minuto` en hora de Quito, convertidos a UTC. */
const enQuito = (hora: number, minuto = 0): Date =>
  new Date(Date.UTC(2026, 6, 31, hora + 5, minuto));

describe("caso 7 · antes de las 15H00", () => {
  it("a las 14H30 aún no es su turno", () => {
    expect(momentoRespectoDeVentana(ventanaDaf(), enQuito(14, 30))).toBe(
      "ANTES",
    );
  });

  it("a las 00H15 tampoco: falta todo el día", () => {
    expect(momentoRespectoDeVentana(ventanaDaf(), enQuito(0, 15))).toBe("ANTES");
  });
});

describe("caso 8 · después de las 16H30", () => {
  it("a las 17H00 la ventana ya cerró", () => {
    expect(momentoRespectoDeVentana(ventanaDaf(), enQuito(17))).toBe("DESPUES");
  });

  it("a las 16H30 en punto ya cerró: el cierre no se incluye", () => {
    // El servidor evalúa `actual < cierre`; esta función acompaña ese criterio.
    expect(momentoRespectoDeVentana(ventanaDaf(), enQuito(16, 30))).toBe(
      "DESPUES",
    );
  });
});

describe("quién decide es el servidor", () => {
  it("si dice que está abierta, se cree, sin mirar el reloj", () => {
    // Aunque sean las 03H00: el reloj del navegador puede ir mal y manda el servidor.
    expect(
      momentoRespectoDeVentana(ventanaDaf({ abierta: true }), enQuito(3)),
    ).toBe("DENTRO");
  });

  it("una ventana desactivada no restringe nada", () => {
    expect(
      momentoRespectoDeVentana(ventanaDaf({ activo: false }), enQuito(23)),
    ).toBe("SIN_RESTRICCION");
  });

  it("sin estado todavía, no se afirma nada", () => {
    expect(momentoRespectoDeVentana(null, enQuito(14))).toBe("SIN_RESTRICCION");
  });
});

describe("los casos que no se pueden decidir se callan", () => {
  it("una ventana semanal deja hablar solo al servidor", () => {
    // De lunes a viernes: comparar solo la hora daría un aviso equivocado el sábado.
    const semanal = ventanaDaf({ diaApertura: 1, diaCierre: 5 });

    expect(momentoRespectoDeVentana(semanal, enQuito(14))).toBe("FUERA");
  });

  it("sin horas declaradas tampoco se adivina", () => {
    const sinHoras = ventanaDaf({ horaApertura: null, horaCierre: null });

    expect(momentoRespectoDeVentana(sinHoras, enQuito(14))).toBe("FUERA");
  });

  it("si la ventana cruza la medianoche, lo útil es cuándo vuelve a abrir", () => {
    const nocturna = ventanaDaf({ horaApertura: "20:00", horaCierre: "05:00" });

    expect(momentoRespectoDeVentana(nocturna, enQuito(12))).toBe("ANTES");
  });
});

describe("se mide en la zona de la ventana, no en la del navegador", () => {
  it("las 20H00 UTC son las 15H00 en Quito: ya es su turno", () => {
    const momento = new Date("2026-07-31T20:00:00.000Z");

    // A las 15H00 exactas la ventana abre, así que ya no es «antes».
    expect(momentoRespectoDeVentana(ventanaDaf(), momento)).toBe("DESPUES");
  });

  it("las 19H59 UTC son las 14H59 en Quito: todavía no", () => {
    const momento = new Date("2026-07-31T19:59:00.000Z");

    expect(momentoRespectoDeVentana(ventanaDaf(), momento)).toBe("ANTES");
  });
});
