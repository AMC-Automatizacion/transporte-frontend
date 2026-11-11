/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · plantilla configurable
 * Archivo: plantillaOrden.util.spec.ts
 * Responsabilidad: Fijar las reglas puras del editor de la plantilla: columnas, avisos y la lista de
 *                  cambios que se confirma al guardar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-11
 */

import { describe, expect, it } from "vitest";

import type { Apartado, ConfiguracionPlantilla } from "../interfaces/Documento.ts";
import {
  CONFIGURACION_POR_DEFECTO,
  alternarColumna,
  cambiosDePlantilla,
  conLetraDensa,
  configuracionDeEditor,
  idsRepetidos,
  motivoNoDesmarcar,
  usarFuncionarios,
  verificarApartado4SinSentido,
} from "./plantillaOrden.util.ts";

const PRIMERO: Apartado = {
  id: "primero",
  titulo: "APARTADO PRIMERO",
  tipo: "campos",
  contenido: "Funcionarios responsables: Verificar apartado 4.",
};

describe("columnas del Apartado Cuarto", () => {
  it("marca en el orden fijo y desmarca, pero nunca la última", () => {
    expect(alternarColumna(["institucion", "fecha"], "ids")).toEqual([
      "ids",
      "fecha",
      "institucion",
    ]);
    expect(alternarColumna(["fecha", "zonal"], "fecha")).toEqual(["zonal"]);
    expect(alternarColumna(["zonal"], "zonal")).toEqual(["zonal"]);
    expect(motivoNoDesmarcar(["zonal"], "zonal")).toBe(
      "El Apartado Cuarto necesita al menos una columna.",
    );
    expect(motivoNoDesmarcar(["zonal", "fecha"], "zonal")).toBeNull();
  });

  it("con más de 7 columnas avisa la letra reducida", () => {
    expect(
      conLetraDensa([
        "ids",
        "fecha",
        "zonal",
        "control",
        "punto",
        "funcionario",
        "telefono",
        "placa",
      ]),
    ).toBe(true);
    expect(
      conLetraDensa(["ids", "fecha", "zonal", "control", "punto", "funcionario", "telefono"]),
    ).toBe(false);
  });

  it("IDs arriba con IDS abajo se avisa como repetido", () => {
    const conIds: ConfiguracionPlantilla = {
      ...CONFIGURACION_POR_DEFECTO,
      columnasApartado4: ["ids", "fecha"],
    };
    expect(idsRepetidos(conIds)).toBe(true);
    expect(idsRepetidos({ ...conIds, idsTablaInferior: false })).toBe(false);
  });
});

describe("configuracionDeEditor", () => {
  it("quita la marca interna «legada» del servidor y ordena las columnas", () => {
    expect(
      configuracionDeEditor({
        ...CONFIGURACION_POR_DEFECTO,
        columnasApartado4: ["institucion", "fecha"],
        legada: true,
      }),
    ).toEqual({ ...CONFIGURACION_POR_DEFECTO, columnasApartado4: ["fecha", "institucion"] });
    expect(configuracionDeEditor(undefined)).toEqual(CONFIGURACION_POR_DEFECTO);
  });
});

describe("«Verificar apartado 4» y {{funcionarios}}", () => {
  it("avisa solo si la columna Funcionario está oculta", () => {
    expect(verificarApartado4SinSentido([PRIMERO], CONFIGURACION_POR_DEFECTO)).toBe(false);
    expect(
      verificarApartado4SinSentido([PRIMERO], {
        ...CONFIGURACION_POR_DEFECTO,
        columnasApartado4: ["fecha", "zonal", "institucion"],
      }),
    ).toBe(true);
  });

  it("«Usar {{funcionarios}}» reemplaza el texto viejo", () => {
    expect(usarFuncionarios([PRIMERO])[0].contenido).toBe(
      "Funcionarios responsables: {{funcionarios}}",
    );
  });
});

describe("cambiosDePlantilla", () => {
  it("dice en palabras qué cambia: interruptores, columnas, IDS y apartados", () => {
    const antes = {
      apartados: [PRIMERO],
      datosGenerales: {} as never,
      configuracion: CONFIGURACION_POR_DEFECTO,
    };
    const ahora = {
      apartados: usarFuncionarios([PRIMERO]),
      datosGenerales: {} as never,
      configuracion: {
        mostrarEncabezado: false,
        mostrarTablaControl: false,
        columnasApartado4: ["fecha", "zonal", "conductor", "institucion"],
        idsTablaInferior: false,
      } satisfies ConfiguracionPlantilla,
    };
    expect(cambiosDePlantilla(antes, ahora)).toEqual([
      "Encabezado (PARA y ASUNTO): apagado",
      "Tabla de control: apagado",
      "Columnas del Apartado Cuarto: + Conductor, − Funcionario, − Teléfono",
      "Columna IDS de la tabla inferior: se quita",
      "APARTADO PRIMERO: modificado",
    ]);
  });

  it("sin cambios, la lista está vacía", () => {
    const igual = {
      apartados: [PRIMERO],
      datosGenerales: {} as never,
      configuracion: CONFIGURACION_POR_DEFECTO,
    };
    expect(cambiosDePlantilla(igual, igual)).toEqual([]);
  });
});
