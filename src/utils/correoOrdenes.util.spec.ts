/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · envío por correo
 * Archivo: correoOrdenes.util.spec.ts
 * Responsabilidad: Fijar qué se marca al abrir el envío, las tandas y los textos de estado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 */

import { describe, expect, it } from "vitest";

import type { OrdenFirmadaParaCorreo } from "../interfaces/Documento.ts";
import {
  cantidadPorEnviar,
  enTandas,
  enviosDeSeleccion,
  resumenEnvio,
  seleccionInicial,
  textoUltimoEnvio,
} from "./correoOrdenes.util.ts";

const orden = (
  ordenId: number,
  parcial: Partial<OrdenFirmadaParaCorreo> = {},
): OrdenFirmadaParaCorreo => ({
  ordenId,
  codigo: `OS-${ordenId}`,
  numeroOrden: `AMC-OS-0000560${ordenId}-2026`,
  funcionario: `PERSONA ${ordenId}`,
  operativoId: ordenId,
  operativo: `OCPMO-00${ordenId}-12-NOV-2026`,
  correos: [
    { direccion: `p${ordenId}@quito.gob.ec`, tipo: "INSTITUCIONAL" },
    { direccion: `p${ordenId}@correo.com`, tipo: "PERSONAL" },
  ],
  ultimoEnvio: null,
  ...parcial,
});

const entregada = {
  estado: "ENVIADO" as const,
  destinatarios: ["p2@quito.gob.ec"],
  aceptados: ["p2@quito.gob.ec"],
  rechazados: [],
  motivo: null,
  simulado: false,
  enviadoEn: "2026-11-12T20:04:00.000Z",
};

describe("envío de órdenes por correo · reglas puras", () => {
  it("al abrir marca el institucional de las no entregadas; las entregadas y las sin correo quedan sin marcar", () => {
    const ordenes = [
      orden(1),
      orden(2, { ultimoEnvio: entregada }),
      orden(3, { correos: [] }),
      orden(4, { correos: [{ direccion: "p4@correo.com", tipo: "PERSONAL" }] }),
    ];

    expect(seleccionInicial(ordenes)).toEqual({
      1: ["p1@quito.gob.ec"],
      4: ["p4@correo.com"],
    });
    expect(cantidadPorEnviar(ordenes)).toBe(2);
  });

  it("solo viajan las órdenes con algún correo elegido", () => {
    const ordenes = [orden(1), orden(2)];
    expect(enviosDeSeleccion(ordenes, { 1: [], 2: ["p2@correo.com"] })).toEqual([
      { ordenId: 2, correos: ["p2@correo.com"] },
    ]);
  });

  it("parte en tandas de 10", () => {
    expect(enTandas(Array.from({ length: 23 }, (_, i) => i), 10).map((t) => t.length)).toEqual([
      10, 10, 3,
    ]);
  });

  it("dice cuándo y a quién se entregó, en hora de Quito, y el resumen del envío", () => {
    expect(textoUltimoEnvio(entregada)).toBe("En cola de envío desde el 12/11/2026 3:04 PM para p2@quito.gob.ec");
    expect(
      resumenEnvio([
        { ordenId: 1, codigo: null, funcionario: null, estado: "ENVIADO", aceptados: [], rechazados: [], motivo: null },
        { ordenId: 2, codigo: null, funcionario: null, estado: "FALLIDO", aceptados: [], rechazados: [], motivo: "x" },
      ]),
    ).toBe("1 en cola de envío · 1 sin enviar");
  });
});
