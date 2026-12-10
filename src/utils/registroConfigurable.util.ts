/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: registroConfigurable.util.ts
 * Responsabilidad: Las reglas puras del registro horizontal: franja nocturna, transportes que no se
 *   pueden elegir, insignias del formulario, estado de los cuatro pasos, chip de cierre, cargo y
 *   horario por persona (excepciones y validación del popover).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan: `transporte-backend/docs/PLAN-registro-formulario-configurable.md`. TODO SALE DE LA MATRIZ
 * (`catalogos.configuracion`): ninguna regla pregunta por el número del formulario.
 */

import type { ConfiguracionDelRegistro } from "../interfaces/Formulario.ts";
import type { TipoTransporte } from "../interfaces/Operativo.ts";
import { esHoraValida, formatHora12, seCruzan } from "./horario.util.ts";
import type { HorarioDelOperativo } from "./personal.util.ts";

/** Los cuatro pasos que cuentan para registrar, en el orden en que se recorren. */
export type PasoRegistro = "horario" | "datos" | "personal" | "transporte";

/**
 * `id` de la sección de cada paso en la página del alta (2026-11-26, plan
 * `PLAN-registro-dos-columnas.md`): destino de los chips de la barra y del foco al primer error.
 */
export const ID_PASO_REGISTRO: Readonly<Record<PasoRegistro, string>> = {
  horario: "s-h",
  datos: "s-d",
  personal: "s-p",
  transporte: "s-t",
};

export const ORDEN_PASOS: readonly PasoRegistro[] = [
  "horario",
  "datos",
  "personal",
  "transporte",
];

/** «Horario», «Datos»…; en selección única el personal es «Persona». */
export const nombreDePaso = (paso: PasoRegistro, seleccionUnica: boolean): string =>
  ({
    horario: "Horario",
    datos: "Datos",
    personal: seleccionUnica ? "Persona" : "Personal",
    transporte: "Transporte",
  })[paso];

/** Un paso con su estado: completo, o lo primero que le falta. */
export interface EstadoPaso {
  paso: PasoRegistro;
  completo: boolean;
  /** «zonal», «tipo de personal»… Vacío si completo o si no hay nada que nombrar. */
  falta: string;
}

/** ¿Las dos horas están escritas y bien formadas? */
export const horarioListo = (horario: HorarioDelOperativo | null | undefined): boolean =>
  Boolean(horario && esHoraValida(horario.horaInicio) && esHoraValida(horario.horaFin));

/**
 * ¿El horario toca la franja nocturna? Espejo de `RangoHorario.esNocturno` del servidor: intervalos
 * semiabiertos y cruce de medianoche, la misma aritmética que `seCruzan`.
 */
export const esHorarioNocturno = (
  horario: HorarioDelOperativo | null | undefined,
  franja: { inicio: string; fin: string } | undefined,
): boolean =>
  Boolean(
    horario &&
      franja &&
      horarioListo(horario) &&
      seCruzan(horario, { horaInicio: franja.inicio, horaFin: franja.fin }),
  );

/** Con conductor nocturno y horario en la franja, el conductor es obligatorio. */
export const conductorObligatorio = (
  configuracion: ConfiguracionDelRegistro | undefined,
  horario: HorarioDelOperativo | null | undefined,
): boolean =>
  Boolean(configuracion?.conductorNocturno) &&
  esHorarioNocturno(horario, configuracion?.franjaNocturna);

/** Tipos sin conductor de la DAF: se apagan de noche cuando el conductor es obligatorio (D3). */
const SIN_CONDUCTOR_DAF: readonly TipoTransporte[] = ["PROPIOS_MEDIOS", "OTRA_INSTITUCION"];

export const MOTIVO_NO_PERMITIDO = "no permitido en este formulario";
export const MOTIVO_FRANJA_NOCTURNA = "no permitido en franja nocturna";

/**
 * Los tipos que no se pueden elegir, con su motivo: los que el formulario no permite y, de noche con
 * conductor obligatorio, los que no llevan conductor de la DAF. Sin matriz, ninguno.
 */
export const transportesNoPermitidos = (
  configuracion: ConfiguracionDelRegistro | undefined,
  horario: HorarioDelOperativo | null | undefined,
  todos: readonly TipoTransporte[],
): Map<TipoTransporte, string> => {
  const motivos = new Map<TipoTransporte, string>();
  if (!configuracion) return motivos;
  const nocturno = conductorObligatorio(configuracion, horario);
  for (const tipo of todos) {
    if (!configuracion.transportesPermitidos.includes(tipo)) {
      motivos.set(tipo, MOTIVO_NO_PERMITIDO);
    } else if (nocturno && SIN_CONDUCTOR_DAF.includes(tipo)) {
      motivos.set(tipo, MOTIVO_FRANJA_NOCTURNA);
    }
  }
  return motivos;
};

/**
 * Si el tipo elegido quedó apagado, el que lo reemplaza: «Completo» si se puede (la regla nocturna lo
 * pide), si no el sugerido, si no el primer permitido. `null` si el elegido sigue valiendo.
 */
export const reemplazoDeTransporte = (
  actual: TipoTransporte,
  noPermitidos: ReadonlyMap<TipoTransporte, string>,
  configuracion: ConfiguracionDelRegistro | undefined,
): TipoTransporte | null => {
  if (!noPermitidos.has(actual) || !configuracion) return null;
  const candidatos: TipoTransporte[] = [
    "COMPLETO",
    configuracion.transporteSugerido,
    ...configuracion.transportesPermitidos,
  ];
  return candidatos.find((tipo) => !noPermitidos.has(tipo)) ?? null;
};

/** Las insignias de la barra del formulario: «Compartido · 2 grupos», «Tipo OC / IC»… */
export const insigniasDelFormulario = (
  configuracion: ConfiguracionDelRegistro | undefined,
): string[] => {
  if (!configuracion) return [];
  const insignias: string[] = [];
  if (configuracion.grupos.length > 1 && !configuracion.seleccionUnica) {
    insignias.push(`Compartido · ${configuracion.grupos.length} grupos`);
  }
  if (configuracion.usaTipoOcIc) insignias.push("Tipo OC / IC");
  if (configuracion.multiZona) insignias.push("Varias zonas");
  if (configuracion.seleccionUnica) insignias.push("Una persona por operativo");
  return insignias;
};

/** Lo que el estado de los pasos necesita saber de la captura. */
export interface DatosDePasos {
  horario: HorarioDelOperativo | null;
  /** Lo que falta de los datos del operativo, en orden («zonal», «Zona 2: punto…»). */
  faltaDatos: string[];
  /** Varias zonas sin tipo de personal elegido. */
  faltaTipoDePersonal: boolean;
  personas: number;
  /** Personas sin su horario, o que se cruzan con otro operativo. */
  faltaPersonal: string | null;
  transporte: TipoTransporte | undefined;
  /** Sin personal también vale (2026-12-04, `admiteSinPersonal`). */
  personalOpcional?: boolean;
}

/** El estado de los cuatro pasos, en orden: Horario, Datos, Personal, Transporte. */
export const estadoDePasos = (datos: DatosDePasos): EstadoPaso[] => {
  const datosFalta = datos.faltaTipoDePersonal ? "tipo de personal" : (datos.faltaDatos[0] ?? "");
  const personalFalta =
    datos.personas === 0 ? "" : (datos.faltaPersonal ?? "");
  return [
    { paso: "horario", completo: horarioListo(datos.horario), falta: "" },
    { paso: "datos", completo: datosFalta === "", falta: datosFalta },
    {
      paso: "personal",
      completo: (datos.personas > 0 || Boolean(datos.personalOpcional)) && !datos.faltaPersonal,
      falta: personalFalta,
    },
    { paso: "transporte", completo: Boolean(datos.transporte), falta: "" },
  ];
};

/** El primer paso pendiente, o `null` con todo listo. Horario va primero. */
export const primerPasoPendiente = (pasos: readonly EstadoPaso[]): PasoRegistro | null =>
  pasos.find((paso) => !paso.completo)?.paso ?? null;

/** «Datos · falta zonal» o solo «Datos». */
export const textoDePaso = (estado: EstadoPaso, seleccionUnica: boolean): string => {
  const nombre = nombreDePaso(estado.paso, seleccionUnica);
  if (estado.completo) return `✓ ${nombre}`;
  return estado.falta ? `${nombre} · falta ${estado.falta}` : nombre;
};

/** Tono del chip de cierre: azul con más de 30 min, naranja hasta 30, rojo hasta 10. */
export type TonoCierre = "info" | "aviso" | "error";

export const tonoDeCierre = (minutosRestantes: number): TonoCierre =>
  minutosRestantes <= 10 ? "error" : minutosRestantes <= 30 ? "aviso" : "info";

/** «2 h 28 min», «45 min», «1 h». */
export const textoDuracion = (minutos: number): string => {
  const total = Math.max(0, Math.floor(minutos));
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  if (horas === 0) return `${resto} min`;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
};

/** «⏱ Cierra 1:49 PM · quedan 2 h 28 min» (12 horas desde el 2026-11-24, ajustes F9). */
export const textoDeCierre = (horaCierre: string, minutosRestantes: number): string =>
  `⏱ Cierra hoy ${formatHora12(horaCierre)} · quedan ${textoDuracion(minutosRestantes)}`;

/** Espejo de la validación del servidor (B8): vacío, o 3 caracteres con dos letras seguidas. */
const PATRON_CARGO = /^(?=.*\p{L}{2}).{3,}$/u;

/** El cargo que se muestra: «Sin cargo» si está vacío o no es un cargo («ok»). */
export const cargoVisible = (cargo: string | null | undefined): string => {
  const limpio = cargo?.trim() ?? "";
  return PATRON_CARGO.test(limpio) ? limpio : "Sin cargo";
};

/** Ayuda de cada tipo de transporte, como la dice el registro. */
export const AYUDA_TRANSPORTE: Record<TipoTransporte, string> = {
  COMPLETO: "El vehículo se queda con el equipo todo el operativo.",
  SOLO_MOVILIZACION:
    "El vehículo acompaña al equipo todo el operativo solo para movilizarse; no deja ni retira personal.",
  SOLO_INICIO: "El vehículo deja al equipo y se retira.",
  SOLO_FIN: "El vehículo recoge al equipo al terminar.",
  INICIO_Y_FIN: "El vehículo deja al equipo al inicio y lo recoge al terminar.",
  PROPIOS_MEDIOS: "No se solicita vehículo a la DAF.",
  OTRA_INSTITUCION: "No se solicita vehículo a la DAF: va en el vehículo de otra institución.",
};

/*
 * HORARIO POR PERSONA EN «SELECCIONADOS» (2026-11-25, plan `PLAN-registro-horario-por-persona.md`).
 * La excepción no se guarda aparte (D1): una persona la tiene si su horario está completo y es
 * distinto del horario del operativo. Quitarla o igualar su horario la borra sola.
 */

/** ¿Esta persona lleva un horario distinto del operativo? Sin base completa, nadie lo es. */
export const esExcepcionDeHorario = (
  persona: { horaInicio?: string | null; horaFin?: string | null },
  base: HorarioDelOperativo | null,
): boolean =>
  Boolean(
    base &&
      horarioListo(base) &&
      horarioListo({ horaInicio: persona.horaInicio ?? "", horaFin: persona.horaFin ?? "" }) &&
      (persona.horaInicio !== base.horaInicio || persona.horaFin !== base.horaFin),
  );

/** Cuántas de las elegidas llevan horario distinto del operativo. */
export const cuantasExcepciones = (
  personas: readonly { horaInicio?: string | null; horaFin?: string | null }[],
  base: HorarioDelOperativo | null,
): number => personas.filter((persona) => esExcepcionDeHorario(persona, base)).length;

/**
 * Por qué no se aplica el horario del popover, o `null` si se puede. Solo experiencia de usuario:
 * el servidor revalida el formato (RN-07) y el cruce (RN-28) al registrar.
 */
export const motivoHorarioDePersona = (
  nuevo: HorarioDelOperativo,
  operativosDelDia: readonly { horaInicio: string; horaFin: string }[] = [],
  /** Cómo se lee la hora (2026-12-03): 12 h por omisión; los formularios de operativo, 24 h. */
  hora: (valor: string) => string = formatHora12,
): string | null => {
  if (!horarioListo(nuevo)) return "Ingrese el inicio y el fin (en punto o y media).";
  if (nuevo.horaInicio === nuevo.horaFin) return "El fin debe ser distinto al inicio.";
  const choque = operativosDelDia.find((operativo) => seCruzan(operativo, nuevo));
  return choque
    ? `Tiene otro operativo de ${hora(choque.horaInicio)} a ${hora(choque.horaFin)}`
    : null;
};

/** «Horario de SOSA actualizado»: el apellido es la primera palabra del nombre. */
export const textoHorarioActualizado = (nombre: string): string =>
  `🕘 Horario de ${nombre.trim().split(/\s+/)[0] ?? nombre} actualizado`;

/** El aviso al cambiar el horario del operativo con excepciones, o `null` sin ninguna. */
export const textoExcepcionesMantenidas = (cuantas: number): string | null =>
  cuantas === 0
    ? null
    : cuantas === 1
      ? "1 persona mantiene su horario distinto"
      : `${cuantas} personas mantienen su horario distinto`;
