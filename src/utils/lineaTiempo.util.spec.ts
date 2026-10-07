/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: lineaTiempo.util.spec.ts
 * Responsabilidad: Verificar los cálculos puros de la línea de tiempo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Se prueban las DECISIONES: el cruce de medianoche sobre la línea 05H00, qué cuenta como
 * cubierto, que la cadena de un funcionario sea UN bloque en «Por cubrir» y cuándo un traslado
 * «no llega».
 */

import { describe, expect, it } from "vitest";

import type { Planificacion, TramoPlanificado } from "../interfaces/Planificacion.ts";
import {
  calcularKpis,
  franjaEnLinea,
  horaDeMinuto,
  minutosTraslado,
  porCubrir,
  textoExclusivos,
  trasladosDe,
} from "./lineaTiempo.util.ts";

const zonal = (id: number, sector: string) => ({ id, nombre: `Z${id}`, sector });

const tramo = (parcial: Partial<TramoPlanificado>): TramoPlanificado => ({
  id: 1,
  operativoId: 1,
  identificador: "ID-1",
  tipo: "COMPLETO",
  horaInicio: "08:00",
  horaFin: "10:00",
  cruzaMedianoche: false,
  conductorId: null,
  conductor: null,
  vehiculoId: null,
  placa: null,
  zonalOrigen: zonal(1, "NORTE"),
  zonalDestino: zonal(1, "NORTE"),
  compartidoConTramoId: null,
  descripcion: null,
  ...parcial,
});

const plan = (parcial: Partial<Planificacion> = {}): Planificacion => ({
  fecha: "2026-10-07",
  inicioJornada: "05:00",
  operativos: [],
  bloques: [],
  tramos: [],
  conductores: [],
  vehiculos: [],
  ...parcial,
});

const operativo = (id: number, inicio: string, fin: string, zonalId = 1) => ({
  id,
  identificador: `ID-${id}`,
  formulario: "8. Inspecciones",
  horaInicio: inicio,
  horaFin: fin,
  tipoTransporte: "COMPLETO" as const,
  esMacrooperativo: false,
  estadoTransporte: "PENDIENTE",
  departamento: "DMIP_INSPECCIONES",
  zonal: zonal(zonalId, "NORTE"),
  funcionarios: [{ id: 9, nombre: "PÉREZ ANA" }],
  bloque: null,
});

describe("franjaEnLinea", () => {
  it("las 02H00 de la madrugada caen al final de la línea 05H00 (cruce de medianoche)", () => {
    expect(franjaEnLinea("05:00", "06:00", "05:00")).toEqual({ inicio: 0, fin: 60 });
    expect(franjaEnLinea("23:00", "02:00", "05:00")).toEqual({ inicio: 1080, fin: 1260 });
  });

  it("hora local: el turno D 06:00–17:00 es {60, 720} y se lee 06H00–17H00", () => {
    const franja = franjaEnLinea("06:00", "17:00", "05:00");
    expect(franja).toEqual({ inicio: 60, fin: 720 });
    expect(horaDeMinuto(franja.inicio, "05:00")).toBe("06H00");
    expect(horaDeMinuto(franja.fin, "05:00")).toBe("17H00");
  });

  it("hora local: el tramo 22:00–01:00 cruza la medianoche y se lee 22H00–01H00", () => {
    const franja = franjaEnLinea("22:00", "01:00", "05:00");
    expect(franja).toEqual({ inicio: 1020, fin: 1200 });
    expect(horaDeMinuto(franja.inicio, "05:00")).toBe("22H00");
    expect(horaDeMinuto(franja.fin, "05:00")).toBe("01H00");
  });
});

describe("porCubrir", () => {
  it("la cadena de un funcionario (ID-33/34/35) es UN solo bloque, marcado como cadena", () => {
    const p = plan({
      operativos: [
        operativo(33, "08:00", "10:00"),
        operativo(34, "10:00", "12:00"),
        operativo(35, "12:00", "14:00"),
        operativo(50, "09:00", "11:00", 2),
      ],
      bloques: [{ operativoIds: [33, 34, 35], funcionarioIds: [9], enCadena: true }],
    });

    const grupos = porCubrir(p);

    expect([...grupos.keys()]).toEqual(["Z1", "Z2"]);
    const [bloque] = grupos.get("Z1") ?? [];
    expect(bloque.operativoIds).toEqual([33, 34, 35]);
    expect(bloque.enCadena).toBe(true);
    expect(bloque.horario).toBe("08:00 – 14:00");
  });

  it("lo que ya tiene conductor en todos sus tramos no aparece", () => {
    const p = plan({
      operativos: [operativo(1, "08:00", "10:00")],
      tramos: [tramo({ conductorId: 7 })],
    });
    expect(porCubrir(p).size).toBe(0);
  });
});

describe("calcularKpis", () => {
  it("cuenta cubiertos sin propios medios, conductores en uso y vehículos hábiles (flota − taller)", () => {
    const p = plan({
      operativos: [
        operativo(1, "08:00", "10:00"),
        operativo(2, "11:00", "12:00"),
        { ...operativo(3, "11:00", "12:00"), tipoTransporte: "PROPIOS_MEDIOS" },
      ],
      tramos: [
        tramo({ id: 1, operativoId: 1, conductorId: 7 }),
        tramo({ id: 2, operativoId: 2, conductorId: null }),
      ],
      vehiculos: [
        { id: 1, placa: "A", asientos: 4, enTaller: false, amaneceEn: null },
        { id: 2, placa: "B", asientos: 4, enTaller: true, amaneceEn: null },
      ],
    });

    const kpis = calcularKpis(p, 0);

    expect(kpis.cubiertos).toBe(1);
    expect(kpis.total).toBe(2);
    expect(kpis.conductoresEnUso).toBe(1);
    expect(kpis.vehiculosHabiles).toBe(1);
  });
});

describe("trasladosDe", () => {
  const tabla = {
    pares: [],
    reglaGeneral: { mismaZona: 15, mismoSector: 30, otroSector: 60 },
  };

  it("no llega si el hueco es menor que el traslado de otro sector", () => {
    const [segmento] = trasladosDe(
      [
        tramo({ id: 1, horaInicio: "08:00", horaFin: "10:00", zonalDestino: zonal(1, "NORTE") }),
        tramo({ id: 2, horaInicio: "10:30", horaFin: "11:00", zonalOrigen: zonal(5, "SUR") }),
      ],
      "05:00",
      tabla,
    );
    expect(segmento.hueco).toBe(30);
    expect(segmento.requerido).toBe(60);
    expect(segmento.noLlega).toBe(true);
  });

  it("sin tabla, solo el cruce de horarios se marca como «no llega»", () => {
    const segmentos = trasladosDe(
      [
        tramo({ id: 1, horaInicio: "08:00", horaFin: "10:00" }),
        tramo({ id: 2, horaInicio: "09:30", horaFin: "11:00" }),
      ],
      "05:00",
      null,
    );
    expect(segmentos[0].noLlega).toBe(true);
    expect(minutosTraslado(zonal(1, "NORTE"), zonal(2, "NORTE"), null)).toBeNull();
  });
});

describe("transporte requerido y macrooperativo (2026-10-07)", () => {
  it("«Propios medios» no aparece en «Por cubrir»", () => {
    const p = plan({
      operativos: [{ ...operativo(1, "08:00", "10:00"), tipoTransporte: "PROPIOS_MEDIOS" }],
    });
    expect(porCubrir(p).size).toBe(0);
  });

  it("los que piden vehículo exclusivo van al final de su zonal, marcados", () => {
    const p = plan({
      operativos: [
        { ...operativo(1, "07:00", "09:00"), esMacrooperativo: true },
        operativo(2, "08:00", "10:00"),
        operativo(3, "09:00", "11:00"),
      ],
    });

    const items = porCubrir(p).get("Z1") ?? [];

    expect(items.map((item) => item.operativoIds[0])).toEqual([2, 3, 1]);
    expect(items.map((item) => item.exclusivo)).toEqual([false, false, true]);
  });

  it("un transporte liberado por el registro llega marcado a «Por cubrir»", () => {
    const p = plan({
      operativos: [{ ...operativo(1, "08:00", "10:00"), transporteLiberado: true }],
    });
    expect(porCubrir(p).get("Z1")?.[0].liberado).toBe(true);
  });

  it("«X de Y operativos piden vehículo exclusivo» cuenta solo los que piden transporte", () => {
    const p = plan({
      operativos: [
        { ...operativo(1, "08:00", "10:00"), esMacrooperativo: true },
        operativo(2, "08:00", "10:00"),
        operativo(3, "08:00", "10:00"),
        { ...operativo(4, "08:00", "10:00"), tipoTransporte: "PROPIOS_MEDIOS" },
      ],
    });

    const kpis = calcularKpis(p, 0);

    expect(kpis.exclusivos).toBe(1);
    expect(textoExclusivos(kpis)).toBe("1 de 3 operativos piden vehículo exclusivo");
  });
});
