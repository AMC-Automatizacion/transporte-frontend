/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Administración de flota
 * Archivo: fichaFlota.spec.ts
 * Responsabilidad: Verificar el acta de parqueadero y el patrón de rotación del conductor, y el texto
 *                  de las alertas de vencimiento que envía el servidor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 */

import { describe, expect, it } from "vitest";

import { esquemaConductor } from "../config/validationSchemas.ts";
import { faltantesDeConductor, textoAlertaVencimiento } from "./flota.util.ts";

const CONDUCTOR = {
  cedula: "1712345678",
  nombreCompleto: "PÉREZ JUAN",
  telefono: "",
  licenciaTipo: "E",
  vehiculoHabitualId: "",
};

const errores = async (valores: object): Promise<string[]> => {
  try {
    await esquemaConductor.validate(valores, { abortEarly: false });
    return [];
  } catch (fallo: unknown) {
    return (fallo as { errors: string[] }).errors;
  }
};

describe("acta de parqueadero del conductor (Art. 8)", () => {
  it("con parqueadero autorizado, el acta es obligatoria", async () => {
    const motivos = await errores({ ...CONDUCTOR, parqueaderoAutorizado: true });
    expect(motivos).toEqual(
      expect.arrayContaining([
        "Con parqueadero autorizado, indique el número de acta.",
        "Indique desde cuándo rige el acta de parqueadero.",
        "Indique hasta cuándo rige el acta de parqueadero.",
      ]),
    );
  });

  it("sin parqueadero, el acta no se pide", async () => {
    expect(
      await errores({ ...CONDUCTOR, parqueaderoAutorizado: false }),
    ).toEqual([]);
  });

  it("la vigencia no puede terminar antes de empezar", async () => {
    const motivos = await errores({
      ...CONDUCTOR,
      parqueaderoAutorizado: true,
      actaParqueaderoNumero: "ACTA-12",
      actaParqueaderoDesde: "2026-10-10",
      actaParqueaderoHasta: "2026-10-01",
    });
    expect(motivos).toEqual(["La vigencia del acta termina antes de empezar."]);
  });
});

/**
 * Versión consolidada (2026-10-06): el aviso de vencimiento lo CALCULA EL SERVIDOR
 * (`alertasVencimiento`, con `DAF_DIAS_AVISO_VENCIMIENTO`). Aquí solo se redacta en palabras.
 */
describe("texto de las alertas de vencimiento del servidor", () => {
  it("vencido: lo dice con la fecha", () => {
    expect(
      textoAlertaVencimiento({ documento: "SOAT", vence: "2026-10-01", dias: -5, estado: "VENCIDO" }),
    ).toBe("SOAT: vencido desde el 2026-10-01");
  });

  it("por vencer: cuántos días faltan, y «hoy»", () => {
    expect(
      textoAlertaVencimiento({ documento: "MATRICULA", vence: "2026-10-07", dias: 1, estado: "POR_VENCER" }),
    ).toBe("Matrícula: vence en 1 día");
    expect(
      textoAlertaVencimiento({ documento: "MATRICULA", vence: "2026-11-20", dias: 45, estado: "POR_VENCER" }),
    ).toBe("Matrícula: vence en 45 días");
    expect(
      textoAlertaVencimiento({ documento: "SOAT", vence: "2026-10-06", dias: 0, estado: "POR_VENCER" }),
    ).toBe("SOAT: vence hoy");
  });
});

describe("patrón de rotación del conductor", () => {
  it("vacío es válido (no es obligatorio)", async () => {
    expect(await errores({ ...CONDUCTOR, patronRotacion: "" })).toEqual([]);
  });

  it("acepta de 2 a 14 letras D, N, E, L, A, también en minúsculas", async () => {
    expect(await errores({ ...CONDUCTOR, patronRotacion: "DDDDDLL" })).toEqual([]);
    expect(await errores({ ...CONDUCTOR, patronRotacion: "ddnnll" })).toEqual([]);
    expect(await errores({ ...CONDUCTOR, patronRotacion: "DNELADNELADNEL" })).toEqual([]);
  });

  it("rechaza otras letras, una sola letra o más de 14", async () => {
    const MENSAJE =
      "El patrón son de 2 a 14 letras: D día, N noche, E ECU noche, L libre, A administrativo.";
    expect(await errores({ ...CONDUCTOR, patronRotacion: "DDXL" })).toEqual([MENSAJE]);
    expect(await errores({ ...CONDUCTOR, patronRotacion: "D" })).toEqual([MENSAJE]);
    expect(await errores({ ...CONDUCTOR, patronRotacion: "DNELADNELADNELA" })).toEqual([MENSAJE]);
  });

  it("no cuenta para «Incompleto»", () => {
    const completo = {
      id: 1,
      cedula: "1712345678",
      nombreCompleto: "PÉREZ JUAN",
      telefono: null,
      licenciaTipo: null,
      vehiculoHabitual: null,
      activo: true,
      sector: "NORTE" as const,
      parqueaderoAutorizado: false,
      tipoContrato: "OCASIONAL" as const,
      patronRotacion: null,
    };
    expect(faltantesDeConductor(completo, "2026-10-06")).toEqual([]);
  });
});
