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
  HabilitacionDaf,
  OperativoJornada,
  Paso,
  Requisito,
  ResumenJornadaDaf,
  SugerenciaGuarda,
  VehiculoDelDia,
  VehiculoParaElBloque,
} from "../interfaces/JornadaDaf.ts";
import { descripcionVisible } from "./flota.util.ts";
import { formatHora12 } from "./horario.util.ts";
import { franjaEnLinea, horaDeMinuto, NOMBRE_TURNO } from "./lineaTiempo.util.ts";
import { textoDuracion } from "./registroConfigurable.util.ts";
import { nombrePropio, normalizar } from "./texto.util.ts";
import { rachasSinLibre } from "./turnosConductores.util.ts";
import type { CeldaCobertura } from "../interfaces/Cobertura.ts";
import { minutosEnZona } from "./ventanaCarga.util.ts";
import { formatHoraOperativo, formatHorarioOperativo } from "../utils/horarioOperativo.util.ts";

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
    `termina ${formatHoraOperativo(horaFin)}${lugar ? ` en ${lugar}` : ""}`,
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
    return `ocupada por ${quien} ${formatHorarioOperativo(vehiculo.ocupadaPor.horaInicio, vehiculo.ocupadaPor.horaFin)}`;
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

/*
 * CONDUCTOR DEL DÍA (2026-12-02, plan `PLAN-vehiculos-hoy-conductor.md`). El vehículo habitual solo
 * sugiere; quién conduce cada vehículo se elige por día entre los conductores con turno (D, N, E o A,
 * la regla única de oferta) que no están ausentes. Espejo de `conductor-del-dia.ts` del servidor.
 */
const TURNOS_CON_SERVICIO = new Set(["DIA", "NOCHE", "ECU_NOCHE", "ADMINISTRATIVO"]);

/** Los conductores que pueden conducir ese día, en el orden del servidor. */
export const conductoresConTurno = (conductores: readonly ConductorJornada[]): ConductorJornada[] =>
  conductores.filter((c) => !c.ausente && c.turno !== null && TURNOS_CON_SERVICIO.has(c.turno));

/*
 * «VEHÍCULOS DE HOY» POR CONDUCTOR (2026-12-03, plan `PLAN-vehiculos-hoy-rotacion.md`, prototipo
 * `Prototipo_Vehiculos_Hoy_Final.html`; reemplaza el borrador por vehículo del 2026-11-26 y el
 * conductor del día por vehículo del 2026-12-02). Los vehículos rotan: cada conductor con turno lleva
 * su habitual si está disponible esa jornada; si no tiene o está en taller, el disponible menos usado
 * de los 7 días anteriores que nadie lleve. El taller es UNO, el de Flota (`enTaller`, `parada`): aquí
 * solo se lee. Los vehículos sin conductor no salen y quedan en su garaje: no son error.
 */

/** Conductor → vehículo que lleva ese día (`null` = todavía sin vehículo). */
export type AsignacionDelDia = ReadonlyMap<number, number | null>;

/** ¿El vehículo puede salir esa jornada? En taller (periodo de Flota) no. */
export const vehiculoDisponible = (vehiculo: VehiculoDelDia): boolean => !vehiculo.enTaller;

/** Vehículo → conductor que lo lleva en la asignación. */
export const quienLleva = (asignacion: AsignacionDelDia): Map<number, number> => {
  const resultado = new Map<number, number>();
  for (const [conductorId, vehiculoId] of asignacion) {
    if (vehiculoId !== null) resultado.set(vehiculoId, conductorId);
  }
  return resultado;
};

/** El habitual de la ficha del conductor, si es un vehículo activo de la lista. */
export const habitualDe = (
  conductor: Pick<ConductorJornada, "vehiculoHabitualId">,
  lista: readonly VehiculoDelDia[],
): VehiculoDelDia | null => lista.find((v) => v.id === conductor.vehiculoHabitualId) ?? null;

const porUso = (a: VehiculoDelDia, b: VehiculoDelDia): number =>
  (a.usoSemana ?? 0) - (b.usoSemana ?? 0) || a.placa.localeCompare(b.placa, "es");

/** El disponible menos usado que nadie lleva (sin `excluir`), o `null` si no queda ninguno. */
export const menosUsadoLibre = (
  lista: readonly VehiculoDelDia[],
  ocupados: ReadonlySet<number>,
  excluir?: number,
): VehiculoDelDia | null =>
  lista.filter((v) => vehiculoDisponible(v) && !ocupados.has(v.id) && v.id !== excluir).sort(porUso)[0] ?? null;

/**
 * «Proponer rotación»: primero cada habitual disponible va con su conductor; después, a los demás,
 * el disponible menos usado, sin repetir vehículos.
 */
export const proponerRotacion = (
  conductores: readonly ConductorJornada[],
  lista: readonly VehiculoDelDia[],
  fijos: AsignacionDelDia = new Map(),
): Map<number, number | null> => {
  const asignacion = new Map<number, number | null>();
  const ocupados = new Set<number>();
  for (const conductor of conductores) {
    const fijo = fijos.get(conductor.id);
    const vehiculo = fijo !== undefined && fijo !== null ? lista.find((v) => v.id === fijo) : undefined;
    if (vehiculo && vehiculoDisponible(vehiculo) && !ocupados.has(vehiculo.id)) {
      asignacion.set(conductor.id, vehiculo.id);
      ocupados.add(vehiculo.id);
    }
  }
  for (const conductor of conductores) {
    if (asignacion.has(conductor.id)) continue;
    const habitual = habitualDe(conductor, lista);
    if (habitual && vehiculoDisponible(habitual) && !ocupados.has(habitual.id)) {
      asignacion.set(conductor.id, habitual.id);
      ocupados.add(habitual.id);
    }
  }
  for (const conductor of conductores) {
    if (asignacion.has(conductor.id)) continue;
    const libre = menosUsadoLibre(lista, ocupados);
    asignacion.set(conductor.id, libre?.id ?? null);
    if (libre) ocupados.add(libre.id);
  }
  return asignacion;
};

/** Al abrir: lo ya confirmado (pares del día que siguen valiendo) y la rotación para el resto. */
export const asignacionInicial = (
  conductores: readonly ConductorJornada[],
  lista: readonly VehiculoDelDia[],
): Map<number, number | null> => {
  const confirmados = new Map<number, number | null>();
  for (const vehiculo of lista) {
    const delDia = vehiculo.conductorDelDia?.id;
    if (delDia !== undefined) confirmados.set(delDia, vehiculo.id);
  }
  return proponerRotacion(conductores, lista, confirmados);
};

/** La asignación con ese vehículo para el conductor (`null` lo quita). */
export const conVehiculo = (
  asignacion: AsignacionDelDia,
  conductorId: number,
  vehiculoId: number | null,
): Map<number, number | null> => new Map(asignacion).set(conductorId, vehiculoId);

/** Lo que dice el selector debajo, según el vehículo elegido. */
export type NotaSelector =
  | { tipo: "habitual"; texto: string }
  | { tipo: "rotacion"; texto: string }
  | { tipo: "sin"; texto: string };

export const notaDelSelector = (
  conductor: Pick<ConductorJornada, "vehiculoHabitualId">,
  vehiculoId: number | null,
  lista: readonly VehiculoDelDia[],
): NotaSelector => {
  if (vehiculoId === null) return { tipo: "sin", texto: "Sin vehículo: elija uno disponible" };
  const habitual = habitualDe(conductor, lista);
  if (habitual && habitual.id === vehiculoId) return { tipo: "habitual", texto: "Su vehículo habitual" };
  if (habitual && habitual.enTaller)
    return { tipo: "rotacion", texto: `Rotación · su habitual ${habitual.placa} está en taller` };
  return { tipo: "rotacion", texto: "Rotación" };
};

/** Una opción del selector de vehículo, con su motivo si no se puede elegir. */
export interface OpcionVehiculo {
  vehiculo: VehiculoDelDia;
  /** `null` = se puede elegir. */
  motivo: string | null;
  habitual: boolean;
  elegido: boolean;
}

/** La placa sin guion, espacios ni mayúsculas: «pma 7056» encuentra «PMA-7056». */
const placaComparable = (texto: string): string => texto.replace(/[\s-]/g, "").toUpperCase();

/**
 * Las opciones del selector de un conductor: primero las que se pueden elegir y, entre ellas, la menos
 * usada; en taller o ya asignadas a otro, apagadas con el motivo («En taller», «Lo lleva X»).
 */
export const opcionesDeVehiculo = (
  conductor: Pick<ConductorJornada, "id" | "vehiculoHabitualId">,
  lista: readonly VehiculoDelDia[],
  asignacion: AsignacionDelDia,
  nombreDe: ReadonlyMap<number, string>,
  busqueda = "",
): OpcionVehiculo[] => {
  const lleva = quienLleva(asignacion);
  const texto = placaComparable(busqueda.trim());
  const elegido = asignacion.get(conductor.id) ?? null;
  return lista
    .filter((v) => !texto || placaComparable(v.placa).includes(texto))
    .map((vehiculo) => {
      const otro = lleva.get(vehiculo.id);
      const motivo = vehiculo.enTaller
        ? "En taller"
        : otro !== undefined && otro !== conductor.id
          ? `Lo lleva ${nombrePropio(nombreDe.get(otro) ?? "otro conductor")}`
          : null;
      return {
        vehiculo,
        motivo,
        habitual: vehiculo.id === conductor.vehiculoHabitualId,
        elegido: vehiculo.id === elegido,
      };
    })
    .sort((a, b) => Number(a.motivo !== null) - Number(b.motivo !== null) || porUso(a.vehiculo, b.vehiculo));
};

/** «usado 2 veces esta semana» / «sin uso esta semana». */
export const textoUsoSemana = (uso: number | undefined): string =>
  !uso ? "sin uso esta semana" : `usado ${uso} ${uso === 1 ? "vez" : "veces"} esta semana`;

/** Los conductores con turno que aún no tienen vehículo: con alguno, no se confirma. */
export const conductoresSinVehiculo = (
  conductores: readonly ConductorJornada[],
  asignacion: AsignacionDelDia,
): ConductorJornada[] => conductores.filter((c) => (asignacion.get(c.id) ?? null) === null);

/** Salen · Quedan en garaje · En taller, sobre la flota activa. */
export const contadoresFlota = (lista: readonly VehiculoDelDia[], asignacion: AsignacionDelDia) => {
  const lleva = quienLleva(asignacion);
  const salen = lista.filter((v) => vehiculoDisponible(v) && lleva.has(v.id)).length;
  const taller = lista.filter((v) => !vehiculoDisponible(v)).length;
  return { salen, garaje: lista.length - salen - taller, taller };
};

/** Los pares y los que salen, para el `PUT`: solo los vehículos disponibles con conductor. */
export const envioDeAsignacion = (
  lista: readonly VehiculoDelDia[],
  asignacion: AsignacionDelDia,
): { saleIds: number[]; pares: { vehiculoId: number; conductorId: number }[] } => {
  const disponibles = new Set(lista.filter(vehiculoDisponible).map((v) => v.id));
  const pares = [...quienLleva(asignacion)]
    .filter(([vehiculoId]) => disponibles.has(vehiculoId))
    .map(([vehiculoId, conductorId]) => ({ vehiculoId, conductorId }));
  return { saleIds: pares.map((p) => p.vehiculoId), pares };
};

/**
 * El vehículo pasa a taller: si lo llevaba alguien, se le da el siguiente disponible menos usado
 * (o se queda sin vehículo). Devuelve a quién y con qué se reasignó, para el aviso.
 */
export const reasignarPorTaller = (
  asignacion: AsignacionDelDia,
  vehiculoId: number,
  lista: readonly VehiculoDelDia[],
): { asignacion: Map<number, number | null>; conductorId: number | null; nuevo: VehiculoDelDia | null } => {
  const conductorId = quienLleva(asignacion).get(vehiculoId) ?? null;
  if (conductorId === null) return { asignacion: new Map(asignacion), conductorId: null, nuevo: null };
  const ocupados = new Set(quienLleva(asignacion).keys());
  const nuevo = menosUsadoLibre(lista, ocupados, vehiculoId);
  return { asignacion: conVehiculo(asignacion, conductorId, nuevo?.id ?? null), conductorId, nuevo };
};

/** «PMA-3370 a taller: Kevin Escaleras pasa a PMA-7895» (o «queda sin vehículo»). */
export const textoReasignacion = (placa: string, conductor: string | null, nuevo: VehiculoDelDia | null): string =>
  conductor === null
    ? `${placa} en taller · guardado en Flota`
    : `${placa} a taller: ${nombrePropio(conductor)} ${nuevo ? `pasa a ${nuevo.placa}` : "queda sin vehículo"}`;

/** «jue 03/12»: la fecha corta del taller. */
export const diaCorto = (fecha: string): string => {
  const dia = new Date(`${fecha}T12:00:00Z`);
  const semana = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"][dia.getUTCDay()];
  return `${semana} ${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
};

/**
 * Sin cuadro no hay vehículos que confirmar (2026-12-03): el servidor responde 404 si la jornada no
 * tiene cuadro diario. El resumen ya lo dice en el requisito «CUADRO» con el título que redacta
 * `armarRequisitos` (backend, `politicas/jornada-daf.ts`); aquí se lee para apagar «Confirmar».
 */
export const TITULO_SIN_CUADRO = "No hay cuadro para esta fecha";

/** Por qué no se puede confirmar sin cuadro abierto, o `null` si la jornada ya tiene cuadro. */
export const motivoSinCuadro = (requisitos: readonly Requisito[], fecha: string): string | null =>
  requisitos.some((r) => r.clave === "CUADRO" && r.titulo === TITULO_SIN_CUADRO)
    ? `Aún no hay cuadro abierto para el ${fecha.slice(8, 10)}/${fecha.slice(5, 7)}: lo abre el primer registro de un departamento.`
    : null;

/** Lo que dice la fila del vehículo en «Estado de la flota». */
export const estadoEnFlota = (
  vehiculo: VehiculoDelDia,
  conductor: string | null,
): { tipo: "sale" | "garaje" | "taller"; texto: string } => {
  if (vehiculo.enTaller) {
    const hasta = vehiculo.parada ? ` hasta ${diaCorto(vehiculo.parada.hasta)}` : "";
    const motivo = vehiculo.parada?.motivo ? ` · ${vehiculo.parada.motivo}` : "";
    return { tipo: "taller", texto: `En taller${hasta}${motivo}` };
  }
  if (conductor !== null) return { tipo: "sale", texto: `Sale · ${nombrePropio(conductor)}` };
  return { tipo: "garaje", texto: `No sale · queda en ${vehiculo.garaje ?? "su garaje"}` };
};

/** «N salen · N en taller»: la fila del paso 1. */
export const resumenDeVehiculos = (lista: readonly VehiculoDelDia[], asignacion: AsignacionDelDia): string => {
  const { salen, taller } = contadoresFlota(lista, asignacion);
  return `${salen} ${salen === 1 ? "sale" : "salen"} · ${taller} en taller`;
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

/**
 * Flujo secuencial (2026-12-11): por qué la DAF todavía no asigna, o `null` si ya puede. «Esperando
 * el cierre del registro de operativos y la aprobación de DMIP · Unidad de Operativos».
 */
export function motivoEsperaDaf(habilitacion: HabilitacionDaf | undefined): string | null {
  if (!habilitacion || habilitacion.habilitado) return null;
  const partes: string[] = [];
  if (habilitacion.registroAbierto) partes.push("el cierre del registro de operativos");
  const deps = habilitacion.departamentosPendientes;
  if (deps.length > 0) {
    const lista =
      deps.length === 1 ? deps[0] : `${deps.slice(0, -1).join(", ")} y ${deps[deps.length - 1]}`;
    partes.push(`la aprobación de ${lista}`);
  }
  return partes.length > 0 ? `Esperando ${partes.join(" y ")}` : "Esperando que se aprueben los operativos";
}

/** Lo que dice el paso 4 sobre «Finalizar transporte» (flujo secuencial, 2026-12-11). */
export type EstadoFinalizar = {
  /** Los operativos que siguen sin conductor o sin placa y no están marcados «Sin cubrir». */
  faltan: OperativoJornada[];
  sinCubrir: number;
  /** Por qué no se puede finalizar todavía, o `null` si se puede. */
  motivo: string | null;
};

/**
 * Espejo del 409 `TRANSPORTE_PENDIENTE` del servidor: se finaliza con todo cargado, salvo lo marcado
 * «Sin cubrir» con su motivo, y cuando la DAF ya puede asignar. El servidor sigue decidiendo.
 */
export function estadoFinalizar(resumen: ResumenJornadaDaf): EstadoFinalizar {
  const faltan = resumen.operativos.filter(
    (o) => !o.sinCubrir && (o.conductores.length === 0 || o.placas.length === 0),
  );
  const sinCubrir = resumen.operativos.filter((o) => o.sinCubrir).length;
  const espera = motivoEsperaDaf(resumen.habilitacion);
  const motivo =
    espera ??
    (faltan.length > 0
      ? faltan.length === 1
        ? "Falta 1 operativo sin conductor o vehículo"
        : `Faltan ${faltan.length} operativos sin conductor o vehículo`
      : null);
  return { faltan, sinCubrir, motivo };
}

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
        : formatHorarioOperativo(operativo.horaInicio, operativo.horaFin);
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
  formatHorarioOperativo(horaDeMinuto(franja.inicio, inicioJornada), horaDeMinuto(franja.fin, inicioJornada));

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
      motivo: `Ocupado con ${nombre} (${formatHorarioOperativo(choque.horaInicio, choque.horaFin)})`,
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
