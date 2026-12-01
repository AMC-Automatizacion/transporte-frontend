/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Textos
 * Archivo: texto.util.spec.ts
 * Responsabilidad: Fijar el tipo título de los nombres de formulario (2026-12-01): minúsculas con
 *   los conectores, y las siglas intactas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 */

import { describe, expect, it } from "vitest";

import { nombreEnTitulo } from "./texto.util.ts";

describe("nombreEnTitulo", () => {
  it("los ocho formularios, con sus siglas intactas", () => {
    expect(nombreEnTitulo("OPERATIVOS DE CONTROL FIJOS")).toBe("Operativos de control fijos");
    expect(nombreEnTitulo("CONTROL DE PUNTO DE MANDO OPERATIVO (PMO)")).toBe(
      "Control de punto de mando operativo (PMO)",
    );
    expect(nombreEnTitulo("OPERATIVOS DE CONTROL LIMPIAPARABRISAS")).toBe("Operativos de control limpiaparabrisas");
    expect(nombreEnTitulo("PATRULLA ECU DIURNA")).toBe("Patrulla ECU diurna");
    expect(nombreEnTitulo("PATRULLA ECU DIURNA (UIG - UIT)")).toBe("Patrulla ECU diurna (UIG - UIT)");
    expect(nombreEnTitulo("PATRULLA ECU NOCTURNA")).toBe("Patrulla ECU nocturna");
    expect(nombreEnTitulo("OPERATIVOS E INTERVENCIONES DMIT-DMIP")).toBe("Operativos e intervenciones DMIT-DMIP");
    expect(nombreEnTitulo("INSPECCIONES TÉCNICAS Y GENERALES")).toBe("Inspecciones técnicas y generales");
  });

  it("un nombre ya escrito en tipo título no se toca más que en mayúsculas sueltas", () => {
    expect(nombreEnTitulo("  Control  limpiaparabrisas ")).toBe("Control limpiaparabrisas");
  });
});
