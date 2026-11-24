/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: listaPersonal.util.ts
 * Responsabilidad: Reglas puras de la lista de personal del registro y del cajón «Reparto de carga»:
 *   agrupar por puesto, buscar en todos los grupos, ordenar, el estado de cada persona y la escala de
 *   la barra de índice. Las dos vistas usan esto, así nunca discrepan.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * EL ÍNDICE, LA CUOTA JUSTA Y EL NIVEL LOS CALCULA EL SERVIDOR (`GET /personal/elegible`, plan B9):
 * aquí solo se agrupan, se ordenan y se dibujan. `clasificarReparto` respeta el `nivelEquidad` que
 * llega; su caída al ±5 % solo aplica a un servidor anterior.
 */

import type { AreaPersonal, GrupoPersonal } from "../interfaces/Formulario.ts";
import type { PersonaElegible } from "../interfaces/Personal.ts";
import { nombreDePersona } from "../interfaces/Personal.ts";
import { comoHoraInstitucional } from "./horario.util.ts";
import {
  clasificarReparto,
  NOMBRE_AREA,
  ocupacionDe,
  type ClaseReparto,
  type HorarioDelOperativo,
} from "./personal.util.ts";
import { cargoVisible } from "./registroConfigurable.util.ts";
import { normalizar } from "./texto.util.ts";

/** El puesto con que se agrupa: la etiqueta del grupo, o el nombre del área sin la unidad. */
export const etiquetaDePuesto = (
  area: AreaPersonal,
  grupos: readonly GrupoPersonal[],
): string =>
  grupos.find((grupo) => grupo.area === area)?.etiqueta ?? NOMBRE_AREA[area].split(" - ")[0];

/** Disponible, ocupado en otro operativo que choca con el horario, o no convocable por otra regla. */
export type EstadoPersona =
  | { tipo: "disponible" }
  | { tipo: "ocupado"; texto: string }
  | { tipo: "noDisponible"; texto: string };

/** «Ocupado 08H00–16H00» si choca con el horario; el motivo del servidor si no es elegible (D6). */
export const estadoDePersona = (
  persona: PersonaElegible,
  horario: HorarioDelOperativo | null,
): EstadoPersona => {
  const ocupacion = ocupacionDe(persona, horario);
  if (ocupacion.estado === "CRUCE") {
    const choque = ocupacion.cruces[0];
    const mas = ocupacion.cruces.length > 1 ? ` +${ocupacion.cruces.length - 1}` : "";
    return {
      tipo: "ocupado",
      texto: `Ocupado ${comoHoraInstitucional(choque.horaInicio)}–${comoHoraInstitucional(choque.horaFin)}${mas}`,
    };
  }
  if (!persona.elegible) {
    return { tipo: "noDisponible", texto: persona.motivo ?? "No disponible" };
  }
  return { tipo: "disponible" };
};

export const estaDisponible = (
  persona: PersonaElegible,
  horario: HorarioDelOperativo | null,
): boolean => estadoDePersona(persona, horario).tipo === "disponible";

/** ¿La persona coincide con la búsqueda? Nombre, cargo y puesto, sin tildes ni mayúsculas. */
export const coincideBusqueda = (
  persona: PersonaElegible,
  busqueda: string,
  grupos: readonly GrupoPersonal[],
): boolean => {
  const texto = normalizar(busqueda.trim());
  if (texto === "") return true;
  return normalizar(
    `${nombreDePersona(persona)} ${persona.cargo ?? ""} ${etiquetaDePuesto(persona.area, grupos)}`,
  ).includes(texto);
};

/** Un grupo de la lista: su puesto y sus personas, ya ordenadas. */
export interface GrupoDeLista {
  area: AreaPersonal;
  etiqueta: string;
  personas: PersonaElegible[];
  disponibles: number;
}

/** Disponibles primero y, dentro, de menor a mayor índice; luego el apellido. */
export const compararEnGrupo =
  (horario: HorarioDelOperativo | null) =>
  (a: PersonaElegible, b: PersonaElegible): number => {
    const libreA = estaDisponible(a, horario) ? 0 : 1;
    const libreB = estaDisponible(b, horario) ? 0 : 1;
    if (libreA !== libreB) return libreA - libreB;
    const indiceA = a.indiceCarga ?? Number.POSITIVE_INFINITY;
    const indiceB = b.indiceCarga ?? Number.POSITIVE_INFINITY;
    if (indiceA !== indiceB) return indiceA - indiceB;
    return nombreDePersona(a).localeCompare(nombreDePersona(b), "es");
  };

/**
 * La lista agrupada por puesto, en el orden de los grupos del formulario. `soloArea` deja un grupo
 * («Ver solo» o el tipo de personal del 8). Un grupo sin personas tras la búsqueda no se muestra.
 */
export const agruparPorPuesto = (
  candidatos: readonly PersonaElegible[],
  grupos: readonly GrupoPersonal[],
  opciones: { busqueda?: string; soloArea?: AreaPersonal | null; horario: HorarioDelOperativo | null },
): GrupoDeLista[] => {
  const areas: AreaPersonal[] = grupos.length > 0
    ? grupos.map((grupo) => grupo.area)
    : [...new Set(candidatos.map((persona) => persona.area))];
  const orden = compararEnGrupo(opciones.horario);
  return areas
    .filter((area) => !opciones.soloArea || area === opciones.soloArea)
    .map((area) => {
      const personas = candidatos
        .filter(
          (persona) =>
            persona.area === area && coincideBusqueda(persona, opciones.busqueda ?? "", grupos),
        )
        .sort(orden);
      return {
        area,
        etiqueta: etiquetaDePuesto(area, grupos),
        personas,
        disponibles: personas.filter((persona) => estaDisponible(persona, opciones.horario)).length,
      };
    })
    .filter((grupo) => grupo.personas.length > 0);
};

/** Cuántas personas hay de cada área (los conteos de «Ver solo»). */
export const cuantosPorArea = (
  candidatos: readonly PersonaElegible[],
  area: AreaPersonal,
): number => candidatos.filter((persona) => persona.area === area).length;

/**
 * LA CUOTA JUSTA ES POR PUESTO (2026-11-24, plan de ajustes B1/F3): la calcula el servidor con la
 * media del índice de TODAS las personas del área y la manda en `cuotaJusta` de cada una. Aquí solo
 * se lee: la de un puesto es la de cualquiera de sus personas.
 */
export const cuotaDeArea = (
  candidatos: readonly PersonaElegible[],
  area: AreaPersonal,
): number | undefined =>
  candidatos.find((persona) => persona.area === area && persona.cuotaJusta !== undefined)
    ?.cuotaJusta;

/** La escala común de las barras: el doble de la cuota mayor o el índice mayor, lo que sea más. */
export const escalaDeIndice = (candidatos: readonly PersonaElegible[]): number =>
  Math.max(
    1,
    ...candidatos.map((persona) =>
      Math.max(persona.indiceCarga ?? 0, (persona.cuotaJusta ?? 0) * 2),
    ),
  );

/** Banda de «en su parte» si el servidor no manda el nivel: ±20 % de la cuota del puesto. */
const MARGEN_SIN_NIVEL = 0.2;

/**
 * Clase de reparto de la persona frente a la cuota de SU puesto: el nivel del servidor y, solo si no
 * llega (un servidor anterior), la misma banda de ±20 % con la cuota que trae la persona.
 */
export const claseDePersona = (persona: PersonaElegible): ClaseReparto => {
  if (persona.nivelEquidad) return clasificarReparto(undefined, undefined, persona.nivelEquidad);
  const cuota = persona.cuotaJusta;
  if (persona.indiceCarga === undefined || cuota === undefined || cuota <= 0) return "en";
  const proporcion = persona.indiceCarga / cuota;
  if (proporcion < 1 - MARGEN_SIN_NIVEL) return "bajo";
  if (proporcion > 1 + MARGEN_SIN_NIVEL) return "sobre";
  return "en";
};

/** Conteo para «N bajo · N en su parte · N sobre»: cada persona contra la cuota de su puesto. */
export const conteoDeReparto = (
  candidatos: readonly PersonaElegible[],
): Record<ClaseReparto, number> =>
  candidatos.reduce<Record<ClaseReparto, number>>(
    (cuenta, persona) => {
      if (persona.indiceCarga !== undefined) cuenta[claseDePersona(persona)] += 1;
      return cuenta;
    },
    { bajo: 0, en: 0, sobre: 0 },
  );

/** Un decimal, con coma: 8,5. */
export const conUnDecimal = (valor: number): string =>
  (Math.round(valor * 10) / 10).toLocaleString("es-EC", { maximumFractionDigits: 1 });

/** «bajo su parte», «en su parte» o «sobre su parte». */
export const TEXTO_CLASE: Record<ClaseReparto, string> = {
  bajo: "bajo su parte",
  en: "en su parte",
  sobre: "sobre su parte",
};

/** En el cajón: «2,5 bajo su parte», «en su parte» o «+3 sobre su parte». */
export const textoDesviacion = (persona: PersonaElegible): string => {
  const cuota = persona.cuotaJusta;
  const clase = claseDePersona(persona);
  if (clase === "en" || cuota === undefined || persona.indiceCarga === undefined) {
    return TEXTO_CLASE[clase];
  }
  const diferencia = persona.desviacionCarga ?? persona.indiceCarga - cuota;
  return clase === "bajo"
    ? `${conUnDecimal(Math.abs(diferencia))} bajo su parte`
    : `+${conUnDecimal(diferencia)} sobre su parte`;
};

/** «BENAVIDES FERNANDO» de «BENAVIDES LOPEZ FERNANDO JOSE»: primer apellido y primer nombre. */
export const nombreCortoDePersona = (nombre: string): string => {
  const palabras = nombre.trim().split(/\s+/);
  return palabras.length >= 3 ? `${palabras[0]} ${palabras[2]}` : nombre;
};

/** El cargo de la tarjeta: «Sin cargo» si falta o no es válido. */
export const cargoDeTarjeta = (persona: PersonaElegible): string => cargoVisible(persona.cargo);
