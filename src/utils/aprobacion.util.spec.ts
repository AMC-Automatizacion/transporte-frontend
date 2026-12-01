/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: aprobacion.util.spec.ts
 * Responsabilidad: Fijar los textos y botones de la barra según el estado y el papel.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 */

import { describe, expect, it } from "vitest";

import type { EstadoAprobacion, EstadoAprobacionVista } from "../interfaces/Aprobacion.ts";
import {
  accionesDisponibles,
  avisoObservacionesAbiertas,
  avisoTrasAprobarParte,
  chipPersonasDelDepartamento,
  detalleDeEstado,
  DISTINTIVO_OPERATIVO,
  distintivoDe,
  etiquetaDepartamentoPersona,
  identificadorCorto,
  lineaDePestana,
  lineaDetalleOperativo,
  modoDelPanel,
  motivoSinObservar,
  notaDeResultado,
  resumenDeParte,
  rotuloPersonalDeParte,
  sinAporteDelDepartamento,
  subtituloDeJornada,
  textoCompartidoEnModal,
  textoDetalleCompartido,
  textoEditados,
  textoOperativoParcial,
  textoRevisionesResueltas,
  ordenarResueltas,
  apellidoDe,
  lineaRevisionResuelta,
  textoValidacion,
} from "./aprobacion.util.ts";
import type { AprobacionCompartida } from "../interfaces/Aprobacion.ts";

const vista = (estado: EstadoAprobacion): EstadoAprobacionVista => ({
  departamento: "DMIP_OPERATIVOS",
  departamentoNombre: "DMIP · Unidad de Operativos",
  estado,
  estadoNombre: estado,
  aprobadores: ["Pablo Osorio"],
  aprobadoPor: estado === "APROBADO" ? "Pablo Osorio" : null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo: null,
});

describe("detalleDeEstado", () => {
  it("dice a quien llena qué hacer en cada estado", () => {
    expect(detalleDeEstado(vista("BORRADOR"), false, "14H21")).toBe(
      "DMIP · Unidad de Operativos · Complete los operativos y envíe antes de las 2:21 PM. Se enviará a Pablo Osorio.",
    );
    expect(detalleDeEstado(vista("EN_REVISION"), false, null)).toBe(
      "DMIP · Unidad de Operativos · En revisión con Pablo Osorio. La edición está bloqueada mientras se revisa.",
    );
    expect(detalleDeEstado(vista("DEVUELTO"), false, null)).toBe(
      "DMIP · Unidad de Operativos · Devuelta por Pablo Osorio. Corrija y reenvíe; la edición está habilitada para su departamento.",
    );
  });

  it("con varios Aprobadores y marcas de tiempo (2026-11-18)", () => {
    const varios = {
      ...vista("BORRADOR"),
      departamentoNombre: "DMIT · Instrucción",
      aprobadores: [
        "Salazar Villavicencio Daniela Shantale",
        "Aguilera Jarrin Rotsen Romina",
      ],
    };
    expect(detalleDeEstado(varios, false, null)).toBe(
      "DMIT · Instrucción · Complete los operativos y envíe. Se enviará a Salazar Villavicencio y Aguilera Jarrin · basta con que apruebe uno.",
    );
    expect(
      detalleDeEstado(
        { ...varios, estado: "EN_REVISION", enviadoEn: "2026-11-18T21:09:00.000Z" },
        false,
        null,
      ),
    ).toContain("En revisión con Salazar Villavicencio y Aguilera Jarrin desde 4:09 PM");
    expect(
      detalleDeEstado(
        { ...varios, estado: "DEVUELTO", devueltoPor: "Salazar Villavicencio Daniela Shantale" },
        false,
        null,
      ),
    ).toContain("Devuelta por Salazar Villavicencio.");
  });

  it("y al Aprobador, lo que le toca", () => {
    expect(detalleDeEstado(vista("BORRADOR"), true, null)).toBe(
      "La Unidad de Operativos aún no envía la jornada. Se muestra en lectura.",
    );
    expect(detalleDeEstado(vista("EN_REVISION"), true, null)).toBe(
      "Enviada por DMIP · Unidad de Operativos. Revise, comente con 💬 y apruebe o devuelva.",
    );
    expect(detalleDeEstado(vista("APROBADO"), true, null)).toContain("Aprobada por Pablo Osorio");
  });
});

describe("modoDelPanel y accionesDisponibles", () => {
  it("el encabezado del panel dice si se edita, se revisa o solo se lee", () => {
    expect(modoDelPanel("BORRADOR", false)).toBe("Edición habilitada");
    expect(modoDelPanel("DEVUELTO", false)).toBe("Edición habilitada");
    expect(modoDelPanel("EN_REVISION", false)).toBe("Edición bloqueada");
    expect(modoDelPanel("APROBADO", false)).toBe("Edición bloqueada");
    expect(modoDelPanel("EN_REVISION", true)).toBe("Modo revisión");
    expect(modoDelPanel("BORRADOR", true)).toBe("Solo lectura");
  });

  it("cada papel ve solo sus botones", () => {
    expect(accionesDisponibles("BORRADOR", false)).toEqual({ enviar: true, retirar: false, revisar: false, reabrir: false });
    expect(accionesDisponibles("EN_REVISION", false)).toEqual({ enviar: false, retirar: true, revisar: false, reabrir: false });
    expect(accionesDisponibles("EN_REVISION", true)).toEqual({ enviar: false, retirar: false, revisar: true, reabrir: false });
    expect(accionesDisponibles("APROBADO", true)).toEqual({ enviar: false, retirar: false, revisar: false, reabrir: true });
    expect(accionesDisponibles("APROBADO", false)).toEqual({ enviar: false, retirar: false, revisar: false, reabrir: false });
  });

  it("el aviso de reenvío va en singular si es una", () => {
    expect(avisoObservacionesAbiertas(1)).toBe("Marque como resuelta la observación antes de reenviar.");
    expect(avisoObservacionesAbiertas(3)).toBe(
      "Marque como resueltas las 3 observaciones antes de reenviar.",
    );
  });
});

describe("aprobación por persona en los formularios compartidos (2026-11-19)", () => {
  const DMIT = { departamento: "DMIT_INSTRUCTOR" as const, departamentoNombre: "DMIT · Instrucción" };
  const DMIP = {
    departamento: "DMIP_OPERATIVOS" as const,
    departamentoNombre: "DMIP · Unidad de Operativos",
  };
  const compartida = (estado: AprobacionCompartida["estado"], aprobados: number): AprobacionCompartida => ({
    aprobados,
    total: 2,
    estado,
    texto: "",
    detalle: [],
  });

  it("acorta el identificador a sus dos primeras partes", () => {
    expect(identificadorCorto("OCECU-001-20-NOV-2026")).toBe("OCECU-001");
  });

  it("el chip del Aprobador va en singular y en plural", () => {
    expect(chipPersonasDelDepartamento(1, 1)).toBe("1 operativo · 1 persona de su departamento");
    expect(chipPersonasDelDepartamento(3, 4)).toBe("3 operativos · 4 personas de su departamento");
    expect(chipPersonasDelDepartamento(0, 0)).toBe("0 operativos · 0 personas de su departamento");
  });

  it("la etiqueta de la persona según quién mira", () => {
    // Texto corto en una línea; el nombre completo, en el tooltip (2026-11-19).
    expect(etiquetaDepartamentoPersona(DMIT, "DMIT_INSTRUCTOR", true)).toEqual({
      texto: "Usted aprueba",
      tooltip: "Usted aprueba · DMIT · Instrucción",
      variante: "propia",
    });
    expect(etiquetaDepartamentoPersona(DMIP, "DMIT_INSTRUCTOR", true)).toEqual({
      texto: "Lo aprueba Operativos",
      tooltip: "Lo aprueba DMIP · Unidad de Operativos",
      variante: "ajena",
    });
    // Quien llena o la Dirección: solo el departamento corto.
    expect(etiquetaDepartamentoPersona(DMIP, "DMIT_INSTRUCTOR", false)).toEqual({
      texto: "Operativos",
      tooltip: "DMIP · Unidad de Operativos",
      variante: "neutra",
    });
    // Su departamento no tiene Aprobador.
    expect(
      etiquetaDepartamentoPersona(
        { ...DMIP, aprobacion: { estado: "NO_REQUIERE" } },
        "DMIT_INSTRUCTOR",
        true,
      ),
    ).toEqual({
      texto: "No requiere aprobación",
      tooltip: "DMIP · Unidad de Operativos no tiene Aprobador",
      variante: "noRequiere",
    });
    // Un departamento fuera del mapa conserva su nombre.
    expect(
      etiquetaDepartamentoPersona({ departamento: "DAF", departamentoNombre: "DAF" }, null, true)?.texto,
    ).toBe("Lo aprueba DAF");
    // Un servidor anterior no manda el departamento: sin etiqueta.
    expect(etiquetaDepartamentoPersona({}, "DMIT_INSTRUCTOR", true)).toBeNull();
  });

  it("el detalle por departamento dice la hora de Quito o «falta»", () => {
    expect(
      textoDetalleCompartido({
        departamento: "DMIP_OPERATIVOS",
        nombre: "DMIP · Unidad de Operativos",
        aprobadoEn: "2026-11-19T14:21:00.000Z",
      }),
    ).toBe("DMIP · Unidad de Operativos · aprobó 9:21 AM");
    expect(
      textoDetalleCompartido({ departamento: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción", aprobadoEn: null }),
    ).toBe("DMIT · Instrucción · falta");
  });

  it("la línea del modal cambia al devolver", () => {
    const otros = [{ nombre: "DMIP · Unidad de Operativos" }];
    expect(textoCompartidoEnModal("OCECU-001-20-NOV-2026", otros, false)).toBe(
      "OCECU-001-20-NOV-2026: el personal de DMIP · Unidad de Operativos lo aprueba su departamento. El operativo quedará aprobado cuando aprueben todos.",
    );
    expect(textoCompartidoEnModal("OCECU-001-20-NOV-2026", otros, true)).toMatch(/Su parte no cambia.$/);
  });

  it("el aviso tras aprobar: todos, parcial o el de siempre", () => {
    const id = "OCECU-001-20-NOV-2026";
    expect(avisoTrasAprobarParte([{ identificador: id, aprobacionCompartida: compartida("TODOS", 2) }])).toBe(
      "✓ OCECU-001 aprobado por todos los departamentos",
    );
    expect(avisoTrasAprobarParte([{ identificador: id, aprobacionCompartida: compartida("PARCIAL", 1) }])).toBe(
      "✓ Su parte aprobada · OCECU-001 queda con aprobación parcial 1 de 2",
    );
    expect(avisoTrasAprobarParte([{ identificador: id, aprobacionCompartida: null }])).toBeNull();
    expect(avisoTrasAprobarParte([])).toBeNull();
  });

  it("«no aportó personal» solo en un compartido sin personas del departamento", () => {
    const base = { acceso: "APORTA" as const, totalOperativos: 0 };
    expect(sinAporteDelDepartamento({ ...base, compartido: true, personasDelDepartamento: 0 })).toBe(true);
    expect(sinAporteDelDepartamento({ ...base, compartido: true, personasDelDepartamento: 1 })).toBe(false);
    expect(sinAporteDelDepartamento({ ...base, compartido: false, personasDelDepartamento: 0 })).toBe(false);
    // Servidor anterior (sin `compartido`): la regla del 2026-11-18.
    expect(sinAporteDelDepartamento(base)).toBe(true);
  });

  it("el operativo parcial del cierre", () => {
    expect(
      textoOperativoParcial({
        identificador: "OCECU-001-20-NOV-2026",
        aprobados: 1,
        total: 2,
        faltan: ["DMIT · Instrucción"],
      }),
    ).toBe("OCECU-001-20-NOV-2026 · Aprobación parcial · 1 de 2 · falta DMIT · Instrucción");
  });
});

/*
  ENTREGA UNIFICADA (2026-11-19): reapertura, tarjetas, estado único del operativo, parte,
  editados y observaciones por envío.
*/
describe("entrega unificada · reapertura y tarjetas", () => {
  it("«↺ Reabierta» solo si el DEVUELTO viene de REABRIR", () => {
    expect(distintivoDe("DEVUELTO", "REABIERTA")).toEqual({
      variante: "warning",
      simbolo: "↺",
      texto: "Reabierta",
    });
    expect(distintivoDe("DEVUELTO", "DEVUELTA").texto).toBe("Devuelto");
    expect(distintivoDe("DEVUELTO").texto).toBe("Devuelto");
    expect(distintivoDe("APROBADO", "REABIERTA").texto).toBe("Aprobado");
  });

  it("la barra y la pestaña dicen «Reabierta por X»", () => {
    const reabierta = { ...vista("DEVUELTO"), situacion: "REABIERTA" as const, devueltoPor: "Pablo Osorio" };
    expect(detalleDeEstado(reabierta, false, null)).toContain("Reabierta por Pablo Osorio");
    expect(detalleDeEstado(reabierta, true, null)).toBe(
      "Reabierta para la Unidad de Operativos. Esperando el reenvío.",
    );
    expect(
      lineaDePestana({
        departamento: "DMIT_INSTRUCTOR",
        nombre: "DMIT · Instrucción",
        papel: "LLENA",
        conAprobador: true,
        estado: "DEVUELTO",
        situacion: "REABIERTA",
        devueltoPor: "Salazar Villavicencio Daniela Shantale",
      }),
    ).toBe("Reabierta por Salazar Villavicencio");
  });

  it("el subtítulo de cada tarjeta según el estado", () => {
    const base = {
      departamento: "DMIT_INSTRUCTOR" as const,
      departamentoNombre: "DMIT · Instrucción",
      conAprobador: true,
      estadoNombre: null,
      situacion: null,
      aprobadores: ["Salazar Villavicencio Daniela Shantale"],
      enviadoEn: null,
      aprobadoPor: null,
      aprobadoEn: null,
      devueltoPor: null,
    };
    expect(subtituloDeJornada({ ...base, estado: "BORRADOR" })).toBe(
      "Se enviará a Salazar Villavicencio",
    );
    expect(subtituloDeJornada({ ...base, estado: "EN_REVISION" })).toBe(
      "En revisión con Salazar Villavicencio",
    );
    expect(
      subtituloDeJornada({
        ...base,
        estado: "APROBADO",
        aprobadoPor: "Salazar Villavicencio Daniela Shantale",
        aprobadoEn: "2026-11-20T17:50:00.000Z",
      }),
    ).toBe("Aprobada por Salazar Villavicencio · 12:50 PM");
    expect(subtituloDeJornada({ ...base, estado: "DEVUELTO", situacion: "DEVUELTA" })).toBe(
      "Devuelta por Salazar Villavicencio",
    );
    expect(subtituloDeJornada({ ...base, estado: "DEVUELTO", situacion: "REABIERTA" })).toBe(
      "Reabierta por Salazar Villavicencio",
    );
    expect(subtituloDeJornada({ ...base, conAprobador: false, estado: null })).toBe(
      "No pasa por aprobación",
    );
  });

  it("el 💬 fuera de la revisión dice «Solo durante la revisión»", () => {
    expect(motivoSinObservar("EN_REVISION")).toBeNull();
    expect(motivoSinObservar("APROBADO")).toBe("Solo durante la revisión");
    expect(motivoSinObservar("BORRADOR")).toBe("Solo durante la revisión");
  });
});

describe("entrega unificada · estado del operativo", () => {
  it("una línea por departamento del compartido", () => {
    const base = { departamento: "DMIT_INSTRUCTOR" as const, nombre: "DMIT · Instrucción", aprobadoEn: null };
    expect(
      lineaDetalleOperativo({ ...base, estado: "APROBO", aprobadoEn: "2026-11-19T15:05:00.000Z" }),
    ).toEqual({ simbolo: "✓", texto: "DMIT · Instrucción · aprobó 10:05 AM" });
    expect(lineaDetalleOperativo({ ...base, estado: "FALTA" }).texto).toBe("DMIT · Instrucción · falta");
    expect(lineaDetalleOperativo({ ...base, estado: "EN_REVISION" }).texto).toBe(
      "DMIT · Instrucción · en revisión",
    );
    expect(lineaDetalleOperativo({ ...base, estado: "NO_REQUIERE" })).toEqual({
      simbolo: "—",
      texto: "DMIT · Instrucción · no requiere aprobación",
    });
  });

  it("«Validación: …» es el estado de transporte en minúscula (decisión D1)", () => {
    expect(textoValidacion({ estadoTransporte: "PENDIENTE" })).toBe("Validación: pendiente");
    expect(textoValidacion({ estadoTransporte: "ASIGNADO" })).toBe("Validación: asignado");
    expect(
      textoValidacion({ estadoTransporte: "PENDIENTE", estadoVisible: "PROPIOS_MEDIOS" }),
    ).toBe("Validación: propios medios");
  });

  it("la nota del resultado simulado: lo que falta o quién no requiere aprobación", () => {
    const op = {
      compartido: true,
      aprobados: 1,
      total: 2,
      estado: "PARCIAL" as const,
      texto: "Aprobación parcial · 1 de 2",
      detalle: [],
      faltan: ["DMIP · Unidad de Operativos"],
      noRequieren: [],
    };
    expect(notaDeResultado(op)).toBe("falta DMIP · Unidad de Operativos");
    expect(notaDeResultado({ ...op, faltan: [], noRequieren: ["DMIP · Inspecciones"] })).toBe(
      "DMIP · Inspecciones no requiere aprobación",
    );
    expect(notaDeResultado({ ...op, faltan: [] })).toBe("");
    expect(DISTINTIVO_OPERATIVO.PARCIAL.simbolo).toBe("◐");
    expect(DISTINTIVO_OPERATIVO.NO_REQUIERE.simbolo).toBe("—");
  });
});

describe("entrega unificada · parte, editados y observaciones por envío", () => {
  const asignacion = {
    asignacionId: 1,
    operativoId: 10,
    identificador: "OCECU-001-20-NOV-2026",
    funcionarioId: 154,
    nombre: "CAMILA",
    estado: "PENDIENTE" as const,
  };

  it("cuenta personas distintas y operativos; pluraliza bien", () => {
    const una = resumenDeParte({ asignaciones: [asignacion], compartidos: [] });
    expect(una).toMatchObject({ personas: 1, operativos: 1 });
    expect(una.lineas[0].texto).toBe("OCECU-001 · CAMILA");
    expect(rotuloPersonalDeParte("DMIT · Instrucción", 1, 1)).toBe(
      "Personal de DMIT · Instrucción · 1 persona en 1 operativo",
    );

    const varias = resumenDeParte({
      asignaciones: [
        { ...asignacion, formularioNumero: 4, identificadorCorto: "OCECU-001" },
        { ...asignacion, asignacionId: 2, operativoId: 11, funcionarioId: 155, identificadorCorto: "OCECU-001" },
      ],
      compartidos: [],
    });
    expect(varias).toMatchObject({ personas: 2, operativos: 1 });
    expect(varias.lineas[0].texto).toBe("4 · OCECU-001 · CAMILA");
    expect(rotuloPersonalDeParte("DMIT · Instrucción", 2, 3)).toBe(
      "Personal de DMIT · Instrucción · 2 personas en 3 operativos",
    );
  });

  it("operativos editados o «Sin cambios desde…»", () => {
    expect(textoEditados([], true)).toBe("Sin cambios desde la reapertura");
    expect(textoEditados([], false)).toBe("Sin cambios desde la devolución");
    expect(
      textoEditados(
        [
          { operativoId: 1, identificador: "OCF-001-20-NOV-2026", identificadorCorto: "OCF-001" },
          { operativoId: 2, identificador: "OCECU-001-20-NOV-2026", identificadorCorto: "" },
        ],
        true,
      ),
    ).toBe("2 operativos editados: OCF-001, OCECU-001");
  });

  it("las revisiones resueltas: chip, orden por envío, apellido y línea", () => {
    const obs = (id: number, envio: number | undefined, creadaEn = "2026-11-19T14:21:00.000Z") => ({
      id,
      operativoId: 1,
      texto: "x",
      autor: "Navarrete Jungal Franklin Fernando",
      creadaEn,
      resuelta: true,
      envio,
    });
    expect(textoRevisionesResueltas(1)).toBe("✓ 1 revisión resuelta");
    expect(textoRevisionesResueltas(3)).toBe("✓ 3 revisiones resueltas");
    expect(
      ordenarResueltas([obs(1, 2), obs(2, undefined), obs(3, 1, "2026-11-19T15:00:00.000Z"), obs(4, 1)]).map(
        (o) => o.id,
      ),
    ).toEqual([4, 3, 1, 2]);
    expect(apellidoDe("  Navarrete Jungal Franklin Fernando ")).toBe("Navarrete");
    expect(lineaRevisionResuelta(obs(1, 1))).toBe("19/11 9:21 AM · envío 1");
    expect(lineaRevisionResuelta(obs(1, undefined))).toBe("19/11 9:21 AM");
  });
});
