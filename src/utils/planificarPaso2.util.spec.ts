/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · paso 2 en vista dividida
 * Archivo: planificarPaso2.util.spec.ts
 * Responsabilidad: Verificar el orden de «Por asignar», el siguiente pendiente al asignar, el estado
 *                  «Libre / Ocupado» de cada conductor y la N de «Asignar sugeridos».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `transporte-backend/docs/PLAN-planificar-paso2-vista-dividida.md`. Son reglas de PRESENTACIÓN:
 * quién se puede asignar lo sigue decidiendo el servidor.
 */

import { describe, expect, it } from "vitest";

import type { OperativoJornada } from "../interfaces/JornadaDaf.ts";
import type { ConductorPlanificado, TramoPlanificado } from "../interfaces/Planificacion.ts";
import {
  estadoConductorPara,
  gruposPorAsignar,
  libresEnFranja,
  ordenDePendientes,
  pendientesConSugerencia,
  siguientePendiente,
} from "./planificarDia.util.ts";

const operativo = (parcial: Partial<OperativoJornada> = {}): OperativoJornada => ({
  id: 1,
  identificador: "OC-001",
  formulario: "7",
  horaInicio: "08:00",
  horaFin: "16:00",
  zonal: "Calderón",
  zonalId: 1,
  tipoTransporte: "COMPLETO",
  esMacrooperativo: false,
  transporteLiberado: false,
  personas: 1,
  cubierto: false,
  parcial: false,
  tramos: [],
  conductores: [],
  placas: [],
  ...parcial,
});

const conductor = (parcial: Partial<ConductorPlanificado> = {}): ConductorPlanificado => ({
  id: 10,
  nombre: "SOSA JOSE",
  sector: null,
  parqueaderoAutorizado: false,
  actaVigente: false,
  turno: "DIA",
  activado: false,
  ausente: false,
  ultimoFinAyer: null,
  vehiculoHabitualId: null,
  ...parcial,
});

const tramo = (parcial: Partial<TramoPlanificado> = {}): TramoPlanificado => ({
  id: 500,
  operativoId: 99,
  identificador: "OCL-001",
  tipo: "COMPLETO",
  horaInicio: "08:00",
  horaFin: "16:00",
  cruzaMedianoche: false,
  conductorId: 10,
  conductor: "SOSA JOSE",
  vehiculoId: 100,
  placa: "PMA-3370",
  zonalOrigen: null,
  zonalDestino: null,
  compartidoConTramoId: null,
  descripcion: null,
  ...parcial,
});

// Jornada desde las 05:00; turno de día de 06:00 a 18:00 (minutos 60 a 780 de la línea).
const PLAN = {
  inicioJornada: "05:00",
  ventanasTurno: {
    DIA: { inicio: 60, fin: 780 },
    NOCHE: { inicio: 780, fin: 1500 },
    ECU_NOCHE: { inicio: 900, fin: 1440 },
  },
};

describe("«Por asignar» · orden y grupos", () => {
  const lista = [
    operativo({ id: 1, horaInicio: "16:00", horaFin: "18:00", zonal: "Calderón", personas: 1 }),
    operativo({ id: 2, horaInicio: "08:00", horaFin: "16:00", zonal: null, personas: 3 }),
    operativo({ id: 3, horaInicio: "08:00", horaFin: "16:00", zonal: "Calderón", personas: 2 }),
  ];

  it("por horario agrupa por franja, de la más temprana a la más tarde", () => {
    const grupos = gruposPorAsignar(lista, "horario");
    expect(grupos.map((g) => g.titulo)).toEqual(["8:00 AM – 4:00 PM", "4:00 PM – 6:00 PM"]);
    expect(grupos[0].operativos.map((o) => o.id)).toEqual([2, 3]);
    expect(ordenDePendientes(grupos)).toEqual([2, 3, 1]);
  });

  it("por zona agrupa por zonal y deja «Sin zona» al final", () => {
    expect(gruposPorAsignar(lista, "zona").map((g) => g.titulo)).toEqual(["Calderón", "Sin zona"]);
  });

  it("más personas primero es una sola lista sin encabezado", () => {
    const grupos = gruposPorAsignar(lista, "personas");
    expect(grupos).toHaveLength(1);
    expect(grupos[0].titulo).toBeNull();
    expect(grupos[0].operativos.map((o) => o.id)).toEqual([2, 3, 1]);
  });

  it("al asignar queda seleccionado el siguiente; si era el último, el anterior", () => {
    expect(siguientePendiente([2, 3, 1], 3)).toBe(1);
    expect(siguientePendiente([2, 3, 1], 1)).toBe(3);
    expect(siguientePendiente([2], 2)).toBeNull();
    expect(siguientePendiente([2, 3], 7)).toBe(2);
  });
});

describe("Conductor «Libre / Ocupado» para el operativo elegido", () => {
  it("un tramo suyo que se cruza lo deja ocupado, con el operativo y su horario", () => {
    expect(estadoConductorPara(operativo(), conductor(), [tramo()], PLAN)).toEqual({
      libre: false,
      motivo: "Ocupado con OCL-001 (8:00 AM – 4:00 PM)",
    });
  });

  it("un tramo que termina justo cuando empieza el operativo no lo ocupa", () => {
    const anterior = tramo({ horaInicio: "06:00", horaFin: "08:00" });
    expect(estadoConductorPara(operativo(), conductor(), [anterior], PLAN)).toEqual({ libre: true });
  });

  it("su propio tramo (el operativo ya parcialmente suyo) no cuenta como choque", () => {
    expect(estadoConductorPara(operativo({ id: 99 }), conductor(), [tramo()], PLAN).libre).toBe(true);
  });

  it("fuera de la ventana de su turno lo dice con el horario del turno", () => {
    const tarde = operativo({ horaInicio: "20:00", horaFin: "23:59" });
    expect(estadoConductorPara(tarde, conductor(), [], PLAN)).toEqual({
      libre: false,
      motivo: "Fuera de su turno (6:00 AM – 6:00 PM)",
    });
    // Activado (horas extra) no se juzga por el turno.
    expect(estadoConductorPara(tarde, conductor({ activado: true }), [], PLAN).libre).toBe(true);
  });

  it("cuenta los libres de la franja con los turnos y los tramos", () => {
    const conductores = [conductor(), conductor({ id: 11 }), conductor({ id: 12, turno: "NOCHE" })];
    expect(libresEnFranja(operativo(), conductores, [tramo()], PLAN)).toBe(1);
  });
});

describe("«Asignar sugeridos (N)»", () => {
  const pendientes = [operativo({ id: 1 }), operativo({ id: 2, tramos: [{ id: 47, tipo: "DEJAR", horaInicio: "08:00", horaFin: "08:30", conductorId: null, conductor: null, vehiculoId: null, placa: null }] })];
  const base = { estrategia: "", cubiertos: 0, total: 0, avisos: 0, activaciones: [], sinRecurso: [] };

  it("cuenta los pendientes cubiertos por asignación o por un tramo que viaja en otra unidad", () => {
    expect(pendientesConSugerencia(pendientes, null)).toBe(0);
    expect(
      pendientesConSugerencia(pendientes, {
        ...base,
        asignaciones: [
          { tramoIds: [1], operativoIds: [1], identificadores: ["OC-001"], conductorId: 10, conductor: "X", vehiculoId: null, placa: null, avisos: [] },
        ],
        compartidos: [{ tramoId: 47, compartidoConTramoId: 46 }],
      }),
    ).toBe(2);
    expect(pendientesConSugerencia(pendientes, { ...base, asignaciones: [], compartidos: [] })).toBe(0);
  });
});
