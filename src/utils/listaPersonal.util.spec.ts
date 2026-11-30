/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: listaPersonal.util.spec.ts
 * Responsabilidad: Fijar las reglas puras del aviso de carga alta: cuándo sale, a quién propone,
 *   los términos «Carga baja · media · alta» y la nota que deja «Agregar igual». Desde el
 *   2026-11-26, también la página de la lista (`paginaDePersonal`).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * Plan: `transporte-backend/docs/PLAN-aviso-carga-alta.md` (D2 opción A, D3, D5).
 */

import { describe, expect, it } from "vitest";

import type { AreaPersonal } from "../interfaces/Formulario.ts";
import type { PersonaElegible } from "../interfaces/Personal.ts";
import {
  alternativasDeCarga,
  esNotaCargaAltaDe,
  notaCargaAlta,
  paginaDePersonal,
  pideAvisoCargaAlta,
  type GrupoDeLista,
  textoDesviacion,
  TEXTO_CLASE,
  vecesLaCuota,
} from "./listaPersonal.util.ts";

const persona = (
  id: number,
  apellidos: string,
  area: AreaPersonal,
  extra: Partial<PersonaElegible> = {},
): PersonaElegible => ({
  id,
  apellidos,
  nombres: "PRUEBA",
  area,
  cargo: "Agente",
  elegible: true,
  motivo: null,
  ...extra,
});

const horario = { horaInicio: "08:00", horaFin: "16:00" };

describe("términos «Carga baja · media · alta» (D5)", () => {
  it("la clase se lee con los términos de antes; el cálculo no cambia", () => {
    expect(TEXTO_CLASE).toEqual({ bajo: "Carga baja", en: "Carga media", sobre: "Carga alta" });
    expect(textoDesviacion(persona(1, "A", "OPERATIVOS", { indiceCarga: 9, cuotaJusta: 6 }))).toBe(
      "Carga alta · +3 sobre la cuota",
    );
    expect(textoDesviacion(persona(1, "A", "OPERATIVOS", { indiceCarga: 2, cuotaJusta: 6 }))).toBe(
      "Carga baja · 4 bajo la cuota",
    );
    expect(textoDesviacion(persona(1, "A", "OPERATIVOS", { indiceCarga: 6, cuotaJusta: 6 }))).toBe("Carga media");
  });
});

describe("el nivel lo decide la API por operativos (`nivelCarga`, 2026-11-30)", () => {
  // Caso de ABAD MOLINA VERONICA (30-NOV): el primer operativo de la semana, única del puesto con carga.
  const conPrimerOperativo = persona(1, "ABAD", "OPERATIVOS", {
    indiceCarga: 8,
    cuotaJusta: 1.3,
    desviacionCarga: 6.7,
    nivelEquidad: "ENCIMA",
    nivelCarga: "VERDE",
    operativosAsignados: 1,
  });

  it("con 1 operativo la API dice VERDE: «Carga baja», aunque pase la cuota del puesto", () => {
    expect(textoDesviacion(conPrimerOperativo)).toBe("Carga baja");
    expect(pideAvisoCargaAlta(conPrimerOperativo)).toBe(false);
  });

  it("con ROJO de la API sí es «Carga alta» y pide el aviso", () => {
    const alta = { ...conPrimerOperativo, nivelCarga: "ROJO" as const, operativosAsignados: 3 };
    expect(textoDesviacion(alta)).toBe("Carga alta · +6,7 sobre la cuota");
    expect(pideAvisoCargaAlta(alta)).toBe(true);
  });

  it("sin `nivelCarga` (servidor anterior) se usa la equidad", () => {
    expect(pideAvisoCargaAlta({ ...conPrimerOperativo, nivelCarga: undefined })).toBe(true);
  });
});

describe("aviso de carga alta", () => {
  it("sale solo con «Carga alta» (equidad), no con media ni baja", () => {
    expect(pideAvisoCargaAlta(persona(1, "A", "OPERATIVOS", { nivelEquidad: "ENCIMA" }))).toBe(true);
    expect(pideAvisoCargaAlta(persona(1, "A", "OPERATIVOS", { nivelEquidad: "EQUILIBRADO" }))).toBe(false);
    expect(pideAvisoCargaAlta(persona(1, "A", "OPERATIVOS", { nivelEquidad: "DEBAJO" }))).toBe(false);
    // Sin nivel del servidor: más del 120 % de la cuota.
    expect(pideAvisoCargaAlta(persona(1, "A", "OPERATIVOS", { indiceCarga: 7.3, cuotaJusta: 6 }))).toBe(true);
    expect(pideAvisoCargaAlta(persona(1, "A", "OPERATIVOS", { indiceCarga: 7.2, cuotaJusta: 6 }))).toBe(false);
  });

  it("alternativas: mismo puesto, disponibles, no elegidas, con menos índice y de menor a mayor", () => {
    const alta = persona(1, "ALTA", "OPERATIVOS", { indiceCarga: 9 });
    const candidatos = [
      alta,
      persona(2, "B", "OPERATIVOS", { indiceCarga: 3 }),
      persona(3, "C", "OPERATIVOS", { indiceCarga: 1 }),
      persona(4, "ELEGIDA", "OPERATIVOS", { indiceCarga: 0 }),
      persona(5, "OTRO PUESTO", "INSTRUCCION", { indiceCarga: 0 }),
      persona(6, "MAS", "OPERATIVOS", { indiceCarga: 12 }),
      persona(7, "NO ELEGIBLE", "OPERATIVOS", { indiceCarga: 0, elegible: false, motivo: "Ausente" }),
      persona(8, "OCUPADA", "OPERATIVOS", {
        indiceCarga: 0,
        operativosDelDia: [
          { ajeno: false, identificador: "OCF-001", formulario: { numero: 1, codigo: "FIJOS" }, horaInicio: "10:00", horaFin: "12:00", zonal: null, punto: null },
        ],
      }),
    ];
    expect(alternativasDeCarga(alta, candidatos, new Set([4]), horario).map((p) => p.id)).toEqual([3, 2]);
  });

  it("la nota de «Agregar igual»: persona, índice, cuota y motivo si lo hay", () => {
    const alta = persona(1, "VELASQUEZ ARIAS", "OPERATIVOS", { nombres: "CHRISTIAN GUSTAVO", indiceCarga: 9.24, cuotaJusta: 6 });
    expect(notaCargaAlta(alta, "  conoce el sector ")).toBe(
      "Agregado con carga alta: VELASQUEZ ARIAS CHRISTIAN GUSTAVO · índice 9,2 · cuota 6 · Motivo: conoce el sector",
    );
    const sinMotivo = notaCargaAlta(alta, "");
    expect(sinMotivo).toBe("Agregado con carga alta: VELASQUEZ ARIAS CHRISTIAN GUSTAVO · índice 9,2 · cuota 6");
    expect(esNotaCargaAltaDe(sinMotivo, "VELASQUEZ ARIAS CHRISTIAN GUSTAVO")).toBe(true);
    expect(esNotaCargaAltaDe(sinMotivo, "VELASQUEZ ARIAS")).toBe(false);
    expect(vecesLaCuota(alta)).toBe("1,5× la cuota justa");
  });
});

describe("paginaDePersonal (2026-11-26, PLAN-registro-paginacion-personal)", () => {
  const grupo = (area: AreaPersonal, desde: number, cuantas: number): GrupoDeLista => {
    const personas = Array.from({ length: cuantas }, (_, i) => persona(desde + i, `P${desde + i}`, area));
    return { area, etiqueta: area, personas, disponibles: cuantas };
  };

  it("38 personas dan 7 páginas de 6; la 2 va de la 7 a la 12", () => {
    const lista = [grupo("OPERATIVOS", 1, 38)];
    const pagina = paginaDePersonal(lista, 1, 6);
    expect(pagina.totalPaginas).toBe(7);
    expect(pagina.total).toBe(38);
    expect(pagina.grupos[0].visibles.map((p) => p.id)).toEqual([7, 8, 9, 10, 11, 12]);
    expect(paginaDePersonal(lista, 6, 6).grupos[0].visibles).toHaveLength(2);
  });

  it("un puesto partido sigue en la página siguiente con «(cont.)» y conserva sus datos enteros", () => {
    const lista = [grupo("INSTRUCCION", 1, 4), grupo("OPERATIVOS", 10, 5)];
    const primera = paginaDePersonal(lista, 0, 6);
    expect(primera.grupos.map((g) => [g.area, g.visibles.length, g.continuacion])).toEqual([
      ["INSTRUCCION", 4, false],
      ["OPERATIVOS", 2, false],
    ]);
    const segunda = paginaDePersonal(lista, 1, 6);
    expect(segunda.grupos).toHaveLength(1);
    expect(segunda.grupos[0].continuacion).toBe(true);
    expect(segunda.grupos[0].visibles.map((p) => p.id)).toEqual([12, 13, 14]);
    expect(segunda.grupos[0].personas).toHaveLength(5);
    expect(segunda.grupos[0].disponibles).toBe(5);
  });

  it("una página fuera de rango va a la última válida; sin personas, una sola página vacía", () => {
    const lista = [grupo("OPERATIVOS", 1, 8)];
    expect(paginaDePersonal(lista, 5, 6).pagina).toBe(1);
    expect(paginaDePersonal(lista, -2, 6).pagina).toBe(0);
    expect(paginaDePersonal(lista, 4, 3).pagina).toBe(2);
    expect(paginaDePersonal([], 3, 6)).toEqual({ pagina: 0, totalPaginas: 1, total: 0, grupos: [] });
  });
});

