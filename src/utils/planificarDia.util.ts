/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: planificarDia.util.ts
 * Responsabilidad: Decisiones puras del flujo: en qué paso se abre, a cuáles se puede ir, cuánto
 *                  falta para que abra la ventana y los textos cortos de cada fila.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL PASO NO SE GUARDA: SE DERIVA. `derivarPaso` es el ESPEJO de la política del servidor
 * (`politicas/jornada-daf.ts`). El resumen ya trae `pasoInicial`; esta copia existe para que la
 * pantalla recalcule el paso tras una escritura local sin volver a pedirlo, y la prueba la fija
 * caso por caso contra la tabla del contrato. Si el servidor la cambia, cambian las dos.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type {
  ConductorPlanificado,
  FranjaLinea,
  Planificacion,
  PropuestaOptimizacion,
  TramoPlanificado,
  TurnoConductor,
} from "../interfaces/Planificacion.ts";
import type { FilaReparto } from "./personal.util.ts";
import type {
  Candidato,
  ConductorJornada,
  OperativoJornada,
  Paso,
  ResumenJornadaDaf,
  SugerenciaGuarda,
  VehiculoDelDia,
  VehiculoParaElBloque,
} from "../interfaces/JornadaDaf.ts";
import { descripcionVisible } from "./flota.util.ts";
import { formatHora12, rangoHora12 } from "./horario.util.ts";
import { franjaEnLinea, horaDeMinuto, NOMBRE_TURNO } from "./lineaTiempo.util.ts";
import { textoDuracion } from "./registroConfigurable.util.ts";
import { normalizar } from "./texto.util.ts";
import { rachasSinLibre } from "./turnosConductores.util.ts";
import type { CeldaCobertura } from "../interfaces/Cobertura.ts";
import { minutosEnZona } from "./ventanaCarga.util.ts";

export const PASOS: readonly { numero: Paso; titulo: string }[] = [
  { numero: 1, titulo: "Preparar" },
  { numero: 2, titulo: "Asignar" },
  { numero: 3, titulo: "Fin del día" },
  { numero: 4, titulo: "Emitir" },
];

export interface DatosDelPaso {
  requisitosListos: boolean;
  operativos: number;
  cubiertos: number;
  vehiculosEnUso: number;
  vehiculosConGuarda: number;
  hojasEmitidas: boolean;
}

/** Lo que `derivarPaso` necesita, leído del resumen. */
export const datosDelPaso = (resumen: ResumenJornadaDaf): DatosDelPaso => {
  const conTramos = resumen.conductores.filter((c) => c.hojaRuta !== null);
  return {
    requisitosListos: resumen.preparacion.listos,
    operativos: resumen.totales.operativos,
    cubiertos: resumen.totales.cubiertos,
    vehiculosEnUso: resumen.finDelDia.length,
    vehiculosConGuarda: resumen.finDelDia.filter((f) => f.declarada !== null).length,
    hojasEmitidas:
      conTramos.length > 0 && conTramos.every((c) => c.hojaRuta?.estado === "EMITIDA"),
  };
};

/**
 * Espejo de `derivarPaso` del servidor: qué pasos están completos y en cuál se abre. Manda lo
 * MÁS AVANZADO de la jornada (ajuste del 2026-10-08: antes los requisitos se miraban primero y una
 * jornada ya asignada sin «vehículos confirmados» abría siempre en Preparar):
 *   4 hojas emitidas, o garaje confirmado para todos los vehículos en uso;
 *   3 asignaciones hechas (todo cubierto, o alguna guarda ya declarada);
 *   2 requisitos listos, o algo ya cubierto;
 *   1 en otro caso.
 */
export const derivarPaso = (
  datos: DatosDelPaso,
): { pasoInicial: Paso; completos: Record<Paso, boolean> } => {
  const guardaCompleta =
    datos.vehiculosEnUso > 0 && datos.vehiculosConGuarda >= datos.vehiculosEnUso;
  const completos: Record<Paso, boolean> = {
    1: datos.requisitosListos,
    2: datos.cubiertos > 0,
    3: guardaCompleta,
    4: datos.hojasEmitidas,
  };
  const asignacionesHechas =
    datos.cubiertos > 0 &&
    (datos.cubiertos >= datos.operativos || datos.vehiculosConGuarda > 0);
  let pasoInicial: Paso;
  if (datos.hojasEmitidas || guardaCompleta) pasoInicial = 4;
  else if (asignacionesHechas) pasoInicial = 3;
  else if (datos.requisitosListos || datos.cubiertos > 0) pasoInicial = 2;
  else pasoInicial = 1;
  return { pasoInicial, completos };
};

/**
 * ¿Se puede ir a este paso? Si ya se alcanzó —es ≤ el paso derivado de la jornada— o si TODOS los
 * anteriores están completos. Así se puede volver a cualquiera ya alcanzado (también al 1 con un
 * requisito pendiente) y nunca saltar a uno que todavía no se alcanzó.
 */
export const pasoAlcanzable = (
  paso: Paso,
  completos: Record<Paso, boolean>,
  pasoInicial: Paso = 1,
): boolean =>
  paso <= pasoInicial || PASOS.filter((p) => p.numero < paso).every((p) => completos[p.numero]);

/**
 * Minutos que faltan para que abra la ventana, en la hora de la zona (Quito). `null` si no hay hora
 * o ya pasó. Reemplaza a `faltaParaAbrir` («01:48» en monoespaciado, 2026-11-25).
 */
export const minutosParaAbrir = (
  horaApertura: string | null,
  zonaHoraria: string,
  ahora: Date = new Date(),
): number | null => {
  if (!horaApertura) return null;
  const [h, m] = horaApertura.split(":").map(Number);
  const restantes = h * 60 + m - minutosEnZona(zonaHoraria, ahora);
  return restantes > 0 ? restantes : null;
};

/**
 * EL CHIP DE LA VENTANA, COMO EN REGISTRO (2026-11-25, plan `PLAN-planificar-dia-pasos-1-2.md` G1):
 * «⏱ Abre 5:45 PM · quedan 29 min» y, abierta, «✓ Asignación abierta desde 5:45 PM».
 */
export const textoDeApertura = (horaApertura: string, minutos: number): string =>
  `⏱ Abre ${formatHora12(horaApertura)} · quedan ${textoDuracion(minutos)}`;

export const textoAbierta = (horaApertura: string | null): string =>
  horaApertura ? `✓ Asignación abierta desde ${formatHora12(horaApertura)}` : "✓ Asignación abierta";

/** «Turno día» · «De libre» · «Sin turno». */
export const textoTurno = (turno: TurnoConductor | null): string => {
  if (!turno) return "Sin turno";
  if (turno === "LIBRE") return "De libre";
  return `Turno ${NOMBRE_TURNO[turno].toLowerCase()}`;
};

/**
 * REPARTO DE CARGA DE LOS CONDUCTORES (2026-10-30). El candidato como fila del reparto: «puede
 * tomarlo» es `asignable` (disponible o fuera de turno), y quien no, lleva su motivo del servidor
 * tal cual (regla 7). Las señales de carga pasan sin tocar.
 */
export const filaDeCandidato = (candidato: Candidato): FilaReparto => ({
  id: candidato.conductorId,
  nombre: candidato.nombre,
  elegible: candidato.asignable,
  motivo: candidato.asignable ? null : candidato.motivo,
  indiceCarga: candidato.indiceCarga,
  nivel: candidato.nivelFatiga,
  operativosAsignados: candidato.operativosAsignados,
  desviacionCarga: candidato.desviacionCarga,
  nivelEquidad: candidato.nivelEquidad,
});

/** «Turno día · PMA7056». */
export const textoConductor =(conductor: Pick<ConductorJornada, "turno" | "placa">): string =>
  [textoTurno(conductor.turno), conductor.placa].filter(Boolean).join(" · ");

/** «5 conductores en uso · 5 vehículos disponibles · sin avisos». */
export const lineaDeDetalle = (totales: ResumenJornadaDaf["totales"]): string => {
  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  return [
    `${plural(totales.conductoresEnUso, "conductor", "conductores")} en uso`,
    `${plural(totales.vehiculosDisponibles, "vehículo disponible", "vehículos disponibles")}`,
    totales.avisos === 0
      ? "sin avisos"
      : `${plural(totales.avisos, "aviso", "avisos")} en los conductores`,
    // Vehículo de otra institución (2026-10-23): no piden vehículo, pero se dice que existen.
    totales.otraInstitucion
      ? `${plural(totales.otraInstitucion, "operativo", "operativos")} en vehículo de otra institución`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
};

/** «OCFIJ-002 · termina 5:00 PM en Centro». */
export const textoUltimoOperativo = (sugerencia: SugerenciaGuarda): string => {
  const { identificador, horaFin, lugar } = sugerencia.ultimoOperativo;
  return [
    identificador,
    `termina ${formatHora12(horaFin)}${lugar ? ` en ${lugar}` : ""}`,
  ]
    .filter(Boolean)
    .join(" · ");
};

/**
 * Nombre visible de un garaje del catálogo (2026-10-08): «Calderón» → «Garaje Calderón». En el
 * catálogo varios garajes se llaman como su zona, y en «Se guarda en» se leían como una zonal. Si el
 * nombre ya empieza por «Garaje» (sin mirar tildes ni mayúsculas) se deja tal cual.
 */
export const nombreDeGaraje = (nombre: string): string => {
  const limpio = nombre.trim();
  return normalizar(limpio).startsWith("garaje") ? limpio : `Garaje ${limpio}`;
};

/** Valor del select «Se guarda en» para el parqueadero (no es un garaje del catálogo). */
export const PARQUEADERO = "PARQUEADERO";

export interface GuardaEnBorrador {
  /** Id del garaje como texto, o `PARQUEADERO`; "" = sin elegir. */
  destino: string;
  actaNumero: string;
}

/** Con parqueadero, el número de acta es obligatorio (Art. 8). */
export const faltaActa = (guarda: GuardaEnBorrador): boolean =>
  guarda.destino === PARQUEADERO && guarda.actaNumero.trim() === "";

/** Lo que el paso 3 deja guardar: todo vehículo con destino y, si es parqueadero, con acta. */
export const guardasCompletas = (guardas: readonly GuardaEnBorrador[]): boolean =>
  guardas.every((g) => g.destino !== "" && !faltaActa(g));

// ─────────────────────────── Sustitución de flota (2026-10-15) ───────────────────────────

/**
 * Por qué una placa NO se puede elegir, en pocas palabras para la opción del desplegable: «en
 * taller», «ocupada por ZAMORA ANA 9:00 AM – 11:00 AM». Si el motivo no es de la placa, la frase del
 * servidor tal cual (regla 7). `null` si se puede elegir.
 */
export const motivoPlacaNoElegible = (vehiculo: VehiculoParaElBloque): string | null => {
  if (vehiculo.estado !== "DURO") return null;
  if (vehiculo.ocupadaPor) {
    const quien = vehiculo.ocupadaPor.nombre ?? "otro conductor";
    return `ocupada por ${quien} ${rangoHora12(vehiculo.ocupadaPor.horaInicio, vehiculo.ocupadaPor.horaFin)}`;
  }
  const duros = vehiculo.motivos.filter((m) => m.tipo === "DURO");
  if (duros.some((m) => m.codigo === "VEHICULO_EN_TALLER")) return "en taller";
  return duros[0]?.mensaje ?? "no disponible";
};

/** «PMA-3370 · Camioneta doble cabina (4 asientos)», y « — en taller» si no se puede elegir. */
export const textoOpcionVehiculo = (vehiculo: VehiculoParaElBloque): string => {
  const descripcion = descripcionVisible(vehiculo);
  const asientos =
    vehiculo.asientos === null
      ? ""
      : ` (${vehiculo.asientos} ${vehiculo.asientos === 1 ? "asiento" : "asientos"})`;
  const motivo = motivoPlacaNoElegible(vehiculo);
  return `${vehiculo.placa}${descripcion ? ` · ${descripcion}` : ""}${asientos}${
    motivo ? ` — ${motivo}` : ""
  }`;
};

/*
 * PASO 1 · PREPARAR (2026-11-25, plan `PLAN-planificar-dia-pasos-1-2.md`). Solo presentación: lo que
 * bloquea sigue siendo `preparacion.listos` del servidor.
 */

/**
 * Los conductores que superan el máximo de días seguidos sin libre en el mes: la MISMA regla de
 * «Turnos de conductores» (`rachasSinLibre` sobre la matriz del mes).
 */
export const conductoresConRachaLarga = (
  personas: readonly { nombre: string; celdas: readonly CeldaCobertura[] }[],
  maximo: number | null | undefined,
  conTurno: ReadonlySet<string>,
  /** Índice del día de la jornada: un tramo que terminó antes no se avisa (2026-11-26, D5). */
  desde = 0,
): string[] =>
  personas
    .filter((persona) => rachasSinLibre(persona.celdas, maximo, conTurno, desde).length > 0)
    .map((persona) => persona.nombre);

/** Estado de un vehículo en «Vehículos de hoy» (paso 1). */
export type EstadoChipVehiculo = "sale" | "no-sale" | "taller";

/*
 * «VEHÍCULOS DE HOY» (2026-11-26, plan `PLAN-planificar-vehiculos-de-hoy.md`). El borrador es solo de la
 * pantalla: los que salen (`saleIds` del mismo PUT), los que se marcan «En taller» con su motivo (al
 * confirmar crean una parada de un día con el endpoint de Flota, D1) y los que salen del taller (su
 * parada de un día se borra, D2).
 */
export type BorradorVehiculos = {
  salen: ReadonlySet<number>;
  /** Vehículo → motivo de la parada nueva. */
  taller: ReadonlyMap<number, string>;
  /** Vehículos cuya parada de un día se quita. */
  quitar: ReadonlySet<number>;
  /**
   * Quién conduce cada vehículo que sale (2026-12-02, plan `PLAN-vehiculos-hoy-conductor.md`):
   * vehículo → conductor. Un conductor, un vehículo; al no salir, se suelta.
   */
  conductores: ReadonlyMap<number, number>;
};

export const borradorVacio = (
  salen: ReadonlySet<number>,
  conductores: ReadonlyMap<number, number> = new Map(),
): BorradorVehiculos => ({
  salen,
  taller: new Map(),
  quitar: new Set(),
  conductores,
});

export const estadoEnBorrador = (vehiculo: VehiculoDelDia, borrador: BorradorVehiculos): EstadoChipVehiculo => {
  if (vehiculo.enTaller && !borrador.quitar.has(vehiculo.id)) return "taller";
  if (borrador.taller.has(vehiculo.id)) return "taller";
  return borrador.salen.has(vehiculo.id) ? "sale" : "no-sale";
};

/** El borrador con el vehículo en el estado elegido (el motivo solo cuenta para «taller»). */
export const conEstado = (
  borrador: BorradorVehiculos,
  vehiculo: VehiculoDelDia,
  estado: EstadoChipVehiculo,
  motivo = "",
): BorradorVehiculos => {
  const salen = new Set(borrador.salen);
  const taller = new Map(borrador.taller);
  const quitar = new Set(borrador.quitar);
  const conductores = new Map(borrador.conductores);
  salen.delete(vehiculo.id);
  taller.delete(vehiculo.id);
  quitar.delete(vehiculo.id);
  // «No sale» o «Taller» sueltan al conductor (2026-12-02).
  if (estado !== "sale") conductores.delete(vehiculo.id);
  if (estado === "taller") {
    // Ya estaba en taller por su parada: queda como está; si no, parada nueva.
    if (!vehiculo.enTaller) taller.set(vehiculo.id, motivo);
  } else {
    if (vehiculo.enTaller) quitar.add(vehiculo.id);
    if (estado === "sale") salen.add(vehiculo.id);
  }
  return { salen, taller, quitar, conductores };
};

export const contarEstados = (lista: readonly VehiculoDelDia[], borrador: BorradorVehiculos) => {
  const cuenta: Record<EstadoChipVehiculo, number> = { sale: 0, "no-sale": 0, taller: 0 };
  for (const vehiculo of lista) cuenta[estadoEnBorrador(vehiculo, borrador)] += 1;
  return cuenta;
};

/** ¿Su parada es de UN día y de esa fecha? Solo esa se quita desde aquí (D2). */
export const paradaDeUnDia = (vehiculo: VehiculoDelDia, fecha: string): boolean =>
  !!vehiculo.parada && vehiculo.parada.desde === fecha && vehiculo.parada.hasta === fecha;

const diaMes = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;

/** «En taller del 24/11 al 27/11: se cambia en Flota». */
export const textoTallerEnFlota = (vehiculo: VehiculoDelDia): string =>
  vehiculo.parada
    ? `En taller del ${diaMes(vehiculo.parada.desde)} al ${diaMes(vehiculo.parada.hasta)}: se cambia en Flota`
    : "En taller: se cambia en Flota › Vehículos";

/** Los que salen y aún no tienen conductor del día (2026-12-02): no se confirma con ellos. */
export const sinConductorQueSalen = (lista: readonly VehiculoDelDia[], borrador: BorradorVehiculos): VehiculoDelDia[] =>
  lista.filter((vehiculo) => estadoEnBorrador(vehiculo, borrador) === "sale" && !borrador.conductores.has(vehiculo.id));

/*
 * CONDUCTOR DEL DÍA (2026-12-02, plan `PLAN-vehiculos-hoy-conductor.md`). El vehículo habitual solo
 * sugiere; quién conduce cada vehículo se elige por día entre los conductores con turno (D, N, E o A,
 * la regla única de oferta) que no están ausentes. Espejo de `conductor-del-dia.ts` del servidor.
 */
const TURNOS_CON_SERVICIO = new Set(["DIA", "NOCHE", "ECU_NOCHE", "ADMINISTRATIVO"]);

/** Los conductores que pueden conducir ese día, en el orden del servidor. */
export const conductoresConTurno = (conductores: readonly ConductorJornada[]): ConductorJornada[] =>
  conductores.filter((c) => !c.ausente && c.turno !== null && TURNOS_CON_SERVICIO.has(c.turno));

/**
 * Lo que se propone al abrir: lo ya confirmado y, para el resto de los que salen, su conductor
 * habitual si tiene turno ese día y nadie más lo lleva.
 */
export const conductoresIniciales = (
  lista: readonly VehiculoDelDia[],
  salen: ReadonlySet<number>,
  conTurno: readonly ConductorJornada[],
): Map<number, number> => {
  const validos = new Set(conTurno.map((c) => c.id));
  const elegidos = new Map<number, number>();
  const ocupados = new Set<number>();
  for (const vehiculo of lista) {
    const delDia = vehiculo.conductorDelDia?.id;
    if (salen.has(vehiculo.id) && delDia !== undefined && validos.has(delDia) && !ocupados.has(delDia)) {
      elegidos.set(vehiculo.id, delDia);
      ocupados.add(delDia);
    }
  }
  for (const vehiculo of lista) {
    const habitual = vehiculo.conductorHabitual?.id;
    if (!salen.has(vehiculo.id) || elegidos.has(vehiculo.id) || habitual === undefined) continue;
    if (validos.has(habitual) && !ocupados.has(habitual)) {
      elegidos.set(vehiculo.id, habitual);
      ocupados.add(habitual);
    }
  }
  return elegidos;
};

/** Conductor → placa del vehículo que ya lleva en el borrador. */
export const placaDeConductor = (
  lista: readonly VehiculoDelDia[],
  borrador: BorradorVehiculos,
): Map<number, string> => {
  const placaDe = new Map(lista.map((v) => [v.id, v.placa]));
  const resultado = new Map<number, string>();
  for (const [vehiculoId, conductorId] of borrador.conductores) {
    if (borrador.salen.has(vehiculoId)) resultado.set(conductorId, placaDe.get(vehiculoId) ?? "");
  }
  return resultado;
};

/** El borrador con ese conductor en el vehículo (`null` lo quita). */
export const conConductor = (
  borrador: BorradorVehiculos,
  vehiculoId: number,
  conductorId: number | null,
): BorradorVehiculos => {
  const conductores = new Map(borrador.conductores);
  if (conductorId === null) conductores.delete(vehiculoId);
  else conductores.set(vehiculoId, conductorId);
  return { ...borrador, conductores };
};

/**
 * «Asignar automáticamente»: respeta lo elegido, pone a cada habitual libre en su vehículo y reparte
 * el resto de conductores libres, en orden, entre los que salen sin conductor.
 */
export const asignarAutomaticamente = (
  lista: readonly VehiculoDelDia[],
  borrador: BorradorVehiculos,
  conTurno: readonly ConductorJornada[],
): { borrador: BorradorVehiculos; asignados: number; sinConductor: number } => {
  const conductores = new Map(borrador.conductores);
  const ocupados = new Set([...conductores].filter(([v]) => borrador.salen.has(v)).map(([, c]) => c));
  const validos = new Set(conTurno.map((c) => c.id));
  const pendientes = () => sinConductorQueSalen(lista, { ...borrador, conductores });
  let asignados = 0;
  for (const vehiculo of pendientes()) {
    const habitual = vehiculo.conductorHabitual?.id;
    if (habitual !== undefined && validos.has(habitual) && !ocupados.has(habitual)) {
      conductores.set(vehiculo.id, habitual);
      ocupados.add(habitual);
      asignados += 1;
    }
  }
  for (const vehiculo of pendientes()) {
    const libre = conTurno.find((c) => !ocupados.has(c.id));
    if (!libre) break;
    conductores.set(vehiculo.id, libre.id);
    ocupados.add(libre.id);
    asignados += 1;
  }
  const siguiente = { ...borrador, conductores };
  return { borrador: siguiente, asignados, sinConductor: sinConductorQueSalen(lista, siguiente).length };
};

/** Los pares que viajan en el PUT: solo los vehículos que salen. */
export const paresDelBorrador = (borrador: BorradorVehiculos): { vehiculoId: number; conductorId: number }[] =>
  [...borrador.conductores]
    .filter(([vehiculoId]) => borrador.salen.has(vehiculoId))
    .map(([vehiculoId, conductorId]) => ({ vehiculoId, conductorId }));

/*
 * MODAL «¿QUÉ VEHÍCULOS SALEN HOY?» (2026-11-26, plan `PLAN-planificar-paso1-modal-y-turnos-descansos.md`).
 */
export type FiltroVehiculos = "todos" | "con" | "sin" | "no-sale" | "taller";

export const FILTROS_VEHICULOS: { valor: FiltroVehiculos; texto: string }[] = [
  { valor: "todos", texto: "Todos" },
  { valor: "con", texto: "Con conductor" },
  { valor: "sin", texto: "Sin conductor" },
  { valor: "no-sale", texto: "No salen" },
  { valor: "taller", texto: "En taller" },
];

export const cumpleFiltro = (
  vehiculo: VehiculoDelDia,
  borrador: BorradorVehiculos,
  filtro: FiltroVehiculos,
): boolean => {
  switch (filtro) {
    case "con":
      return !!vehiculo.conConductorHabitual;
    case "sin":
      return !vehiculo.conConductorHabitual;
    case "no-sale":
      return estadoEnBorrador(vehiculo, borrador) === "no-sale";
    case "taller":
      return estadoEnBorrador(vehiculo, borrador) === "taller";
    default:
      return true;
  }
};

/** La placa sin guion, espacios ni mayúsculas: «pma 7056» encuentra «PMA-7056». */
const placaComparable = (texto: string): string => texto.replace(/[\s-]/g, "").toUpperCase();

export const vehiculosVisibles = (
  lista: readonly VehiculoDelDia[],
  borrador: BorradorVehiculos,
  filtro: FiltroVehiculos,
  busqueda: string,
  /** Conductor → nombre: con él, la búsqueda también encuentra por el conductor del día (2026-12-02). */
  nombreDe: ReadonlyMap<number, string> = new Map(),
): VehiculoDelDia[] => {
  const texto = placaComparable(busqueda.trim());
  const nombre = normalizar(busqueda.trim());
  return lista.filter((vehiculo) => {
    if (!cumpleFiltro(vehiculo, borrador, filtro)) return false;
    if (!texto) return true;
    const conductor = borrador.conductores.get(vehiculo.id);
    const delConductor = conductor !== undefined ? normalizar(nombreDe.get(conductor) ?? "") : "";
    return placaComparable(vehiculo.placa).includes(texto) || (nombre !== "" && delConductor.includes(nombre));
  });
};

/** «N salen · N no salen · N en taller · N con conductor habitual»: el resumen de la fila. */
export const resumenVehiculos = (lista: readonly VehiculoDelDia[], borrador: BorradorVehiculos) => {
  const cuenta = contarEstados(lista, borrador);
  return {
    ...cuenta,
    conHabitual: lista.filter((vehiculo) => vehiculo.conConductorHabitual && estadoEnBorrador(vehiculo, borrador) === "sale")
      .length,
    /** Los que salen con su conductor del día (2026-12-02). */
    conConductor: lista.filter(
      (vehiculo) => estadoEnBorrador(vehiculo, borrador) === "sale" && borrador.conductores.has(vehiculo.id),
    ).length,
  };
};

/** «Restablecer todos»: todos salen, salvo los que están en taller por una parada de Flota. */
export const borradorRestablecido = (
  lista: readonly VehiculoDelDia[],
  conTurno: readonly ConductorJornada[] = [],
): BorradorVehiculos => {
  const salen = new Set(lista.filter((vehiculo) => !vehiculo.enTaller).map((vehiculo) => vehiculo.id));
  return borradorVacio(salen, conductoresIniciales(lista, salen, conTurno));
};

/** «Camioneta»; «Vehículo» solo si el servidor no trae el tipo. */
export const tipoDeVehiculo = (vehiculo: VehiculoDelDia): string => vehiculo.tipo?.trim() || "Vehículo";

/** «3 conductores: A, B y C» → la lista corta de nombres de un aviso. */
export const listaDeNombres = (nombres: readonly string[], maximo = 4): string => {
  if (nombres.length <= maximo) return nombres.join(", ");
  return `${nombres.slice(0, maximo).join(", ")} y ${nombres.length - maximo} más`;
};

/*
 * PASO 2 · ASIGNAR (2026-11-25, plan `PLAN-planificar-dia-pasos-1-2.md`). La sugerencia es la de la
 * propuesta del optimizador de siempre (D4): aquí solo se lee y se explica.
 */

export type AsignacionPropuesta = PropuestaOptimizacion["asignaciones"][number];

/** La sugerencia de cada operativo pendiente, de la propuesta (una asignación puede cubrir varios). */
export const sugerenciasPorOperativo = (
  propuesta: PropuestaOptimizacion | null,
): Map<number, AsignacionPropuesta> => {
  const mapa = new Map<number, AsignacionPropuesta>();
  for (const asignacion of propuesta?.asignaciones ?? []) {
    for (const id of asignacion.operativoIds) if (!mapa.has(id)) mapa.set(id, asignacion);
  }
  return mapa;
};

/**
 * La propuesta reducida a UNA asignación, para confirmarla sola («Asignar» de la fila): con las
 * activaciones de su conductor y lo que comparte con sus tramos. El servidor revalida todo.
 */
export const propuestaDeUna = (
  propuesta: PropuestaOptimizacion,
  asignacion: AsignacionPropuesta,
): PropuestaOptimizacion => {
  const tramos = new Set(asignacion.tramoIds);
  return {
    ...propuesta,
    asignaciones: [asignacion],
    activaciones: propuesta.activaciones.filter((a) => a.conductorId === asignacion.conductorId),
    compartidos: propuesta.compartidos.filter((c) => tramos.has(c.compartidoConTramoId)),
    sinRecurso: [],
  };
};

/** Por qué se sugiere, con el criterio que de verdad decidió (B4). */
export const TEXTO_MOTIVO_SUGERENCIA: Record<NonNullable<AsignacionPropuesta["llegada"]>["motivo"], string> = {
  HABITUAL: "conductor habitual del vehículo",
  CONTINUIDAD: "más cerca de su recorrido",
  MENOR_COSTO: "mejor opción disponible",
};

/** «Desde Garaje Matriz llega en 25 min», o `null` sin el dato. */
export const textoLlegada = (llegada: AsignacionPropuesta["llegada"]): string | null => {
  if (!llegada || llegada.minutos === null) return null;
  return llegada.desde
    ? `Desde ${llegada.desde} llega en ${llegada.minutos} min`
    : `Llega en ${llegada.minutos} min`;
};

/** «DMQ · AZ Calderón»: la zonal y el punto del operativo. */
export const lugarDelOperativo = (operativo: OperativoJornada): string =>
  [operativo.zonal, operativo.punto].filter(Boolean).join(" · ") || "Sin punto";

/** «🔒 Solo lectura hasta las 5:45 PM» a partir del motivo «Disponible a las 5:45 PM». */
export const textoSoloLectura = (motivoBloqueo: string | null): string => {
  const hora = motivoBloqueo?.match(/^Disponible a las (.+)$/)?.[1];
  return hora ? `🔒 Solo lectura hasta las ${hora}` : "🔒 Solo lectura";
};

/** El tooltip de «⚙ Reglas de asignación»: las reglas fijas del optimizador y las opciones activas. */
export const textoReglasActivas = (usarLibres: boolean, compartir: boolean): string =>
  [
    "Reglas: priorizar conductor habitual · respetar traslados · máximo 1 operativo simultáneo",
    usarLibres ? "usa conductores de libre" : null,
    compartir ? "compartir vehículo" : null,
  ]
    .filter(Boolean)
    .join(" · ");

// ─────────────── Paso 2 en vista dividida (2026-11-27) ───────────────
// Plan `transporte-backend/docs/PLAN-planificar-paso2-vista-dividida.md`. Todo lo de aquí es de
// PRESENTACIÓN: ordena la lista «Por asignar» y dice, con los datos que ya dibuja la línea de tiempo,
// si un conductor está libre en el horario del operativo elegido. Quién se puede asignar lo sigue
// decidiendo el servidor (candidatos y propuesta).

/** El orden de la columna «Por asignar». */
export type OrdenPorAsignar = "horario" | "zona" | "personas";

export const OPCIONES_ORDEN: readonly { valor: OrdenPorAsignar; nombre: string }[] = [
  { valor: "horario", nombre: "Por horario" },
  { valor: "zona", nombre: "Por zona" },
  { valor: "personas", nombre: "Más personas primero" },
];

export interface GrupoPorAsignar {
  clave: string;
  /** «8:00 AM – 4:00 PM» o la zona; `null` sin agrupar («Más personas primero»). */
  titulo: string | null;
  operativos: OperativoJornada[];
}

const porHorario = (a: OperativoJornada, b: OperativoJornada): number =>
  a.horaInicio.localeCompare(b.horaInicio) ||
  a.horaFin.localeCompare(b.horaFin) ||
  a.identificador.localeCompare(b.identificador);

/**
 * Los pendientes ordenados y agrupados: por franja horaria (de la más temprana a la más tarde), por
 * zona (alfabético, «Sin zona» al final) o en una sola lista con más personas primero.
 */
export const gruposPorAsignar = (
  operativos: readonly OperativoJornada[],
  orden: OrdenPorAsignar,
): GrupoPorAsignar[] => {
  if (orden === "personas") {
    const lista = [...operativos].sort((a, b) => b.personas - a.personas || porHorario(a, b));
    return lista.length > 0 ? [{ clave: "todos", titulo: null, operativos: lista }] : [];
  }
  const grupos = new Map<string, GrupoPorAsignar>();
  const ordenados = [...operativos].sort((a, b) =>
    orden === "zona"
      ? (a.zonal === null ? 1 : 0) - (b.zonal === null ? 1 : 0) ||
        (a.zonal ?? "").localeCompare(b.zonal ?? "") ||
        porHorario(a, b)
      : porHorario(a, b),
  );
  for (const operativo of ordenados) {
    const clave =
      orden === "zona" ? (operativo.zonal ?? "") : `${operativo.horaInicio}-${operativo.horaFin}`;
    const titulo =
      orden === "zona"
        ? (operativo.zonal ?? "Sin zona")
        : rangoHora12(operativo.horaInicio, operativo.horaFin);
    const grupo = grupos.get(clave) ?? { clave, titulo, operativos: [] };
    grupo.operativos.push(operativo);
    grupos.set(clave, grupo);
  }
  return [...grupos.values()];
};

/** Los pendientes en el orden en que se ven (para elegir el siguiente al asignar). */
export const ordenDePendientes = (grupos: readonly GrupoPorAsignar[]): number[] =>
  grupos.flatMap((g) => g.operativos.map((o) => o.id));

/** El que queda seleccionado cuando sale `actual`: el siguiente de la lista, o el anterior si era el último. */
export const siguientePendiente = (orden: readonly number[], actual: number): number | null => {
  const indice = orden.indexOf(actual);
  if (indice < 0) return orden[0] ?? null;
  return orden[indice + 1] ?? orden[indice - 1] ?? null;
};

/** Lo mínimo del plan que hace falta para juzgar a un conductor. */
export interface PlanParaEstado {
  inicioJornada: string;
  ventanasTurno?: Planificacion["ventanasTurno"];
}

export type EstadoConductor = { libre: true } | { libre: false; motivo: string };

/** La ventana de su turno sobre la línea, o `null` si no tiene una (libre, administrativo, sin turno). */
export const ventanaDeTurno = (
  conductor: Pick<ConductorPlanificado, "turno">,
  plan: PlanParaEstado,
): FranjaLinea | null =>
  conductor.turno &&
  conductor.turno !== "LIBRE" &&
  conductor.turno !== "ADMINISTRATIVO"
    ? (plan.ventanasTurno?.[conductor.turno] ?? null)
    : null;

/** «6:00 AM – 6:00 PM»: una franja de la línea en 12 horas. */
export const rangoDeFranja = (franja: FranjaLinea, inicioJornada: string): string =>
  rangoHora12(horaDeMinuto(franja.inicio, inicioJornada), horaDeMinuto(franja.fin, inicioJornada));

/**
 * ¿Está libre este conductor en el horario del operativo? Lo dicen su turno y sus tramos, los mismos
 * datos que dibuja su carril:
 *   · un tramo suyo (operativo o tarea) que se cruza → «Ocupado con OCL-001 (8:00 AM – 4:00 PM)»;
 *   · el horario fuera de la ventana de su turno → «Fuera de su turno (6:00 AM – 6:00 PM)». Un
 *     conductor activado (horas extra) no se juzga por su turno.
 * No reemplaza al servidor: el candidato del servidor puede decir además que no es asignable.
 */
export const estadoConductorPara = (
  operativo: Pick<OperativoJornada, "id" | "horaInicio" | "horaFin">,
  conductor: Pick<ConductorPlanificado, "id" | "turno" | "activado">,
  tramos: readonly TramoPlanificado[],
  plan: PlanParaEstado,
): EstadoConductor => {
  const franja = franjaEnLinea(operativo.horaInicio, operativo.horaFin, plan.inicioJornada);
  const choque = tramos.find((tramo) => {
    if (tramo.conductorId !== conductor.id || tramo.operativoId === operativo.id) return false;
    const otra = franjaEnLinea(tramo.horaInicio, tramo.horaFin, plan.inicioJornada);
    return otra.inicio < franja.fin && franja.inicio < otra.fin;
  });
  if (choque) {
    const nombre =
      choque.tipo === "TAREA"
        ? (choque.descripcion ?? "una tarea de taller")
        : (choque.identificador ?? "otro operativo");
    return {
      libre: false,
      motivo: `Ocupado con ${nombre} (${rangoHora12(choque.horaInicio, choque.horaFin)})`,
    };
  }
  const ventana = conductor.activado ? null : ventanaDeTurno(conductor, plan);
  if (ventana && (franja.inicio < ventana.inicio || franja.fin > ventana.fin)) {
    return {
      libre: false,
      motivo: `Fuera de su turno (${rangoDeFranja(ventana, plan.inicioJornada)})`,
    };
  }
  return { libre: true };
};

/** Cuántos de `conductores` están libres en el horario del operativo (encabezado del grupo). */
export const libresEnFranja = (
  operativo: Pick<OperativoJornada, "id" | "horaInicio" | "horaFin">,
  conductores: readonly Pick<ConductorPlanificado, "id" | "turno" | "activado">[],
  tramos: readonly TramoPlanificado[],
  plan: PlanParaEstado,
): number =>
  conductores.filter((c) => estadoConductorPara(operativo, c, tramos, plan).libre).length;

/**
 * La N de «Asignar sugeridos»: los pendientes que la propuesta cubre, por asignación o porque uno de
 * sus tramos viaja en una unidad ya asignada (`compartidos`).
 */
export const pendientesConSugerencia = (
  pendientes: readonly OperativoJornada[],
  propuesta: PropuestaOptimizacion | null,
): number => {
  if (!propuesta) return 0;
  const porAsignacion = new Set(propuesta.asignaciones.flatMap((a) => a.operativoIds));
  const porCompartido = new Set(propuesta.compartidos.map((c) => c.tramoId));
  return pendientes.filter(
    (o) => porAsignacion.has(o.id) || o.tramos.some((t) => porCompartido.has(t.id)),
  ).length;
};
