/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: catalogos.util.spec.ts
 * Responsabilidad: Verificar las decisiones puras de P-08: duplicados, puntos activos por zonal,
 *                  aviso «sin puntos», filtros y el resumen de las zonales sin puntos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-12
 *
 * EL DUPLICADO TIENE QUE DECIR LO MISMO QUE EL SERVIDOR. Si el aviso en vivo fuera más laxo, el
 * administrador vería «Guardar» encendido y recibiría un 409; si fuera más estricto, bloquearía
 * algo que el servidor acepta. Por eso se prueba con tildes, mayúsculas y espacios.
 */

import { describe, expect, it } from "vitest";

import type {
  Institucion,
  PuntoEncuentro,
  TipoControl,
} from "../interfaces/Formulario.ts";
import {
  buscarDuplicado,
  clave,

  formularioPedido,
  direccionCatalogos,
  leerPedidoCatalogos,
  motivoParaNoEliminar,
  pasaEstado,
  quitarZonalElimina,
  resumenAreas,
  resumenDeFormulario,
  textoPersonasActivas,
  textoUsoCatalogo,
  zonalesQueCoinciden,
  type ExistentesCatalogo,
} from "./catalogos.util.ts";

const punto = (id: number, nombre: string, zonalId: number, activo = true): PuntoEncuentro => ({
  id,
  formularioId: 1,
  nombre,
  zonalId,
  activo,
});

const EXISTENTES: ExistentesCatalogo = {
  zonales: [
    { id: 1, nombre: "Zonal Calderón" },
    { id: 2, nombre: "Zonal Quitumbe" },
  ],
  puntos: [punto(10, "Parque Central", 1), punto(11, "Mercado", 2, false)],
  tiposControl: [{ id: 20, nombre: "CONTROL DE OBRAS", formularioId: 1 } as TipoControl],
  instituciones: [
    { id: 30, formularioId: 1, sigla: "AMC", nombre: "Agencia Metropolitana de Control" } as Institucion,
  ],
};

describe("clave · la regla de comparación del servidor", () => {
  it("ignora tildes, mayúsculas y espacios sobrantes, también los de en medio", () => {
    expect(clave("  Zonal   CALDERÓN ")).toBe("zonal calderon");
  });
});

describe("buscarDuplicado", () => {
  it("punto: duplicado solo dentro de SU zonal, y nombra la zonal", () => {
    expect(
      buscarDuplicado({ tipo: "punto", nombre: "PARQUE  central", zonalId: 1 }, EXISTENTES),
    ).toBe("Ya existe 'Parque Central' en Zonal Calderón.");
    expect(
      buscarDuplicado({ tipo: "punto", nombre: "Parque Central", zonalId: 2 }, EXISTENTES),
    ).toBeNull();
  });

  it("punto: un desactivado también cuenta (el servidor lo rechaza igual)", () => {
    expect(
      buscarDuplicado({ tipo: "punto", nombre: "mercado", zonalId: 2 }, EXISTENTES),
    ).toContain("Ya existe 'Mercado'");
  });

  it("tipo de control: por nombre dentro del formulario", () => {
    expect(
      buscarDuplicado({ tipo: "tipoControl", nombre: "control de obras" }, EXISTENTES),
    ).toBe("Ya existe un tipo de control con ese nombre en este formulario.");
  });

  it("institución: por sigla y, aparte, por denominación", () => {
    expect(
      buscarDuplicado({ tipo: "institucion", sigla: "amc", nombre: "Otra" }, EXISTENTES),
    ).toBe("Ya existe la sigla AMC en este formulario.");
    expect(
      buscarDuplicado(
        { tipo: "institucion", sigla: "AMC2", nombre: "agencia metropolitana de control" },
        EXISTENTES,
      ),
    ).toContain("denominación «Agencia Metropolitana de Control»");
  });

  it("vacío no es duplicado (lo dice el campo obligatorio)", () => {
    expect(buscarDuplicado({ tipo: "tipoControl", nombre: "  " }, EXISTENTES)).toBeNull();
  });
});

describe("filtros y búsqueda", () => {
  it("pasaEstado", () => {
    expect(pasaEstado(true, "todos")).toBe(true);
    expect(pasaEstado(false, "activos")).toBe(false);
    expect(pasaEstado(false, "inactivos")).toBe(true);
  });

  it("al buscar se abren las zonales con puntos que coinciden y la que coincide por nombre", () => {
    expect([...zonalesQueCoinciden(EXISTENTES.zonales, EXISTENTES.puntos, "parque")]).toEqual([1]);
    expect([...zonalesQueCoinciden(EXISTENTES.zonales, EXISTENTES.puntos, "QUITUMBE")]).toEqual([
      2,
    ]);
    expect(zonalesQueCoinciden(EXISTENTES.zonales, EXISTENTES.puntos, "").size).toBe(0);
  });
});

describe("pedido por la dirección · ?formulario=…&areas=abierto", () => {
  it("lee el formulario y si la barra de áreas va abierta", () => {
    expect(leerPedidoCatalogos("?formulario=FIJOS&areas=abierto")).toEqual({
      formulario: "FIJOS",
      areasAbiertas: true,
      pestana: "puntos",
      nivel: "formulario",
    });
    expect(leerPedidoCatalogos("")).toEqual({
      formulario: null,
      areasAbiertas: false,
      pestana: "puntos",
      nivel: "formulario",
    });
  });

  it("?nivel= elige el nivel; sin él, «Por formulario»; el viejo ?tab=zonas abre Zonas (2026-12-01)", () => {
    expect(leerPedidoCatalogos("").nivel).toBe("formulario");
    expect(leerPedidoCatalogos("?nivel=zonas").nivel).toBe("zonas");
    expect(leerPedidoCatalogos("?tab=zonas").nivel).toBe("zonas");
    expect(leerPedidoCatalogos("?nivel=formulario&tab=zonas").nivel).toBe("formulario");
  });

  it("?tab= elige la pestaña del formulario; una que no existe cae en Puntos", () => {
    expect(leerPedidoCatalogos("?tab=tipos&formulario=PMO").pestana).toBe("tipos");
    expect(leerPedidoCatalogos("?tab=otra").pestana).toBe("puntos");
    expect(leerPedidoCatalogos("?formulario=PMO").formulario).toBe("PMO");
  });

  it("la dirección lleva el nivel, la pestaña y el formulario, y suelta ?areas=", () => {
    expect(direccionCatalogos("?areas=abierto", { nivel: "zonas", pestana: "puntos" })).toBe(
      "?nivel=zonas&tab=puntos",
    );
    expect(
      direccionCatalogos("?tab=zonas", { nivel: "formulario", pestana: "tipos", formulario: "DMIT" }),
    ).toBe("?tab=tipos&nivel=formulario&formulario=DMIT");
  });

  it("el formulario se busca por código o por id; uno ajeno se ignora", () => {
    const lista = [
      { id: 239, codigo: "FIJOS" },
      { id: 240, codigo: "PMO" },
    ];
    expect(formularioPedido("pmo", lista)).toBe("PMO");
    expect(formularioPedido("239", lista)).toBe("FIJOS");
    expect(formularioPedido("OTRO", lista)).toBeNull();
    expect(formularioPedido(null, lista)).toBeNull();
  });
});

describe("dos niveles · uso, eliminar, áreas y resumen (2026-12-01)", () => {
  it("el uso se dice en operativos o «Sin uso»", () => {
    expect(textoUsoCatalogo(undefined)).toBe("Sin uso");
    expect(textoUsoCatalogo(0)).toBe("Sin uso");
    expect(textoUsoCatalogo(1)).toBe("1 operativo");
    expect(textoUsoCatalogo(41)).toBe("41 operativos");
  });

  it("eliminar solo sin uso: con uso dice cuántos operativos, si no el motivo del servidor", () => {
    expect(motivoParaNoEliminar({ usos: 0, puedeEliminar: true })).toBeNull();
    expect(motivoParaNoEliminar({ usos: 12, puedeEliminar: false })).toBe(
      "No se puede eliminar: usado en 12 operativos.",
    );
    expect(motivoParaNoEliminar({ usos: 0, puedeEliminar: false, motivoNoEliminar: "Tiene puntos." })).toBe(
      "Tiene puntos.",
    );
  });

  it("el popover de áreas no guarda sin cambios ni sin ningún área", () => {
    const personas = { OPERATIVOS: 27, GENERAL: 4 };
    expect(resumenAreas([], ["OPERATIVOS"], personas)).toEqual({ texto: "Elija al menos un área", puedeGuardar: false });
    expect(resumenAreas(["OPERATIVOS"], ["OPERATIVOS"], personas)).toEqual({ texto: "1 área · 27 personas · sin cambios", puedeGuardar: false });
    expect(resumenAreas(["OPERATIVOS", "GENERAL"], ["OPERATIVOS"], personas)).toEqual({
      texto: "2 áreas · 31 personas · 1 cambio",
      puedeGuardar: true,
    });
    expect(resumenAreas(["GENERAL"], ["OPERATIVOS"], undefined).texto).toBe("1 área · 2 cambios");
  });

  it("las personas activas de un área", () => {
    expect(textoPersonasActivas(undefined)).toBeNull();
    expect(textoPersonasActivas(1)).toBe("1 persona activa");
    expect(textoPersonasActivas(27)).toBe("27 personas activas");
  });

  it("el resumen de un formulario en la lista", () => {
    expect(resumenDeFormulario({ zonales: 10, tipos: 8, instituciones: 3 })).toBe(
      "10 zonales · 8 tipos · 3 instituciones",
    );
    expect(resumenDeFormulario({ zonales: 1, tipos: 1, instituciones: 1 })).toBe("1 zonal · 1 tipo · 1 institución");
  });

  it("quitar una zonal la elimina sin uso y la desactiva con uso (D3)", () => {
    expect(quitarZonalElimina({ puedeEliminar: true })).toBe(true);
    expect(quitarZonalElimina({ puedeEliminar: false })).toBe(false);
  });
});
