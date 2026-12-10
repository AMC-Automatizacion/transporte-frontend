/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Buscadores del registro de operativo
 * Archivo: busqueda.util.spec.ts
 * Responsabilidad: Probar la búsqueda sin tildes y el resaltado, y el filtro del buscador de hora.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 */

import { describe, expect, it } from "vitest";

import { coincideCon, partesResaltadas } from "./busqueda.util.ts";
import { horasQueCoinciden } from "./horario.util.ts";

/** Lo resaltado de un texto, unido. */
const resaltado = (texto: string, consulta: string) =>
  partesResaltadas(texto, consulta)
    .filter((parte) => parte.coincide)
    .map((parte) => parte.texto)
    .join("");

describe("buscar sin tildes ni mayúsculas y resaltar (punto de encuentro)", () => {
  it("«chaqui» encuentra «PMO CHAQUIÑAN» y resalta «CHAQUI»", () => {
    expect(coincideCon("chaqui", "PMO CHAQUIÑAN")).toBe(true);
    expect(resaltado("PMO CHAQUIÑAN", "chaqui")).toBe("CHAQUI");
  });

  it("con o sin tildes da igual, y la «Ñ» se resalta tal cual", () => {
    expect(coincideCon("chaquiñan", "PMO CHAQUINAN")).toBe(true);
    expect(coincideCon("CHAQUIÑÁN", "pmo chaquiñan")).toBe(true);
    expect(resaltado("PMO CHAQUIÑAN", "chaquinan")).toBe("CHAQUIÑAN");
    expect(resaltado("Calderón", "calderon")).toBe("Calderón");
  });

  it("también busca en la zonal; sin coincidencia no resalta nada", () => {
    expect(coincideCon("calder", "PMO Plaza", "Calderón")).toBe(true);
    expect(coincideCon("xyz", "PMO CHAQUIÑAN", "Tumbaco")).toBe(false);
    expect(partesResaltadas("PMO CHAQUIÑAN", "xyz")).toEqual([{ texto: "PMO CHAQUIÑAN", coincide: false }]);
    expect(coincideCon("", "PMO")).toBe(true);
  });
});

describe("buscador de hora en 24 h (horasQueCoinciden)", () => {
  const valores = (texto: string) => horasQueCoinciden(texto).opciones.map((opcion) => opcion.valor);

  it("«8»: las horas que contienen el 8", () => {
    expect(valores("8")).toEqual(["08:00", "08:30", "18:00", "18:30"]);
  });

  it("«2»: 02, 12 y 20 a 23, con :00 y :30", () => {
    expect(valores("2")).toEqual([
      "02:00", "02:30", "12:00", "12:30", "20:00", "20:30", "21:00", "21:30", "22:00", "22:30", "23:00", "23:30",
    ]);
  });

  it("«20»: solo las que empiezan así, sin 02:00", () => {
    expect(valores("20")).toEqual(["20:00", "20:30"]);
  });

  it("«2030», «20:3» y «20.30»: 20:30", () => {
    expect(valores("2030")).toEqual(["20:30"]);
    expect(valores("20:3")).toEqual(["20:30"]);
    expect(valores("20.30")).toEqual(["20:30"]);
  });

  it("«830»: sin el cero inicial, 08:30", () => {
    expect(valores("830")).toEqual(["08:30"]);
  });

  it("«2015»: una hora válida fuera de la lista va primera", () => {
    expect(valores("2015")).toEqual(["20:15"]);
    expect(horasQueCoinciden("2015").noValida).toBe(false);
  });

  it("«99»: sin coincidencias ni hora válida, no vale", () => {
    expect(horasQueCoinciden("99")).toEqual({ opciones: [], noValida: true });
  });

  it("cada opción lleva su franja y los dígitos que coinciden", () => {
    const [primera] = horasQueCoinciden("8").opciones;
    expect(primera.franja).toBe("mañana");
    expect([...primera.posiciones]).toEqual([1]);
    expect(horasQueCoinciden("2030").opciones[0]).toMatchObject({ franja: "noche" });
    expect([...horasQueCoinciden("2030").opciones[0].posiciones]).toEqual([0, 1, 3, 4]);
    expect(horasQueCoinciden("2").opciones[0].franja).toBe("madrugada");
    expect(horasQueCoinciden("18").opciones[0].franja).toBe("tarde");
  });
});
