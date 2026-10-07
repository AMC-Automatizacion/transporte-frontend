/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: lineaTiempo.util.ts
 * Responsabilidad: Cálculos PUROS de la línea de tiempo: posición de cada tramo en la línea
 *                  05H00→05H00, KPIs, «Por cubrir» por zonal y traslados entre tramos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SOLO PARA DIBUJAR. Quién PUEDE tomar un bloque lo decide el servidor (`POST /transporte/evaluar`,
 * política pura con sus parámetros, regla 2): aquí no se replica ninguna regla de asignación. Lo
 * que sí se calcula es dónde cae cada cosa en la línea y si entre dos tramos seguidos de un mismo
 * conductor el hueco alcanza para el traslado, con la MISMA tabla que administra la DAF
 * (`/administracion/traslados`). Si esa tabla no está disponible para quien mira, el traslado se
 * dibuja sin juzgarlo, salvo el solapamiento, que no necesita tabla.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type {
  ConductorPlanificado,
  FranjaLinea,
  OperativoPlanificado,
  Planificacion,
  TramoPlanificado,
  ZonalCorta,
} from "../interfaces/Planificacion.ts";
import { nombreTipoTransporte } from "./tipoTransporte.util.ts";

export const MINUTOS_LINEA = 1440;

/** «HH:MM» → minutos desde la medianoche. */
export const aMinutos = (hora: string): number => {
  const [h, m] = hora.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Minuto de una hora sobre la línea que empieza en `inicioJornada` (0..1439). */
export const minutoEnLinea = (hora: string, inicioJornada: string): number =>
  (aMinutos(hora) - aMinutos(inicioJornada) + MINUTOS_LINEA) % MINUTOS_LINEA;

/**
 * La hora del reloj («17H00») de un minuto de la línea (2026-10-06). Las franjas del servidor ya
 * vienen en minutos desde `inicioJornada`; para decirlas en palabras se suma el inicio, nunca se resta.
 */
export const horaDeMinuto = (minuto: number, inicioJornada: string): string => {
  const total = (((aMinutos(inicioJornada) + minuto) % MINUTOS_LINEA) + MINUTOS_LINEA) % MINUTOS_LINEA;
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}H${mm}`;
};

/** Franja de un tramo/operativo sobre la línea; si el fin no supera el inicio, cruza a mañana. */
export const franjaEnLinea = (
  horaInicio: string,
  horaFin: string,
  inicioJornada: string,
): FranjaLinea => {
  const inicio = minutoEnLinea(horaInicio, inicioJornada);
  let fin = minutoEnLinea(horaFin, inicioJornada);
  if (fin <= inicio) fin += MINUTOS_LINEA;
  return { inicio, fin };
};

/**
 * El tramo VISIBLE de la línea (2026-10-06), en minutos sobre la línea (0 = `inicioJornada`).
 * Antes se pintaban siempre las 24 h y un día de 08H00 a 18H00 ocupaba un tercio del ancho, con
 * scroll horizontal para ver vacío.
 */
export interface EjeLinea {
  desde: number;
  hasta: number;
}

/** Las 24 h completas: lo que se dibujaba antes y lo que se usa si no se pasa eje. */
export const EJE_COMPLETO: EjeLinea = { desde: 0, hasta: MINUTOS_LINEA };

/**
 * Eje de la línea: desde 1 h ANTES del primer tramo hasta 1 h DESPUÉS del último, como mínimo de
 * 06H00 a 24H00, redondeado a horas ENTERAS del reloj (así las marcas caen en la grilla) y sin
 * salirse de la jornada.
 */
export const ejeDeLinea = (
  franjas: FranjaLinea[],
  inicioJornada: string,
): EjeLinea => {
  const minimoDesde = minutoEnLinea("06:00", inicioJornada);
  const medianoche = minutoEnLinea("00:00", inicioJornada);
  const minimoHasta = medianoche === 0 ? MINUTOS_LINEA : medianoche;

  let desde = minimoDesde;
  let hasta = minimoHasta;
  if (franjas.length > 0) {
    desde = Math.min(desde, Math.min(...franjas.map((f) => f.inicio)) - 60);
    hasta = Math.max(hasta, Math.max(...franjas.map((f) => f.fin)) + 60);
  }

  // Desfase del minuto 0 de la línea respecto de la hora entera (0 si la jornada empieza en punto).
  const desfase = aMinutos(inicioJornada) % 60;
  desde = Math.floor((desde + desfase) / 60) * 60 - desfase;
  hasta = Math.ceil((hasta + desfase) / 60) * 60 - desfase;

  return {
    desde: Math.max(0, desde),
    hasta: Math.min(MINUTOS_LINEA, Math.max(hasta, desde + 60)),
  };
};

/** Porcentaje (0..100) de un minuto de la línea dentro del eje. */
export const porcentajeEnEje = (minuto: number, eje: EjeLinea = EJE_COMPLETO): number => {
  const ancho = eje.hasta - eje.desde;
  const recortado = Math.max(eje.desde, Math.min(minuto, eje.hasta));
  return ancho > 0 ? ((recortado - eje.desde) / ancho) * 100 : 0;
};

/** Posición CSS (en %) de una franja, recortada al eje visible (por omisión, la línea entera). */
export const posicion = (
  franja: FranjaLinea,
  eje: EjeLinea = EJE_COMPLETO,
): { left: string; width: string } => {
  const ancho = eje.hasta - eje.desde;
  const inicio = Math.max(eje.desde, Math.min(franja.inicio, eje.hasta));
  const fin = Math.max(inicio, Math.min(franja.fin, eje.hasta));
  return {
    left: `${((inicio - eje.desde) / ancho) * 100}%`,
    width: `${Math.max(((fin - inicio) / ancho) * 100, 0.4)}%`,
  };
};

/**
 * «05H00» … las marcas de la regla horaria, cada `cada` horas. Con `eje`, solo las que caen en
 * él, y `cada` se elige solo (1 h si el eje cabe en 12 h, 2 h si no) para no amontonarlas.
 */
export const marcasHorarias = (
  inicioJornada: string,
  cada = 3,
  eje?: EjeLinea,
): { minuto: number; texto: string }[] => {
  const marcas: { minuto: number; texto: string }[] = [];
  const paso = eje ? (eje.hasta - eje.desde <= 12 * 60 ? 1 : 2) : cada;
  const desde = eje ? eje.desde : 0;
  const hasta = eje ? eje.hasta : MINUTOS_LINEA;
  for (let m = desde; m <= hasta; m += paso * 60) {
    marcas.push({ minuto: m, texto: horaDeMinuto(m, inicioJornada) });
  }
  return marcas;
};

export const NOMBRE_TIPO_TRAMO: Record<TramoPlanificado["tipo"], string> = {
  DEJAR: "Dejar",
  RETIRAR: "Retirar",
  COMPLETO: "Completo",
  TAREA: "Tarea",
};

export const NOMBRE_TURNO: Record<NonNullable<ConductorPlanificado["turno"]>, string> = {
  DIA: "Día",
  NOCHE: "Noche",
  ECU_NOCHE: "ECU noche",
  LIBRE: "Libre",
  ADMINISTRATIVO: "Administrativo",
};

/** ¿Necesita transporte de la DAF? Propios medios no entra en la cuenta. */
const requiereTransporte = (operativo: OperativoPlanificado): boolean =>
  operativo.tipoTransporte !== "PROPIOS_MEDIOS" &&
  operativo.estadoTransporte !== "PROPIOS_MEDIOS";

/** Un operativo está cubierto si todos sus tramos tienen conductor (o, sin tramos, ya está asignado). */
export const estaCubierto = (
  operativo: OperativoPlanificado,
  tramos: readonly TramoPlanificado[],
): boolean => {
  const suyos = tramos.filter((t) => t.operativoId === operativo.id);
  if (suyos.length === 0) return operativo.estadoTransporte === "ASIGNADO";
  return suyos.every((t) => t.conductorId !== null);
};

/** ¿Este conductor trabaja hoy? Turno de trabajo, activado, o ya tiene tramos. Nunca si está ausente. */
export const esConductorActivo = (
  conductor: ConductorPlanificado,
  tramos: readonly TramoPlanificado[],
): boolean => {
  if (conductor.ausente) return false;
  if (conductor.activado) return true;
  if (tramos.some((t) => t.conductorId === conductor.id)) return true;
  return conductor.turno !== "LIBRE";
};

/** Libres del día: turno LIBRE, sin activar y sin ausencia (se pueden activar con horas extra). */
export const esLibreDelDia = (
  conductor: ConductorPlanificado,
  tramos: readonly TramoPlanificado[],
): boolean =>
  !conductor.ausente &&
  !conductor.activado &&
  conductor.turno === "LIBRE" &&
  !tramos.some((t) => t.conductorId === conductor.id);

export interface Kpis {
  cubiertos: number;
  total: number;
  conductoresEnUso: number;
  libresActivados: number;
  vehiculosHabiles: number;
  flota: number;
  enTaller: number;
  avisos: number;
  /** Cuántos de los que piden transporte piden vehículo EXCLUSIVO (macrooperativo, 2026-10-07). */
  exclusivos: number;
}

/** Los cuatro KPIs de la cabecera. `avisos` = conflictos visibles en la línea (traslados, cruces). */
export const calcularKpis = (
  plan: Planificacion,
  avisos: number,
): Kpis => {
  const conTransporte = plan.operativos.filter(requiereTransporte);
  const enUso = new Set(
    plan.tramos
      .filter((t) => t.conductorId !== null)
      .map((t) => t.conductorId as number),
  );
  const enTaller = plan.vehiculos.filter((v) => v.enTaller).length;
  return {
    cubiertos: conTransporte.filter((o) => estaCubierto(o, plan.tramos)).length,
    total: conTransporte.length,
    conductoresEnUso: enUso.size,
    libresActivados: plan.conductores.filter((c) => c.activado).length,
    vehiculosHabiles: plan.vehiculos.length - enTaller,
    flota: plan.vehiculos.length,
    enTaller,
    avisos,
    exclusivos: conTransporte.filter((o) => o.esMacrooperativo).length,
  };
};

/** «X de Y operativos piden vehículo exclusivo», para detectar abuso de la casilla (2026-10-07). */
export const textoExclusivos = (kpis: Pick<Kpis, "exclusivos" | "total">): string =>
  `${kpis.exclusivos} de ${kpis.total} operativos piden vehículo exclusivo`;

/** Los ids de los operativos que piden vehículo exclusivo. */
export const operativosExclusivos = (plan: Planificacion): Set<number> =>
  new Set(plan.operativos.filter((o) => o.esMacrooperativo).map((o) => o.id));

/** Un elemento del panel «Por cubrir». */
export interface ItemPorCubrir {
  clave: string;
  operativoIds: number[];
  tramoIds: number[];
  tareaId?: number;
  identificadores: string[];
  horario: string;
  tipo: string;
  funcionarios: string[];
  departamento: string;
  enCadena: boolean;
  zonal: string;
  inicio: number;
  /** Macrooperativo (2026-10-07): pide vehículo exclusivo; es prioritario. */
  exclusivo: boolean;
  /** ALV-07 (2026-10-07): el registro cambió el tipo y la asignación se liberó. */
  liberado: boolean;
}

const SIN_ZONAL = "Sin zonal";

/**
 * Lo que falta cubrir, por zonal: cada BLOQUE (cadena de un funcionario o un operativo suelto)
 * con algún tramo sin conductor, y cada TAREA de taller sin conductor. Ordenado por hora.
 */
export const porCubrir = (plan: Planificacion): Map<string, ItemPorCubrir[]> => {
  const porId = new Map(plan.operativos.map((o) => [o.id, o]));
  const vistos = new Set<number>();
  const grupos: number[][] = [];
  for (const bloque of plan.bloques) {
    grupos.push(bloque.operativoIds);
    bloque.operativoIds.forEach((id) => vistos.add(id));
  }
  for (const operativo of plan.operativos) {
    if (!vistos.has(operativo.id)) grupos.push([operativo.id]);
  }

  const items: ItemPorCubrir[] = [];
  for (const ids of grupos) {
    const operativos = ids
      .map((id) => porId.get(id))
      .filter((o): o is OperativoPlanificado => o !== undefined)
      .filter(requiereTransporte);
    if (operativos.length === 0) continue;
    const pendientes = operativos.filter((o) => !estaCubierto(o, plan.tramos));
    if (pendientes.length === 0) continue;
    const tramoIds = plan.tramos
      .filter(
        (t) =>
          t.operativoId !== null &&
          ids.includes(t.operativoId) &&
          t.conductorId === null,
      )
      .map((t) => t.id);
    const franjas = operativos.map((o) =>
      franjaEnLinea(o.horaInicio, o.horaFin, plan.inicioJornada),
    );
    const primero = operativos[0];
    const ultimo = operativos[operativos.length - 1];
    items.push({
      clave: `b-${ids.join("-")}`,
      operativoIds: operativos.map((o) => o.id),
      tramoIds,
      identificadores: operativos.map((o) => o.identificador),
      horario: `${primero.horaInicio} – ${ultimo.horaFin}`,
      tipo: nombreTipoTransporte(primero.tipoTransporte),
      funcionarios: [
        ...new Set(operativos.flatMap((o) => o.funcionarios.map((f) => f.nombre))),
      ],
      departamento: primero.departamento,
      enCadena: operativos.length > 1,
      zonal: primero.zonal?.nombre ?? SIN_ZONAL,
      inicio: Math.min(...franjas.map((f) => f.inicio)),
      exclusivo: operativos.some((o) => o.esMacrooperativo),
      liberado: operativos.some((o) => o.transporteLiberado === true),
    });
  }

  for (const tarea of plan.tramos.filter(
    (t) => t.tipo === "TAREA" && t.conductorId === null,
  )) {
    items.push({
      clave: `t-${tarea.id}`,
      operativoIds: [],
      tramoIds: [tarea.id],
      tareaId: tarea.id,
      identificadores: [tarea.descripcion ?? "Llevar a taller"],
      horario: `${tarea.horaInicio} – ${tarea.horaFin}`,
      tipo: "Tarea de taller",
      funcionarios: [],
      departamento: "DAF",
      enCadena: false,
      zonal: tarea.zonalDestino?.nombre ?? "Taller",
      inicio: minutoEnLinea(tarea.horaInicio, plan.inicioJornada),
      exclusivo: false,
      liberado: false,
    });
  }

  const grupos2 = new Map<string, ItemPorCubrir[]>();
  // Por hora; los que piden vehículo EXCLUSIVO van al final de su zonal, marcados como
  // prioritarios (2026-10-07): el optimizador los cubre antes que al resto cuando compiten.
  const orden = (a: ItemPorCubrir, b: ItemPorCubrir) =>
    Number(a.exclusivo) - Number(b.exclusivo) || a.inicio - b.inicio;
  for (const item of items.sort(orden)) {
    const lista = grupos2.get(item.zonal) ?? [];
    lista.push(item);
    grupos2.set(item.zonal, lista);
  }
  return new Map(
    [...grupos2.entries()].sort(([a], [b]) => a.localeCompare(b)),
  );
};

/** La tabla de traslados tal como la entrega `/administracion/traslados`. */
export interface TablaTraslados {
  pares: { zonalOrigenId: number; zonalDestinoId: number; minutos: number }[];
  reglaGeneral: { mismaZona: number; mismoSector: number; otroSector: number };
}

/** Minutos de traslado entre dos zonales: par explícito > misma zona > mismo sector > otro sector. */
export const minutosTraslado = (
  origen: ZonalCorta | null,
  destino: ZonalCorta | null,
  tabla: TablaTraslados | null,
): number | null => {
  if (!tabla || !origen || !destino) return null;
  const par = tabla.pares.find(
    (p) => p.zonalOrigenId === origen.id && p.zonalDestinoId === destino.id,
  );
  if (par) return par.minutos;
  if (origen.id === destino.id) return tabla.reglaGeneral.mismaZona;
  if (origen.sector && origen.sector === destino.sector)
    return tabla.reglaGeneral.mismoSector;
  return tabla.reglaGeneral.otroSector;
};

export interface SegmentoTraslado {
  desde: number;
  hasta: number;
  hueco: number;
  requerido: number | null;
  noLlega: boolean;
}

/**
 * Los traslados entre tramos SEGUIDOS de un conductor: el hueco entre el fin de uno y el inicio del
 * siguiente. «No llega» si se cruzan, o si el hueco es menor que el traslado de la tabla.
 */
export const trasladosDe = (
  tramos: readonly TramoPlanificado[],
  inicioJornada: string,
  tabla: TablaTraslados | null,
): SegmentoTraslado[] => {
  const ordenados = [...tramos]
    .map((t) => ({ t, f: franjaEnLinea(t.horaInicio, t.horaFin, inicioJornada) }))
    .sort((a, b) => a.f.inicio - b.f.inicio);
  const segmentos: SegmentoTraslado[] = [];
  for (let i = 1; i < ordenados.length; i += 1) {
    const anterior = ordenados[i - 1];
    const siguiente = ordenados[i];
    const hueco = siguiente.f.inicio - anterior.f.fin;
    const requerido = minutosTraslado(
      anterior.t.zonalDestino ?? anterior.t.zonalOrigen,
      siguiente.t.zonalOrigen,
      tabla,
    );
    segmentos.push({
      desde: anterior.f.fin,
      hasta: Math.max(siguiente.f.inicio, anterior.f.fin),
      hueco,
      requerido,
      noLlega: hueco < 0 || (requerido !== null && hueco < requerido),
    });
  }
  return segmentos;
};
