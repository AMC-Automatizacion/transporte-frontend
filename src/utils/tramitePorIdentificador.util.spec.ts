/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: tramitePorIdentificador.util.spec.ts
 * Responsabilidad: Fijar las decisiones de las filas de trámite: las filas siguen a la cantidad,
 *   memorando y motivo solo sin trámite, lo que falta en la barra, el trámite en un solo id (D3) y
 *   el cuerpo que viaja por id.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 */

import { describe, expect, it } from "vitest";

import { comoZonasDelRegistro, type ZonaCaptura } from "./registroPorZonas.util.ts";
import {
  copiarPrimeraAVacias,
  esPegadoDeVariasFilas,
  faltantesDeTramite,
  filaCompleta,
  filasDeZona,
  filasQueSePierden,
  filaSinTramite,
  idCorto,
  identificadorCompleto,
  idsDeFilas,
  lineaSinTramite,
  pegarDesdeExcel,
  resumenDeFilas,
  tramitesParaEnviar,
  tramitesUsados,
  type FilaTramite,
} from "./tramitePorIdentificador.util.ts";

const sin = (memorando = "", motivo = ""): FilaTramite => ({
  codigoTramite: null,
  memorandoOficio: memorando,
  motivoSinTramite: motivo,
});
const con = (codigo: string): FilaTramite => ({ ...filaSinTramite(), codigoTramite: codigo });

describe("filas de una zona", () => {
  it("hay una fila por unidad de la cantidad, y subirla agrega filas vacías", () => {
    expect(filasDeZona({ cantidad: 3, tramites: [con("A")] })).toEqual([con("A"), sin(), sin()]);
  });

  it("bajar la cantidad recorta las últimas y solo avisa de las que tienen datos", () => {
    const zona = { cantidad: 3, tramites: [sin(), sin("M-2", ""), sin()] };
    expect(filasDeZona({ ...zona, cantidad: 1 })).toHaveLength(1);
    expect(filasQueSePierden(zona, 1)).toEqual([sin("M-2", "")]);
    expect(filasQueSePierden(zona, 2)).toEqual([]);
    expect(filasQueSePierden(zona, 4)).toEqual([]);
  });
});

describe("qué exige cada fila", () => {
  it("sin trámite pide memorando Y motivo; con trámite no pide nada más", () => {
    expect(filaCompleta(sin())).toBe(false);
    expect(filaCompleta(sin("M-1", "  "))).toBe(false);
    expect(filaCompleta(sin("M-1", "Motivo"))).toBe(true);
    expect(filaCompleta(con("A"))).toBe(true);
  });

  it("la barra dice en qué ids falta, con el id corto", () => {
    const zonas = [{ cantidad: 2, tramites: [con("A"), sin("M", "")] }];
    const ids = [["IG-001-11-DIC-2026", "IG-002-11-DIC-2026"]];
    expect(faltantesDeTramite(zonas, ids)).toEqual(["falta memorando/motivo en IG-002"]);
    expect(faltantesDeTramite([{ cantidad: 1, tramites: [con("A")] }], ids)).toEqual([]);
  });
});

describe("ids de las filas", () => {
  it("arma el id completo con la fecha de la jornada", () => {
    expect(identificadorCompleto("IG", 2, "2026-12-11")).toBe("IG-002-11-DIC-2026");
    expect(idCorto("IG-002-11-DIC-2026")).toBe("IG-002");
  });

  it("lo guardado se respeta y lo nuevo sigue la vista previa zona por zona", () => {
    const zonas = [
      { cantidad: 2, tramites: [{ ...sin(), operativoId: 7, identificador: "IG-010-11-DIC-2026" }] },
      { cantidad: 1 },
    ];
    expect(idsDeFilas(zonas, { prefijo: "IG", siguiente: 30 }, "2026-12-11")).toEqual([
      ["IG-010-11-DIC-2026", "IG-030-11-DIC-2026"],
      ["IG-031-11-DIC-2026"],
    ]);
    expect(idsDeFilas([{ cantidad: 1 }], null, null)).toEqual([["Zona 1 · fila 1"]]);
  });
});

describe("D3 · un trámite en un solo id", () => {
  it("dice dónde está cada trámite elegido", () => {
    const zonas = [{ cantidad: 2, tramites: [con("A"), sin()] }, { cantidad: 1, tramites: [con("B")] }];
    const usados = tramitesUsados(zonas, [["IG-001", "IG-002"], ["IG-003"]]);
    expect(usados.get("A")).toEqual({ zona: 0, fila: 0, id: "IG-001" });
    expect(usados.get("B")?.id).toBe("IG-003");
    expect(usados.size).toBe(2);
  });
});

describe("lo que viaja", () => {
  it("con trámite solo el código; sin él memorando y motivo recortados; el id existente al editar", () => {
    const zona = {
      cantidad: 2,
      tramites: [{ ...con("A"), operativoId: 5, memorandoOficio: "viejo" }, sin(" M-2 ", " Motivo ")],
    };
    expect(tramitesParaEnviar(zona)).toEqual([
      { operativoId: 5, codigoTramite: "A" },
      { memorandoOficio: "M-2", motivoSinTramite: "Motivo" },
    ]);
  });

  it("el cuerpo del registro lleva las filas solo con la marca del formulario", () => {
    const zona = {
      zonalId: 1,
      puntoId: 2,
      cantidad: 1,
      institucionIds: [],
      tipoControlIds: [3],
      tramites: [sin("M-1", "Motivo 1")],
    } satisfies ZonaCaptura;
    expect(comoZonasDelRegistro([zona], true)[0]?.tramites).toEqual([
      { memorandoOficio: "M-1", motivoSinTramite: "Motivo 1" },
    ]);
    expect(comoZonasDelRegistro([zona])[0]?.tramites).toBeUndefined();
  });

  it("la línea de Jornada y Matriz", () => {
    expect(lineaSinTramite({ memorando: "M-1", motivo: "Sin asignación" })).toBe(
      "Sin trámite - M-1 - Sin asignación",
    );
    expect(lineaSinTramite(null)).toBeNull();
  });
});

describe("ventana de la zona (2026-12-10)", () => {
  it("«N de M completos» cuenta con trámite o con memorando y motivo", () => {
    expect(resumenDeFilas([con("A"), sin("M", "X"), sin("M", ""), sin()])).toEqual({
      completos: 2,
      total: 4,
    });
  });

  it("la barra corta a tres ids y cuenta el resto", () => {
    const zonas = [{ cantidad: 5 }];
    const ids = [["IG-001", "IG-002", "IG-003", "IG-004", "IG-005"]];
    expect(faltantesDeTramite(zonas, ids)).toEqual([
      "falta memorando/motivo en IG-001, IG-002, IG-003 y 2 más",
    ]);
  });

  it("copiar la primera fila completa solo llena celdas vacías de filas sin trámite", () => {
    const filas = [sin("", "solo motivo"), sin("M-1", "Motivo 1"), con("T"), sin("", ""), sin("M-9", "")];
    expect(copiarPrimeraAVacias(filas)).toEqual([
      sin("M-1", "solo motivo"),
      sin("M-1", "Motivo 1"),
      con("T"),
      sin("M-1", "Motivo 1"),
      sin("M-9", "Motivo 1"),
    ]);
    // Sin ninguna completa, no cambia nada.
    expect(copiarPrimeraAVacias([sin("M", ""), sin()])).toEqual([sin("M", ""), sin()]);
  });

  it("pegar varias líneas de Excel llena hacia abajo: memorando, tabulador, motivo", () => {
    const texto = "M-1\tMotivo 1\r\nM-2\tMotivo 2\nM-3\n";
    expect(esPegadoDeVariasFilas(texto)).toBe(true);
    expect(esPegadoDeVariasFilas("M-1\tMotivo\n")).toBe(false);
    const filas = [sin(), sin("viejo", "queda"), sin("x", "conserva"), sin()];
    expect(pegarDesdeExcel(filas, 1, texto)).toEqual([
      sin(),
      sin("M-1", "Motivo 1"),
      sin("M-2", "Motivo 2"),
      sin("M-3", ""),
    ]);
  });

  it("D1: las filas con trámite se saltan sin gastar línea; lo que sobra se descarta y se recorta el largo", () => {
    const largo = "x".repeat(70);
    const filas = [sin(), con("T"), sin()];
    expect(pegarDesdeExcel(filas, 0, `${largo}\tA\nM-2\tB\nM-3\tC`)).toEqual([
      sin("x".repeat(60), "A"),
      con("T"),
      sin("M-2", "B"),
    ]);
  });
});
