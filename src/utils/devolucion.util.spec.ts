/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · devolver con observaciones
 * Archivo: devolucion.util.spec.ts
 * Responsabilidad: Fijar qué alertas se ofrecen al devolver y cuáles van marcadas, el texto de cada
 *   una, el motivo numerado, lo que se guarda y la lectura del motivo como lista.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 */

import { describe, expect, it } from "vitest";

import type { AporteFaltante } from "../interfaces/Aprobacion.ts";
import type { AlertaJornada, GravedadAlerta } from "./alertasJornada.util.ts";
import {
  alertasIncluidas,
  itemsDelMotivo,
  lineaDeObservacion,
  motivoNumerado,
  observacionesParaDevolver,
  subtituloDeAporte,
} from "./devolucion.util.ts";

const alerta = (tipo: string, gravedad: GravedadAlerta, mensaje: string, operativos: string[] = []): AlertaJornada => ({
  id: tipo,
  tipo,
  gravedad,
  mensaje,
  detalle: "",
  contador: operativos.length || 1,
  operativos,
  accion: "ver",
  observada: false,
});

const PANEL: AlertaJornada[] = [
  alerta("sin-personal", "bloquea", "Operativos sin personal", [
    "OCF-001-10-DIC-2026",
    "OCL-001-10-DIC-2026",
    "OCECU-001-10-DIC-2026",
  ]),
  alerta("aporte-faltante", "depende_de_otros", "Falta el aporte de otro departamento", ["OCECU-001-10-DIC-2026"]),
  alerta("no-ingresados", "depende_de_otros", "Formularios no ingresados"),
  alerta("daf-sin-conductor", "depende_de_otros", "Sin conductor asignado", ["OCPMO-001-10-DIC-2026"]),
  alerta("transporte-liberado", "depende_de_otros", "Transporte liberado", ["OCL-002-10-DIC-2026"]),
  alerta("personal-pendiente", "info", "Personal pendiente", ["OCF-002-10-DIC-2026"]),
];

const APORTE: AporteFaltante = {
  texto:
    "Falta el personal que aporta DMIT · Instrucción en 1 operativo de formulario compartido: OCECU-001-10-DIC-2026 (PATRULLA ECU DIURNA).",
  operativos: 1,
  detalle: [
    {
      departamento: "DMIT · Instrucción",
      formulario: "PATRULLA ECU DIURNA",
      identificadores: ["OCECU-001-10-DIC-2026"],
      operativos: 1,
    },
  ],
};

describe("observacionesParaDevolver · lo que se ofrece y lo marcado por omisión", () => {
  const ofrecidas = observacionesParaDevolver(PANEL, APORTE);
  const porTipo = Object.fromEntries(ofrecidas.map((o) => [o.alerta.tipo, o]));

  it("lo informativo y lo de la DAF no se listan; el resto, en el orden del panel (2026-12-09)", () => {
    expect(ofrecidas.map((o) => o.alerta.tipo)).toEqual(["sin-personal", "aporte-faltante", "no-ingresados"]);
  });

  it("lo que bloquea y lo de otro departamento va marcado", () => {
    expect(porTipo["sin-personal"]).toMatchObject({ clase: "bloquea", marcadaPorDefecto: true });
    expect(porTipo["aporte-faltante"]).toMatchObject({ clase: "otro-departamento", marcadaPorDefecto: true });
    expect(porTipo["no-ingresados"]).toMatchObject({ clase: "otro-departamento", marcadaPorDefecto: true });
  });

  it("el aporte faltante lleva el subtítulo corto, sin el texto largo del servidor", () => {
    expect(porTipo["aporte-faltante"].subtitulo).toBe("DMIT · Instrucción - PATRULLA ECU DIURNA (OCECU-001)");
  });

  it("al que aporta, sin códigos ajenos: la cuenta; sin detalle (servidor anterior), los operativos", () => {
    const aporta: AporteFaltante = {
      texto: "…",
      operativos: 2,
      detalle: [{ departamento: "DMIT · Instrucción", formulario: "PATRULLA ECU NOCTURNA", identificadores: [], operativos: 2 }],
    };
    expect(subtituloDeAporte(aporta, PANEL[1])).toBe("DMIT · Instrucción - PATRULLA ECU NOCTURNA (2 operativos)");
    expect(subtituloDeAporte({ texto: "…", operativos: 1 }, PANEL[1])).toBe("Formulario compartido (OCECU-001)");
  });

  it("cada línea dice el mensaje, la cuenta y los identificadores cortos; el aporte usa el texto del servidor", () => {
    expect(porTipo["sin-personal"].linea).toBe("Operativos sin personal (3): OCF-001, OCL-001, OCECU-001");
    expect(porTipo["aporte-faltante"].linea).toBe(
      "Falta el personal que aporta DMIT · Instrucción en 1 operativo de formulario compartido: OCECU-001 (PATRULLA ECU DIURNA)",
    );
    expect(lineaDeObservacion(PANEL[2])).toBe("Formularios no ingresados (1)");
  });
});

describe("motivoNumerado y alertasIncluidas", () => {
  const ofrecidas = observacionesParaDevolver(PANEL, APORTE);
  const marcadas = ofrecidas.filter((o) => o.marcadaPorDefecto);

  it("numera las marcadas y deja la observación adicional al final", () => {
    expect(motivoNumerado(marcadas.slice(0, 1), "  Revisar el lugar de OCL-001  ")).toBe(
      "1. Operativos sin personal (3): OCF-001, OCL-001, OCECU-001.\n2. Revisar el lugar de OCL-001.",
    );
  });

  it("sin nada marcado ni escrito, el motivo queda vacío", () => {
    expect(motivoNumerado([], "   ")).toBe("");
  });

  it("guarda el tipo y los identificadores completos de cada alerta incluida", () => {
    expect(alertasIncluidas(marcadas.slice(0, 2))).toEqual([
      {
        tipo: "sin-personal",
        operativos: ["OCF-001-10-DIC-2026", "OCL-001-10-DIC-2026", "OCECU-001-10-DIC-2026"],
      },
      { tipo: "aporte-faltante", operativos: ["OCECU-001-10-DIC-2026"] },
    ]);
  });
});

describe("itemsDelMotivo", () => {
  it("lee un motivo numerado como lista, y un texto suelto como texto", () => {
    expect(itemsDelMotivo("1. Primero.\n2. Segundo.")).toEqual(["Primero.", "Segundo."]);
    expect(itemsDelMotivo("Corrija los puntos")).toBeNull();
    expect(itemsDelMotivo("1. Uno.\n3. Salta.")).toBeNull();
  });
});
