/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Id Operativo con tipo elegible
 * Archivo: tipoOperativo.spec.ts
 * Responsabilidad: Fijar la regla del tipo por defecto, el formato del Id y los textos de la administración.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * Es el espejo del backend: las mismas entradas dan el mismo tipo propuesto que
 * `configuracion-id-operativo.spec.ts`.
 */

import { describe, expect, it } from "vitest";

import type { ConfiguracionIdOperativo, FormularioAdmin } from "../interfaces/Formulario.ts";
import {
  componerIdentificador,
  describirIdOperativo,
  ejemplosDeId,
  errorDeConfiguracionId,
  esTipoElegible,
  textoDeLaRegla,
  tipoPorDefecto,
} from "./tipoOperativo.util.ts";

const AMC = 371;
const PPNN = 374;

const REGLA = {
  criterio: "INSTITUCIONES_EXACTAS" as const,
  institucionIds: [AMC],
  tipoSiCumple: "IC",
  tipoEnOtroCaso: "OC",
};

const FORMULARIO_7: ConfiguracionIdOperativo = {
  modo: "TIPO_ELEGIBLE",
  tipos: [
    { codigo: "OC", nombre: "Operativo de Control", orden: 1, activo: true },
    { codigo: "IC", nombre: "Intervención de Control", orden: 2, activo: true },
  ],
  regla: REGLA,
};

describe("tipoPorDefecto (2026-11-18)", () => {
  it("solo AMC → IC", () => {
    expect(tipoPorDefecto(FORMULARIO_7, [AMC])).toBe("IC");
  });

  it("AMC + PPNN → OC", () => {
    expect(tipoPorDefecto(FORMULARIO_7, [AMC, PPNN])).toBe("OC");
  });

  it("cualquier otra combinación → OC, también sin instituciones", () => {
    expect(tipoPorDefecto(FORMULARIO_7, [PPNN])).toBe("OC");
    expect(tipoPorDefecto(FORMULARIO_7, [])).toBe("OC");
  });

  it("sin regla, el primer activo; con la regla apuntando a un inactivo, también", () => {
    expect(tipoPorDefecto({ ...FORMULARIO_7, regla: null }, [AMC])).toBe("OC");
    const sinIc = {
      ...FORMULARIO_7,
      tipos: FORMULARIO_7.tipos.map((tipo) => ({ ...tipo, activo: tipo.codigo !== "IC" })),
    };
    expect(tipoPorDefecto(sinIc, [AMC])).toBe("OC");
  });

  it("un formulario de prefijo fijo no propone tipo", () => {
    const fijo: ConfiguracionIdOperativo = { modo: "PREFIJO_FIJO", tipos: [], regla: null };
    expect(esTipoElegible(fijo)).toBe(false);
    expect(esTipoElegible(undefined)).toBe(false);
    expect(tipoPorDefecto(fijo, [AMC])).toBeNull();
  });
});

describe("componerIdentificador · formato <PREFIJO>-<NNN>-<DD>-<MES>-<AAAA>", () => {
  it("compone los ejemplos del negocio", () => {
    expect(componerIdentificador("IC", 1, "2026-08-27")).toBe("IC-001-27-AGO-2026");
    expect(componerIdentificador("OC", 22, "2026-08-27")).toBe("OC-022-27-AGO-2026");
  });

  it.each([
    ["01", "ENE"],
    ["02", "FEB"],
    ["03", "MAR"],
    ["04", "ABR"],
    ["05", "MAY"],
    ["06", "JUN"],
    ["07", "JUL"],
    ["08", "AGO"],
    ["09", "SEP"],
    ["10", "OCT"],
    ["11", "NOV"],
    ["12", "DIC"],
  ])("el mes %s se escribe %s", (mes, abreviatura) => {
    expect(componerIdentificador("OC", 3, `2026-${mes}-05`)).toBe(`OC-003-05-${abreviatura}-2026`);
  });
});

describe("textos de la administración", () => {
  const fila = (parcial: Partial<FormularioAdmin>) =>
    ({ prefijoMostrado: "OCF", idOperativo: undefined, ...parcial }) as FormularioAdmin;

  it("la columna «Id Operativo» dice prefijo fijo o los tipos elegibles", () => {
    expect(describirIdOperativo(fila({}))).toBe("Prefijo fijo: OCF");
    expect(describirIdOperativo(fila({ idOperativo: FORMULARIO_7 }))).toBe(
      "Tipo elegible: OC / IC",
    );
  });

  it("da un Id de ejemplo por prefijo", () => {
    expect(ejemplosDeId(fila({}), "2026-08-27")).toEqual(["OCF-001-27-AGO-2026"]);
    expect(ejemplosDeId(fila({ idOperativo: FORMULARIO_7 }), "2026-08-27")).toEqual([
      "OC-001-27-AGO-2026",
      "IC-001-27-AGO-2026",
    ]);
  });

  it("dice la regla con las siglas del catálogo", () => {
    expect(textoDeLaRegla(FORMULARIO_7.regla, [{ id: AMC, sigla: "AMC" }])).toBe(
      "Si las instituciones son solo AMC → IC; en cualquier otro caso → OC.",
    );
    expect(textoDeLaRegla(null, [])).toContain("primer tipo activo");
  });
});

describe("errorDeConfiguracionId", () => {
  it("acepta la del formulario 7 y siempre el prefijo fijo", () => {
    expect(errorDeConfiguracionId(FORMULARIO_7)).toBeNull();
    expect(errorDeConfiguracionId({ ...FORMULARIO_7, modo: "PREFIJO_FIJO", tipos: [] })).toBeNull();
  });

  it("exige al menos un tipo activo, códigos válidos y sin repetir", () => {
    expect(
      errorDeConfiguracionId({
        ...FORMULARIO_7,
        tipos: FORMULARIO_7.tipos.map((tipo) => ({ ...tipo, activo: false })),
        regla: null,
      }),
    ).toBe("Debe quedar al menos un tipo activo.");
    expect(
      errorDeConfiguracionId({
        ...FORMULARIO_7,
        tipos: [{ codigo: "o1", nombre: "x", orden: 1, activo: true }],
        regla: null,
      }),
    ).toContain("«o1»");
    expect(
      errorDeConfiguracionId({
        ...FORMULARIO_7,
        tipos: [FORMULARIO_7.tipos[0], FORMULARIO_7.tipos[0]],
        regla: null,
      }),
    ).toContain("repetido");
  });

  it("la regla necesita instituciones y tipos activos", () => {
    expect(
      errorDeConfiguracionId({
        ...FORMULARIO_7,
        regla: { ...REGLA, institucionIds: [] },
      }),
    ).toContain("al menos una institución");
  });
});
