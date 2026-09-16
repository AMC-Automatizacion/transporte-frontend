/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: borradorOperativo.spec.ts
 * Responsabilidad: Verificar que el borrador de P-01 se conserva, se lee y se retira bien.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-04
 *
 * Se prueban DECISIONES, no el maquetado: que la captura de un formulario NO se vea en otro
 * (2026-09-10), que un borrador de otra versión de esquema se descarte, que un borrador vacío
 * se reconozca como tal, y que los barridos no toquen claves ajenas. La promesa que sostiene
 * es «LO CAPTURADO NUNCA SE PIERDE», ahora aislada por formulario.
 */

import { afterEach, describe, expect, it } from "vitest";

import {
  esBorradorVacio,
  guardarBorrador,
  guardarPuntero,
  leerBorrador,
  leerPuntero,
  limpiarBorrador,
  limpiarBorradoresDeUsuario,
  limpiarTodosLosBorradores,
  type BorradorOperativo,
} from "./borradorOperativo.util.ts";
import {
  VALORES_INICIALES,
  type ValoresOperativo,
} from "./valoresOperativo.util.ts";
import type { PersonaAgregada } from "../components/cuadro/SelectorPersonal.tsx";

const USUARIO = 7;
const FORM_A = "OCAPMO";
const FORM_B = "INSP";
const CLAVE_A = `cco.borradorOperativo.v5.form.7.${FORM_A}`;
const CLAVE_PTR = "cco.borradorOperativo.v5.ptr.7";

const persona: PersonaAgregada = {
  funcionarioId: 41,
  nombre: "Ana Pérez",
  telefono: "0999999999",
};

const conDatos: ValoresOperativo = {
  ...VALORES_INICIALES,
  formularioCodigo: FORM_A,
  zonalId: 3,
  punto: "12",
  observaciones: ["Control en el mercado"],
};

const borradorLleno: BorradorOperativo = {
  personal: [persona],
  valores: conDatos,
};

afterEach(() => {
  window.sessionStorage.clear();
});

describe("esBorradorVacio", () => {
  it("es vacío cuando no hay personal ni campos, aunque haya formulario", () => {
    const soloFormulario: ValoresOperativo = {
      ...VALORES_INICIALES,
      formularioCodigo: FORM_A,
    };
    expect(esBorradorVacio(soloFormulario, [])).toBe(true);
  });

  it("no es vacío si hay al menos una persona asignada", () => {
    expect(esBorradorVacio(VALORES_INICIALES, [persona])).toBe(false);
  });

  it("no es vacío si un campo del formulario tiene contenido", () => {
    expect(esBorradorVacio(conDatos, [])).toBe(false);
  });

  it("una nota cuenta como contenido; sin notas, no", () => {
    // Desde el 2026-09-09 las observaciones son notas (una lista). Sin notas capturadas es
    // vacío; con al menos una, no.
    expect(esBorradorVacio(VALORES_INICIALES, [])).toBe(true);
    expect(
      esBorradorVacio(
        { ...VALORES_INICIALES, observaciones: ["Una nota"] },
        [],
      ),
    ).toBe(false);
  });
});

describe("guardar y leer un borrador de formulario", () => {
  it("lo que se guarda se recupera con la misma forma", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);
    const leido = leerBorrador(USUARIO, FORM_A);

    expect(leido).not.toBeNull();
    expect(leido?.personal).toEqual([persona]);
    expect(leido?.valores.zonalId).toBe(3);
  });

  it("sin borrador guardado, leer devuelve null", () => {
    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
  });

  it("descarta y retira un borrador de otra versión de esquema", () => {
    window.sessionStorage.setItem(
      CLAVE_A,
      JSON.stringify({ ...borradorLleno, v: 999 }),
    );

    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
    // Además lo retira, para no reintentar leer una forma que ya no se entiende.
    expect(window.sessionStorage.getItem(CLAVE_A)).toBeNull();
  });

  it("un contenido corrupto no revienta: devuelve null", () => {
    window.sessionStorage.setItem(CLAVE_A, "{ esto no es json");
    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
  });

  it("el borrador de un usuario no se lee en la sesión de otro", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);
    expect(leerBorrador(USUARIO + 1, FORM_A)).toBeNull();
  });
});

describe("aislamiento entre formularios (2026-09-10)", () => {
  it("lo capturado en un formulario NO se ve en otro", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);

    // El otro formulario del mismo usuario nace vacío: no ve la captura del primero.
    expect(leerBorrador(USUARIO, FORM_B)).toBeNull();
    // Y el suyo, cuando lo tenga, es independiente.
    const soloB: BorradorOperativo = {
      personal: [],
      valores: { ...VALORES_INICIALES, formularioCodigo: FORM_B, zonalId: 9 },
    };
    guardarBorrador(USUARIO, FORM_B, soloB);

    expect(leerBorrador(USUARIO, FORM_A)?.valores.zonalId).toBe(3);
    expect(leerBorrador(USUARIO, FORM_B)?.valores.zonalId).toBe(9);
  });

  it("retirar el de un formulario no toca el del otro", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);
    guardarBorrador(USUARIO, FORM_B, borradorLleno);

    limpiarBorrador(USUARIO, FORM_A);

    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
    expect(leerBorrador(USUARIO, FORM_B)).not.toBeNull();
  });
});

describe("puntero de sesión", () => {
  it("guarda y recupera fecha y último formulario", () => {
    guardarPuntero(USUARIO, { fecha: "2026-09-11", codigoElegido: FORM_A });
    const leido = leerPuntero(USUARIO);

    expect(leido?.fecha).toBe("2026-09-11");
    expect(leido?.codigoElegido).toBe(FORM_A);
  });

  it("descarta un puntero de otra versión de esquema", () => {
    window.sessionStorage.setItem(
      CLAVE_PTR,
      JSON.stringify({ v: 999, fecha: "2026-09-11", codigoElegido: FORM_A }),
    );
    expect(leerPuntero(USUARIO)).toBeNull();
  });

  it("sin puntero, leer devuelve null", () => {
    expect(leerPuntero(USUARIO)).toBeNull();
  });
});

describe("limpiar", () => {
  it("limpiarBorradoresDeUsuario retira todos los formularios de un usuario, y conserva su puntero", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);
    guardarBorrador(USUARIO, FORM_B, borradorLleno);
    guardarPuntero(USUARIO, { fecha: "2026-09-11", codigoElegido: FORM_A });
    guardarBorrador(USUARIO + 1, FORM_A, borradorLleno);

    limpiarBorradoresDeUsuario(USUARIO);

    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
    expect(leerBorrador(USUARIO, FORM_B)).toBeNull();
    // El puntero se queda: la fecha y el formulario abierto no son captura del día.
    expect(leerPuntero(USUARIO)).not.toBeNull();
    // Y el de otro usuario, intacto.
    expect(leerBorrador(USUARIO + 1, FORM_A)).not.toBeNull();
  });

  it("limpiarTodosLosBorradores barre todo lo del prefijo —incluidas versiones viejas y punteros— y nada más", () => {
    guardarBorrador(USUARIO, FORM_A, borradorLleno);
    guardarPuntero(USUARIO, { fecha: "2026-09-11", codigoElegido: FORM_A });
    // Un borrador de una versión anterior debe barrerse también.
    window.sessionStorage.setItem("cco.borradorOperativo.v4.7", "{}");
    window.sessionStorage.setItem("otra.cosa", "no tocar");

    limpiarTodosLosBorradores();

    expect(leerBorrador(USUARIO, FORM_A)).toBeNull();
    expect(leerPuntero(USUARIO)).toBeNull();
    expect(window.sessionStorage.getItem("cco.borradorOperativo.v4.7")).toBeNull();
    expect(window.sessionStorage.getItem("otra.cosa")).toBe("no tocar");
  });
});
