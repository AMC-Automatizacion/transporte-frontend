/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: registroConfigurable.util.spec.ts
 * Responsabilidad: Fijar las reglas puras del registro horizontal: franja nocturna (espejo del
 *   servidor), transportes apagados y su reemplazo, insignias, pasos, chip de cierre y cargo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 */

import { describe, expect, it } from "vitest";

import type { ConfiguracionDelRegistro } from "../interfaces/Formulario.ts";
import type { TipoTransporte } from "../interfaces/Operativo.ts";
import {
  cargoVisible,
  esHorarioNocturno,
  estadoDePasos,
  insigniasDelFormulario,
  MOTIVO_FRANJA_NOCTURNA,
  MOTIVO_NO_PERMITIDO,
  primerPasoPendiente,
  reemplazoDeTransporte,
  textoDeCierre,
  textoDePaso,
  tonoDeCierre,
  transportesNoPermitidos,
} from "./registroConfigurable.util.ts";
import {
  cuantasExcepciones,
  esExcepcionDeHorario,
  motivoHorarioDePersona,
  textoExcepcionesMantenidas,
  textoHorarioActualizado,
} from "./registroConfigurable.util.ts";

const TODOS: TipoTransporte[] = [
  "COMPLETO",
  "SOLO_MOVILIZACION",
  "SOLO_INICIO",
  "SOLO_FIN",
  "INICIO_Y_FIN",
  "PROPIOS_MEDIOS",
  "OTRA_INSTITUCION",
];

const matriz = (parcial: Partial<ConfiguracionDelRegistro> = {}): ConfiguracionDelRegistro => ({
  nombreCorto: "PMO",
  color: "#FCE5CD",
  grupos: [{ area: "OPERATIVOS", codigo: "uo", etiqueta: "Unidad de Operativos", compartido: false }],
  vehiculoObligatorio: false,
  conductorNocturno: true,
  transporteSugerido: "PROPIOS_MEDIOS",
  transportesPermitidos: TODOS,
  usaTipoOcIc: false,
  multiZona: false,
  seleccionUnica: false,
  prefijos: [],
  franjaNocturna: { inicio: "20:00", fin: "05:00" },
  horariosFrecuentes: [],
  ...parcial,
});

const FRANJA = { inicio: "20:00", fin: "05:00" };

describe("franja nocturna, espejo de RangoHorario.esNocturno", () => {
  it("toca la franja: 16H30–00H30 y 20H00–04H00 sí; 08H00–16H00 y 12H00–20H00 no", () => {
    expect(esHorarioNocturno({ horaInicio: "16:30", horaFin: "00:30" }, FRANJA)).toBe(true);
    expect(esHorarioNocturno({ horaInicio: "20:00", horaFin: "04:00" }, FRANJA)).toBe(true);
    expect(esHorarioNocturno({ horaInicio: "08:00", horaFin: "16:00" }, FRANJA)).toBe(false);
    // Intervalos semiabiertos: terminar a las 20H00 no es entrar en la franja.
    expect(esHorarioNocturno({ horaInicio: "12:00", horaFin: "20:00" }, FRANJA)).toBe(false);
    expect(esHorarioNocturno({ horaInicio: "", horaFin: "" }, FRANJA)).toBe(false);
  });
});

describe("transportes que no se pueden elegir", () => {
  it("de noche con conductor nocturno se apagan los tipos sin conductor de la DAF (D3)", () => {
    const motivos = transportesNoPermitidos(matriz(), { horaInicio: "20:00", horaFin: "04:00" }, TODOS);
    expect(motivos.get("PROPIOS_MEDIOS")).toBe(MOTIVO_FRANJA_NOCTURNA);
    expect(motivos.get("OTRA_INSTITUCION")).toBe(MOTIVO_FRANJA_NOCTURNA);
    expect(motivos.has("COMPLETO")).toBe(false);
  });

  it("de día no se apaga nada si el formulario permite los siete", () => {
    expect(transportesNoPermitidos(matriz(), { horaInicio: "08:00", horaFin: "16:00" }, TODOS).size).toBe(0);
  });

  it("los no permitidos por el formulario se apagan con su motivo", () => {
    const motivos = transportesNoPermitidos(
      matriz({ conductorNocturno: false, transportesPermitidos: ["COMPLETO", "SOLO_INICIO"] }),
      null,
      TODOS,
    );
    expect(motivos.get("PROPIOS_MEDIOS")).toBe(MOTIVO_NO_PERMITIDO);
    expect(motivos.get("SOLO_FIN")).toBe(MOTIVO_NO_PERMITIDO);
  });

  it("si el elegido quedó apagado, pasa a Completo; si no, nada", () => {
    const motivos = new Map<TipoTransporte, string>([["PROPIOS_MEDIOS", MOTIVO_FRANJA_NOCTURNA]]);
    expect(reemplazoDeTransporte("PROPIOS_MEDIOS", motivos, matriz())).toBe("COMPLETO");
    expect(reemplazoDeTransporte("SOLO_INICIO", motivos, matriz())).toBeNull();
  });
});

describe("insignias de la barra del formulario", () => {
  it("compartido, OC/IC, varias zonas y una persona, según la matriz", () => {
    expect(insigniasDelFormulario(matriz())).toEqual([]);
    expect(
      insigniasDelFormulario(
        matriz({
          grupos: [
            { area: "INSTRUCCION", codigo: "pi", etiqueta: "Personal de Instrucción", compartido: true },
            { area: "OPERATIVOS", codigo: "uo", etiqueta: "Unidad de Operativos", compartido: false },
          ],
          usaTipoOcIc: true,
        }),
      ),
    ).toEqual(["Compartido · 2 grupos", "Tipo OC / IC"]);
    expect(
      insigniasDelFormulario(
        matriz({
          grupos: [
            { area: "GENERAL", codigo: "ig", etiqueta: "Inspector General", compartido: false },
            { area: "TECNICO", codigo: "it", etiqueta: "Inspector Técnico", compartido: false },
          ],
          multiZona: true,
          seleccionUnica: true,
        }),
      ),
    ).toEqual(["Varias zonas", "Una persona por operativo"]);
  });
});

describe("estado de los pasos", () => {
  it("Horario primero; luego Datos con lo que falta; el texto del chip lo dice", () => {
    const pasos = estadoDePasos({
      horario: { horaInicio: "", horaFin: "" },
      faltaDatos: ["zonal", "punto de encuentro"],
      faltaTipoDePersonal: false,
      personas: 0,
      faltaPersonal: null,
      transporte: "COMPLETO",
    });
    expect(primerPasoPendiente(pasos)).toBe("horario");
    expect(textoDePaso(pasos[1], false)).toBe("Datos · falta zonal");
    expect(textoDePaso(pasos[3], false)).toBe("✓ Transporte");
    expect(textoDePaso(pasos[2], true)).toBe("Persona");
  });

  it("en varias zonas sin tipo de personal, Datos dice «falta tipo de personal»", () => {
    const pasos = estadoDePasos({
      horario: { horaInicio: "08:00", horaFin: "16:00" },
      faltaDatos: [],
      faltaTipoDePersonal: true,
      personas: 0,
      faltaPersonal: null,
      transporte: "COMPLETO",
    });
    expect(primerPasoPendiente(pasos)).toBe("datos");
    expect(textoDePaso(pasos[1], true)).toBe("Datos · falta tipo de personal");
  });
});

describe("chip de cierre y cargo", () => {
  it("azul con más de 30 min, naranja hasta 30 y rojo hasta 10", () => {
    expect(tonoDeCierre(148)).toBe("info");
    expect(tonoDeCierre(30)).toBe("aviso");
    expect(tonoDeCierre(10)).toBe("error");
    expect(textoDeCierre("13:49", 148)).toBe("⏱ Cierra hoy 1:49 PM · quedan 2 h 28 min");
    expect(textoDeCierre("13:49", 45)).toBe("⏱ Cierra hoy 1:49 PM · quedan 45 min");
  });

  it("«Sin cargo» si falta o no es un cargo", () => {
    expect(cargoVisible(null)).toBe("Sin cargo");
    expect(cargoVisible("ok")).toBe("Sin cargo");
    expect(cargoVisible("  ")).toBe("Sin cargo");
    expect(cargoVisible("Agente AMC")).toBe("Agente AMC");
  });
});

describe("horario por persona (2026-11-25, PLAN-registro-horario-por-persona)", () => {
  const base = { horaInicio: "08:00", horaFin: "16:30" };

  it("es excepción solo un horario completo y distinto del operativo", () => {
    expect(esExcepcionDeHorario({ horaInicio: "10:00", horaFin: "18:00" }, base)).toBe(true);
    expect(esExcepcionDeHorario({ horaInicio: "08:00", horaFin: "16:30" }, base)).toBe(false);
    expect(esExcepcionDeHorario({ horaInicio: "10:00", horaFin: "" }, base)).toBe(false);
    expect(esExcepcionDeHorario({}, base)).toBe(false);
    expect(esExcepcionDeHorario({ horaInicio: "10:00", horaFin: "18:00" }, null)).toBe(false);
    expect(
      cuantasExcepciones([{ horaInicio: "10:00", horaFin: "18:00" }, { horaInicio: "08:00", horaFin: "16:30" }], base),
    ).toBe(1);
  });

  it("valida formato, fin distinto del inicio y el cruce con otro operativo del día", () => {
    expect(motivoHorarioDePersona({ horaInicio: "08:15", horaFin: "16:00" })).toBe(
      "Ingrese el inicio y el fin (en punto o y media).",
    );
    expect(motivoHorarioDePersona({ horaInicio: "10:00", horaFin: "10:00" })).toBe("El fin debe ser distinto al inicio.");
    expect(
      motivoHorarioDePersona({ horaInicio: "14:00", horaFin: "20:00" }, [{ horaInicio: "18:00", horaFin: "22:00" }]),
    ).toBe("Tiene otro operativo de 6:00 PM a 10:00 PM");
    expect(motivoHorarioDePersona({ horaInicio: "20:00", horaFin: "04:00" })).toBeNull();
  });

  it("textos del aviso", () => {
    expect(textoHorarioActualizado("SOSA PEREZ JOSE")).toBe("🕘 Horario de SOSA actualizado");
    expect(textoExcepcionesMantenidas(0)).toBeNull();
    expect(textoExcepcionesMantenidas(1)).toBe("1 persona mantiene su horario distinto");
    expect(textoExcepcionesMantenidas(3)).toBe("3 personas mantienen su horario distinto");
  });
});
