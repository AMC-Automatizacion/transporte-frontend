/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cuadro diario
 * Archivo: jornada.util.ts
 * Responsabilidad: Proponer qué jornada se está armando cuando nadie ha elegido una.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA JORNADA QUE SE ARMA HOY ES LA DE MAÑANA.
 *
 * El cuadro es el compilado de los operativos que la AMC ejecutará **al día siguiente**:
 * el administrador abre el cuadro del día siguiente y los tres departamentos lo cargan
 * esa misma tarde, hasta las 15H00. La DAF asigna transporte a continuación, sobre ese
 * mismo cuadro. Fuentes: `CLAUDE.md` §1 del backend, `docs/final/02_Manual_Operativo.md`
 * §1 y FASE2 §5.
 *
 * El modelo lo confirma: `t_operativo` **no tiene fecha propia**, cuelga de `cuad_id`.
 * La fecha del cuadro ES el día en que el operativo se ejecuta, no el día en que se
 * capturó. Proponer hoy pedía una jornada que nadie abre.
 *
 * ES UN VALOR POR DEFECTO, NO UNA IMPOSICIÓN, y por eso las pantallas dejan cambiarlo.
 * Qué jornada corresponde la víspera de un sábado o de un feriado **no está definido**:
 * el calendario laboral de la AMC no consta en ninguna fuente. Adelantar al lunes por
 * nuestra cuenta sería inventar una regla; proponer mañana y dejar elegir, no.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { AreaPersonal } from "../interfaces/Formulario.ts";
import type { FilaJornada } from "../interfaces/Jornada.ts";
import { DatetimeUtil } from "./datetime.util.ts";
import { formatHora12 } from "./horario.util.ts";
import { textoDuracion } from "./registroConfigurable.util.ts";

/**
 * EL AVISO «N OPERATIVOS ESPERAN PERSONAL», CONTADO UNA VEZ POR REGISTRO (2026-10-22).
 *
 * Una patrulla partida por persona (IGNECU, ITNECU, INECU) es UN registro con varios códigos, y
 * la tabla la pinta como una sola. Contar cada código hacía que una patrulla a la que le falta
 * Instrucción se anunciara como tres. Las áreas llegan calculadas del servidor
 * (`areasPendientesDelRol`): aquí solo se cuentan los registros distintos y se juntan.
 */
export const esperaDeLaJornada = (
  filas: readonly Pick<FilaJornada, "grupoRegistro" | "areasPendientesDelRol">[],
): { operativos: number; areas: AreaPersonal[] } => {
  const pendientes = filas.filter((fila) => fila.areasPendientesDelRol.length > 0);
  const registros = new Set(
    pendientes.map((fila) => fila.grupoRegistro),
  );
  return {
    operativos: registros.size,
    areas: [...new Set(pendientes.flatMap((fila) => fila.areasPendientesDelRol))],
  };
};

/**
 * La fecha de la jornada que se propone al abrir una pantalla de captura, `AAAA-MM-DD`.
 *
 * SE CALCULA EN HORA LOCAL, y es deliberado. `setDate` sobre una copia resuelve el fin
 * de mes y el fin de año sin aritmética propia, y `DatetimeUtil.formatDate` formatea en
 * el huso del navegador: con `toISOString()` la fecha saltaría un día a partir de las
 * 19H00 en Quito —UTC−5— y el operativo entraría en el cuadro equivocado.
 */
export const fechaDeJornadaPorDefecto = (hoy: Date = new Date()): string => {
  const jornada = new Date(hoy);
  jornada.setDate(jornada.getDate() + 1);

  return DatetimeUtil.formatDate(jornada);
};

/** Hoy, `AAAA-MM-DD`, en hora local. Mismo criterio que la función anterior. */
export const fechaDeHoy = (ahora: Date = new Date()): string =>
  DatetimeUtil.formatDate(ahora);

/**
 * Si esa jornada se abrirá sola al registrar el primer operativo.
 *
 * REGLA DEL 2026-08-11. El servidor abre la jornada al registrar, salvo que la fecha ya
 * haya pasado. La pantalla necesita saberlo **antes** de guardar: hasta esta fecha una
 * jornada inexistente deshabilitaba el formulario, de modo que el registro que iba a
 * abrirla no se podía llegar a hacer. La comprobación se repite aquí porque es la que
 * decide si los campos se habilitan; la que manda sigue siendo la del servidor.
 *
 * Se comparan cadenas `AAAA-MM-DD`, donde el orden alfabético es el cronológico.
 */
export const laJornadaSeAbriraSola = (
  fecha: string,
  hoy: string = fechaDeHoy(),
): boolean => fecha >= hoy;

/** «AAAA-MM-DD» bien formada (regla 12: la fecha de calendario viaja como texto). 2026-10-06. */
export const esFechaDeCalendario = (valor: string | null | undefined): valor is string =>
  typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor);

/**
 * «2026-10-07» + 7 → «2026-10-14». En UTC a propósito: la fecha de calendario no tiene huso y
 * así no se desplaza un día en Quito (regla 12). 2026-10-06.
 */
export const sumarDias = (fecha: string, dias: number): string => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia + dias)).toISOString().slice(0, 10);
};

/* ═══════════════════════════════════════════════════════════════════════════════
 * LA FRANJA DE LA JORNADA DEL REGISTRO (2026-12-01, planes
 * `transporte-backend/docs/PLAN-registro-franja-jornada.md` y `PLAN-ventana-por-jornada.md`).
 * Redactan lo que el servidor ya decidió: si el registro de ESA fecha está abierto lo dice
 * `GET /ventanas/jornada` (la fecha D cierra el día D − 1 a la hora del departamento). Aquí no
 * se calcula ningún cierre.
 * ═══════════════════════════════════════════════════════════════════════════════ */

/** Días de `hoy` a `fecha` (mañana = 1, ayer = −1), contados en UTC (regla 12). */
export const diasDesdeHoy = (fecha: string, hoy: string = fechaDeHoy()): number => {
  const enDias = (valor: string) => {
    const [anio, mes, dia] = valor.split("-").map(Number);
    return Date.UTC(anio, mes - 1, dia) / 86_400_000;
  };
  return Math.round(enDias(fecha) - enDias(hoy));
};

/**
 * El tono de la franja: mañana abierta es lo normal (verde); una fecha posterior abierta,
 * anticipada (naranja); una fecha CERRADA, roja (`pasada`).
 */
export type TonoJornada = "manana" | "posterior" | "pasada";

export type EstadoDeJornada = { tono: TonoJornada; dias: number; distintivo: string };

/** «Mañana», «En 3 días», «Hoy», «Ayer» o «Hace 4 días». */
const distintivoRelativo = (dias: number): string => {
  if (dias === 1) return "Mañana";
  if (dias > 1) return `En ${dias} días`;
  return dias === 0 ? "Hoy" : dias === -1 ? "Ayer" : `Hace ${-dias} días`;
};

/**
 * El distintivo y el tono de la franja. `abierta` es lo que respondió el servidor para esa fecha;
 * `null` mientras no se sabe, y entonces se supone lo habitual: abierta desde mañana.
 */
export const estadoDeJornada = (
  fecha: string,
  hoy: string = fechaDeHoy(),
  abierta: boolean | null = null,
): EstadoDeJornada => {
  const dias = diasDesdeHoy(fecha, hoy);
  const distintivo = distintivoRelativo(dias);
  if (!(abierta ?? dias >= 1)) return { tono: "pasada", dias, distintivo };
  return { tono: dias === 1 ? "manana" : "posterior", dias, distintivo };
};

const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** «2026-12-02» → «miércoles 2». */
export const diaDeSemanaYNumero = (fecha: string): string => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return `${DIAS_SEMANA[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()]} ${dia}`;
};

/** La línea de la franja roja: «El registro para esta jornada cerró el 1 de diciembre a la 1:46 PM.» */
export const lineaDeJornadaCerrada = (fechaCierre: string | null, horaCierre: string | null): string =>
  fechaCierre && horaCierre
    ? `El registro para esta jornada cerró el ${diaYMes(fechaCierre)} a la ${formatHora12(horaCierre)}.`
    : "El registro para esta jornada ya cerró.";

/**
 * El texto del chip de cierre del formulario, para la fecha elegida: «Cerrado», «Cierra hoy
 * 1:46 PM · quedan 3 h 46 min» o «Cierra el martes 1 a la 1:46 PM». `null` si el departamento
 * no tiene hora de cierre.
 */
export const textoChipDeJornada = (jornada: {
  abierta: boolean;
  fechaCierre: string | null;
  horaCierre: string | null;
  hoy: string;
  minutosRestantes: number | null;
}): string | null => {
  if (!jornada.abierta) return "Cerrado";
  if (!jornada.fechaCierre || !jornada.horaCierre) return null;
  const hora = formatHora12(jornada.horaCierre);
  if (jornada.fechaCierre === jornada.hoy) {
    return jornada.minutosRestantes === null
      ? `Cierra hoy ${hora}`
      : `Cierra hoy ${hora} · quedan ${textoDuracion(jornada.minutosRestantes)}`;
  }
  return `Cierra el ${diaDeSemanaYNumero(jornada.fechaCierre)} a la ${hora}`;
};

/** La línea bajo la fecha cuando el bloqueo no tiene nada que decir. */
export const LINEA_DE_JORNADA: Record<Exclude<TonoJornada, "pasada">, string> = {
  manana: "Planificación de mañana: es la fecha normal de registro.",
  posterior: "Planificación anticipada: no es la jornada de mañana.",
};

/** «2026-12-02» → «02/12/2026». */
export const fechaNumerica = (fecha: string): string => fecha.split("-").reverse().join("/");

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** «2026-12-02» → «2 de diciembre». */
export const diaYMes = (fecha: string): string => {
  const [, mes, dia] = fecha.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]}`;
};

/**
 * El identificador partido para resaltar su fecha: «OCF-001-02-DIC-2026» →
 * `{ antes: "OCF-001-", fecha: "02-DIC-2026", despues: "" }`. Sin fecha reconocible, todo en `antes`.
 */
export const partesDelIdentificador = (
  identificador: string,
): { antes: string; fecha: string; despues: string } => {
  const coincidencia = /\d{2}-[A-Z]{3}-\d{4}/.exec(identificador);
  if (!coincidencia) return { antes: identificador, fecha: "", despues: "" };
  return {
    antes: identificador.slice(0, coincidencia.index),
    fecha: coincidencia[0],
    despues: identificador.slice(coincidencia.index + coincidencia[0].length),
  };
};
