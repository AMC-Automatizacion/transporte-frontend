/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: alertasJornada.spec.ts
 * Responsabilidad: Las reglas de la lista única de alertas del panel «Estado de la jornada».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`: cada alerta una vez, con su gravedad;
 * D1 (ALV-01 sin `sinPersonal` es informativo) y D3 (el chip cuenta líneas, no operativos).
 */

import { describe, expect, it } from "vitest";

import type { FilaJornada, SeccionJornada } from "../interfaces/Jornada.ts";
import {
  alertaObservada,
  alertasDe,
  filtrarSecciones,
  listaDeAlertas,
  pendientesDelChip,
  transporteDeFila,
  type EntradaAlertas,
} from "./alertasJornada.util.ts";
import { isJornadaAprobada } from "./jornadaAprobada.util.ts";

type AlertaDeFila = FilaJornada["alertas"][number];

const alerta = (codigo: string, mensaje = codigo): AlertaDeFila =>
  ({ codigo, campo: "conductor", mensaje, critica: false }) as AlertaDeFila;

const fila = (identificador: string, alertas: AlertaDeFila[] = [], parcial: Partial<FilaJornada> = {}): FilaJornada =>
  ({
    id: Number(identificador.replace(/\D/g, "")) || 1,
    identificador,
    grupoRegistro: identificador,
    personal: [],
    alertas,
    areasPendientesDelRol: [],
    ...parcial,
  }) as FilaJornada;

const seccion = (filas: FilaJornada[], numero = 1): SeccionJornada =>
  ({ numero, codigo: `F${numero}`, nombre: `FORMULARIO ${numero}`, filas }) as SeccionJornada;

const entrada = (parcial: Partial<EntradaAlertas> = {}): EntradaAlertas => ({
  secciones: [],
  sinPersonal: null,
  aporteFaltante: null,
  propiosVacios: [],
  aportesVacios: [],
  leidosSinCarga: [],
  sinAprobador: [],
  puedeAsignar: false,
  aprobadorEnRevision: false,
  observacion: null,
  ...parcial,
});

describe("listaDeAlertas · deduplicación", () => {
  it("ALV-01 de las filas y `sinPersonal` del servidor son UNA línea, con cada operativo una vez", () => {
    const lista = listaDeAlertas(
      entrada({
        secciones: [seccion([fila("OCF-001", [alerta("ALV-01")]), fila("OCF-002", [alerta("ALV-01")])])],
        sinPersonal: { texto: "Sin personal: OCF-001, OCF-003.", operativos: ["OCF-001", "OCF-003"] },
      }),
    );

    const sinPersonal = lista.filter((una) => una.tipo === "sin-personal");
    expect(sinPersonal).toHaveLength(1);
    expect(sinPersonal[0].operativos).toEqual(["OCF-001", "OCF-002", "OCF-003"]);
    expect(sinPersonal[0].contador).toBe(3);
  });

  it("ALV-02, ALV-03 y ALV-04 de la misma fila son UNA línea «La DAF no ha asignado conductor»", () => {
    const lista = listaDeAlertas(
      entrada({
        secciones: [
          seccion([
            fila("OCPMO-001", [alerta("ALV-02"), alerta("ALV-03"), alerta("ALV-04")]),
            fila("OCPMO-002", [alerta("ALV-02")]),
          ]),
        ],
      }),
    );

    expect(lista.map((una) => una.id)).toEqual(["daf-sin-conductor"]);
    expect(lista[0].operativos).toEqual(["OCPMO-001", "OCPMO-002"]);
    expect(lista[0].contador).toBe(2);
  });

  it("sin alertas ni avisos, la lista está vacía", () => {
    expect(listaDeAlertas(entrada({ secciones: [seccion([fila("OCF-001")])] }))).toEqual([]);
  });
});

describe("listaDeAlertas · gravedad y agrupación", () => {
  const completa = entrada({
    secciones: [
      seccion([
        fila("OCF-001", [alerta("ALV-01")]),
        fila("OCPMO-002", [alerta("ALV-02")]),
        fila("OCECU-003", [], { areasPendientesDelRol: ["INSTRUCCION"] }),
      ]),
    ],
    sinPersonal: { texto: "Sin personal: OCF-001.", operativos: ["OCF-001"] },
    aporteFaltante: { texto: "Falta el personal de DMIT en OCECU-003.", operativos: 1 },
    sinAprobador: ["DMIP · Inspecciones"],
    propiosVacios: [{ numero: 9, nombre: "AMC-CBQ" } as SeccionJornada],
  });

  it("ordena bloquea → dependen de otros → informativo", () => {
    const lista = listaDeAlertas(completa);
    const gravedades = lista.map((una) => una.gravedad);
    expect(gravedades).toEqual([...gravedades].sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b)));
    expect(alertasDe(lista, "bloquea").map((una) => una.id)).toEqual(["sin-personal"]);
    expect(alertasDe(lista, "depende_de_otros").map((una) => una.id)).toEqual([
      "daf-sin-conductor",
      "aporte-faltante",
    ]);
    expect(alertasDe(lista, "info").map((una) => una.id)).toEqual([
      "personal-pendiente",
      "propios-vacios",
      "sin-aprobador",
    ]);
  });

  it("el aporte faltante saca los operativos del texto del servidor", () => {
    const aporte = listaDeAlertas(completa).find((una) => una.id === "aporte-faltante");
    expect(aporte?.operativos).toEqual(["OCECU-003"]);
    expect(aporte?.accion).toBe("ver");
  });

  it("D1: ALV-01 sin `sinPersonal` (el servidor no lo exige para aprobar) es informativo", () => {
    const [unica] = listaDeAlertas(entrada({ secciones: [seccion([fila("OCF-001", [alerta("ALV-01")])])] }));
    expect(unica.id).toBe("sin-personal");
    expect(unica.gravedad).toBe("info");
  });

  it("el detalle de «sin personal» le habla al Aprobador en revisión y a quien llena", () => {
    const base = { sinPersonal: { texto: "x", operativos: ["OCF-001"] } };
    expect(listaDeAlertas(entrada({ ...base, aprobadorEnRevision: true }))[0].detalle).toMatch(/No se puede aprobar/);
    expect(listaDeAlertas(entrada(base))[0].detalle).toMatch(/Asígnelo antes de enviar/);
  });

  it("D3: el chip cuenta las LÍNEAS que bloquean o dependen de otros, no los operativos", () => {
    expect(pendientesDelChip(listaDeAlertas(completa))).toBe(3);
  });

  it("«sin aprobador» ofrece «Asignar» solo con el permiso", () => {
    const sin = listaDeAlertas(entrada({ sinAprobador: ["A"] }))[0];
    const con = listaDeAlertas(entrada({ sinAprobador: ["A"], puedeAsignar: true }))[0];
    expect(sin.accion).toBeNull();
    expect(con.accion).toBe("asignar");
  });
});

const ORDEN = ["bloquea", "depende_de_otros", "info"];

describe("la observación del Aprobador", () => {
  const sinPersonal = { texto: "El operativo OCF-001 no tiene personal asignado.", operativos: ["OCF-001"] };

  it("si repite el texto de una alerta, esa alerta queda marcada como observada", () => {
    const lista = listaDeAlertas(entrada({ sinPersonal, observacion: sinPersonal.texto }));
    expect(lista[0].observada).toBe(true);
  });

  it("con las alertas guardadas al devolver (2026-12-09), mandan ellas y se marcan varias", () => {
    const aporteFaltante = { texto: "Falta el personal que aporta DMIT · Instrucción en 1 operativo: OCECU-001.", operativos: 1 };
    const lista = listaDeAlertas(
      entrada({
        sinPersonal,
        aporteFaltante,
        observacion: "1. Algo distinto.",
        tiposObservados: ["sin-personal", "aporte-faltante"],
      }),
    );
    const observadas = lista.filter((alerta) => alerta.observada).map((alerta) => alerta.tipo);
    expect(observadas).toEqual(["sin-personal", "aporte-faltante"]);
  });

  it("reescrita, cuenta si nombra todos los operativos sin personal", () => {
    expect(alertaObservada({ observacion: "Asignen gente a OCF-001", sinPersonal, aporteFaltante: null })).toBe(
      "sin-personal",
    );
    expect(alertaObservada({ observacion: "Revise los puntos", sinPersonal, aporteFaltante: null })).toBeNull();
  });
});

describe("«Ver» filtra la tabla por los operativos de la alerta", () => {
  it("deja solo las filas cuyos identificadores trae la alerta", () => {
    const secciones = [seccion([fila("OCF-001"), fila("OCF-002"), fila("OCF-003")])];
    const visibles = filtrarSecciones(secciones, {
      busqueda: "",
      estado: "todos",
      alerta: { id: "sin-personal", titulo: "Operativos sin personal", operativos: ["OCF-001", "OCF-003"] },
    });
    expect(visibles.flatMap((una) => una.filas.map((f) => f.identificador))).toEqual(["OCF-001", "OCF-003"]);
  });
});

/*
  LA DAF ESPERA LA JORNADA APROBADA (2026-12-09, plan `PLAN-daf-tras-aprobacion.md`): sin todas las
  áreas aprobadas, ni «La DAF no ha asignado conductor» ni «Transporte liberado».
*/
describe("las alertas de la DAF solo con la jornada aprobada", () => {
  const conDaf = [
    seccion([
      fila("OCPMO-001", [alerta("ALV-02"), alerta("ALV-03")], { tipoTransporte: "COMPLETO" }),
      fila("OCL-002", [alerta("ALV-07")]),
      fila("OCF-003", [alerta("ALV-01")]),
    ]),
  ];

  it("sin aprobar: no hay líneas de la DAF y el chip no las cuenta", () => {
    const lista = listaDeAlertas(entrada({ secciones: conDaf, jornadaAprobada: false }));

    expect(lista.map((linea) => linea.tipo)).not.toContain("daf-sin-conductor");
    expect(lista.map((linea) => linea.tipo)).not.toContain("transporte-liberado");
    expect(pendientesDelChip(lista)).toBe(0);
  });

  it("aprobada: las dos líneas en «Dependen de otros», con sus operativos", () => {
    const lista = listaDeAlertas(entrada({ secciones: conDaf, jornadaAprobada: true }));
    const daf = lista.find((linea) => linea.tipo === "daf-sin-conductor");

    expect(daf).toMatchObject({ gravedad: "depende_de_otros", contador: 1, operativos: ["OCPMO-001"] });
    expect(lista.find((linea) => linea.tipo === "transporte-liberado")?.gravedad).toBe("depende_de_otros");
    expect(pendientesDelChip(lista)).toBe(2);
  });

  it("sin dato (servidor anterior) se toma como aprobada", () => {
    expect(isJornadaAprobada(undefined)).toBe(true);
    expect(isJornadaAprobada({})).toBe(true);
    expect(isJornadaAprobada({ jornadaAprobada: false })).toBe(false);
  });

  it("Transporte: neutro antes, «Sin conductor» después, y el asignado con su placa", () => {
    const pide = fila("OCPMO-001", [], { tipoTransporte: "COMPLETO", conductor: null, placa: null });

    expect(transporteDeFila(pide, false)).toEqual({
      clave: "vehiculoDaf",
      variante: "ghost",
      texto: "Vehículo DAF",
      linea: "Se asigna cuando se apruebe la jornada",
    });
    expect(transporteDeFila(pide, true)).toMatchObject({
      clave: "sinConductor",
      variante: "warning",
      texto: "Sin conductor",
      linea: "La DAF asigna el conductor",
    });
    expect(transporteDeFila({ ...pide, conductor: "PEREZ JUAN", placa: "PEA-1234" }, false)).toMatchObject({
      clave: "asignado",
      linea: "Conductor asignado - PEA-1234",
    });
  });

  it("el filtro «Sin conductor» no incluye nada sin la jornada aprobada", () => {
    const filtros = { busqueda: "", estado: "sinConductor" as const, alerta: null };
    const secciones = [seccion([fila("OCPMO-001", [], { tipoTransporte: "COMPLETO", conductor: null })])];

    expect(filtrarSecciones(secciones, { ...filtros, jornadaAprobada: false })).toEqual([]);
    expect(filtrarSecciones(secciones, { ...filtros, jornadaAprobada: true })[0].filas).toHaveLength(1);
  });
});
