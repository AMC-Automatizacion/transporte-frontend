/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: listaPersonal.util.ts
 * Responsabilidad: Reglas puras de la lista de personal del registro y del cajón «Reparto de carga»:
 *   agrupar por puesto, buscar en todos los grupos, ordenar, el estado de cada persona y la escala de
 *   la barra de índice. Las dos vistas usan esto, así nunca discrepan. Desde el 2026-11-26, también
 *   la página de la lista (`paginaDePersonal`, plan `PLAN-registro-paginacion-personal.md`).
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
import { formatHorarioOperativo } from "./horarioOperativo.util.ts";
import {
  claseDeNivelCarga,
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

/** «Ocupado 8:00 AM – 4:00 PM» si choca con el horario; el motivo del servidor si no es elegible (D6). */
export const estadoDePersona = (
  persona: PersonaElegible,
  horario: HorarioDelOperativo | null,
  /** Cómo se lee el rango (2026-12-03): 12 h por omisión; los formularios de operativo, 24 h. */
  rango: (horaInicio: string, horaFin: string) => string = formatHorarioOperativo,
): EstadoPersona => {
  const ocupacion = ocupacionDe(persona, horario);
  if (ocupacion.estado === "CRUCE") {
    const choque = ocupacion.cruces[0];
    const mas = ocupacion.cruces.length > 1 ? ` +${ocupacion.cruces.length - 1}` : "";
    return {
      tipo: "ocupado",
      texto: `Ocupado ${rango(choque.horaInicio, choque.horaFin)}${mas}`,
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

/** Filas de la lista por página (2026-11-26): con 2 columnas son 6 personas; con 1, 3. */
export const FILAS_POR_PAGINA = 3;

/** Un grupo dentro de una página: el grupo ENTERO (su encabezado) y las personas que caen en ella. */
export interface GrupoDePagina extends GrupoDeLista {
  /** Las personas del grupo que se ven en esta página, en el mismo orden. */
  visibles: PersonaElegible[];
  /** La página empieza a mitad del grupo: el encabezado dice «(cont.)». */
  continuacion: boolean;
}

export interface PaginaDePersonal {
  /** La página efectiva (0 = primera): si la pedida queda fuera de rango, la última válida. */
  pagina: number;
  totalPaginas: number;
  /** Personas que pasan el filtro, sin contar encabezados (D4). */
  total: number;
  grupos: GrupoDePagina[];
}

/**
 * LA PÁGINA DE LA LISTA (2026-11-26). Corta por PERSONAS la lista ya ordenada de `agruparPorPuesto`
 * (puesto, luego disponibles y menor carga) y vuelve a armar los grupos de esa página. No ordena ni
 * filtra: solo recorta lo que ya se decidió.
 */
export const paginaDePersonal = (
  lista: readonly GrupoDeLista[],
  pagina: number,
  porPagina: number,
): PaginaDePersonal => {
  const total = lista.reduce((suma, grupo) => suma + grupo.personas.length, 0);
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const efectiva = Math.min(Math.max(0, pagina), totalPaginas - 1);
  const desde = efectiva * porPagina;
  const hasta = desde + porPagina;
  const grupos: GrupoDePagina[] = [];
  let inicioDelGrupo = 0;
  for (const grupo of lista) {
    const finDelGrupo = inicioDelGrupo + grupo.personas.length;
    const corteInicio = Math.max(desde, inicioDelGrupo);
    const corteFin = Math.min(hasta, finDelGrupo);
    if (corteInicio < corteFin) {
      grupos.push({
        ...grupo,
        visibles: grupo.personas.slice(corteInicio - inicioDelGrupo, corteFin - inicioDelGrupo),
        continuacion: corteInicio > inicioDelGrupo,
      });
    }
    inicioDelGrupo = finDelGrupo;
  }
  return { pagina: efectiva, totalPaginas, total, grupos };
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

/** Banda de «Carga media» (en su parte) si el servidor no manda el nivel: ±20 % de la cuota del puesto. */
const MARGEN_SIN_NIVEL = 0.2;

/**
 * Carga baja · media · alta de la persona: la que decide la API por los operativos de la semana
 * (`nivelCarga`, 2026-11-30). Sin ese dato (un servidor anterior), su equidad frente a la cuota de su
 * puesto y, si tampoco llega, la banda de ±20 % con la cuota que trae la persona.
 */
export const claseDePersona = (persona: PersonaElegible): ClaseReparto => {
  const porOperativos = claseDeNivelCarga(persona.nivelCarga);
  if (porOperativos) return porOperativos;
  if (persona.nivelEquidad) return clasificarReparto(undefined, undefined, persona.nivelEquidad);
  const cuota = persona.cuotaJusta;
  if (persona.indiceCarga === undefined || cuota === undefined || cuota <= 0) return "en";
  const proporcion = persona.indiceCarga / cuota;
  if (proporcion < 1 - MARGEN_SIN_NIVEL) return "bajo";
  if (proporcion > 1 + MARGEN_SIN_NIVEL) return "sobre";
  return "en";
};

/** Conteo para «N baja · N media · N alta»: cada persona contra la cuota de su puesto. */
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

/**
 * «Carga baja · media · alta» (2026-11-25, plan `PLAN-aviso-carga-alta.md` §6, D5): vuelven los
 * términos de antes, que se entienden mejor; el cálculo (contra la cuota del puesto) no cambia.
 */
export const TEXTO_CLASE: Record<ClaseReparto, string> = {
  bajo: "Carga baja",
  en: "Carga media",
  sobre: "Carga alta",
};

/** En el cajón: «Carga baja · 2,5 bajo la cuota», «Carga media» o «Carga alta · +3 sobre la cuota». */
export const textoDesviacion = (persona: PersonaElegible): string => {
  const cuota = persona.cuotaJusta;
  const clase = claseDePersona(persona);
  if (clase === "en" || cuota === undefined || persona.indiceCarga === undefined) {
    return TEXTO_CLASE[clase];
  }
  const diferencia = persona.desviacionCarga ?? persona.indiceCarga - cuota;
  // El nivel es por operativos: la distancia a la cuota se dice solo si va en el mismo sentido.
  if (clase === "bajo" && diferencia < 0) {
    return `${TEXTO_CLASE.bajo} · ${conUnDecimal(Math.abs(diferencia))} bajo la cuota`;
  }
  if (clase === "sobre" && diferencia > 0) {
    return `${TEXTO_CLASE.sobre} · +${conUnDecimal(diferencia)} sobre la cuota`;
  }
  return TEXTO_CLASE[clase];
};

/** «BENAVIDES FERNANDO» de «BENAVIDES LOPEZ FERNANDO JOSE»: primer apellido y primer nombre. */
export const nombreCortoDePersona = (nombre: string): string => {
  const palabras = nombre.trim().split(/\s+/);
  return palabras.length >= 3 ? `${palabras[0]} ${palabras[2]}` : nombre;
};

/** El cargo de la tarjeta: «Sin cargo» si falta o no es válido. */
export const cargoDeTarjeta = (persona: PersonaElegible): string => cargoVisible(persona.cargo);

/*
 * AVISO DE CARGA ALTA (2026-11-25, plan `PLAN-aviso-carga-alta.md`). Solo experiencia de usuario: el
 * servidor no bloquea por carga. Sale para quien la lista marca «Carga alta» (clase `sobre`, D3).
 */

/** ¿Al agregarla se pregunta antes? Solo con «Carga alta», la misma vara de la lista. */
export const pideAvisoCargaAlta = (persona: PersonaElegible): boolean =>
  claseDePersona(persona) === "sobre";

/** Cuántas alternativas muestra el modal; con más, ofrece «Ver reparto de carga». */
export const MAXIMO_ALTERNATIVAS = 3;

/**
 * A quién proponer en su lugar: mismo puesto, disponible en el horario del operativo, no elegida y
 * con MENOS índice que la persona; de menor a mayor índice. Devuelve todas: el modal corta.
 */
export const alternativasDeCarga = (
  elegida: PersonaElegible,
  candidatos: readonly PersonaElegible[],
  idsAgregados: ReadonlySet<number>,
  horario: HorarioDelOperativo | null,
): PersonaElegible[] =>
  candidatos
    .filter(
      (persona) =>
        persona.id !== elegida.id &&
        persona.area === elegida.area &&
        !idsAgregados.has(persona.id) &&
        estaDisponible(persona, horario) &&
        persona.indiceCarga !== undefined &&
        (elegida.indiceCarga === undefined || persona.indiceCarga < elegida.indiceCarga),
    )
    .sort((a, b) => (a.indiceCarga ?? 0) - (b.indiceCarga ?? 0));

/** «1,5× la cuota justa», o `null` sin índice o sin cuota. */
export const vecesLaCuota = (persona: PersonaElegible): string | null =>
  persona.indiceCarga === undefined || !persona.cuotaJusta
    ? null
    : `${conUnDecimal(persona.indiceCarga / persona.cuotaJusta)}× la cuota justa`;

/** El apellido de los avisos: la primera palabra del nombre. */
export const apellidoDe = (nombre: string): string => nombre.trim().split(/\s+/)[0] ?? nombre;

/** Así empieza la nota que deja «Agregar igual» (D2, opción A). */
export const PREFIJO_NOTA_CARGA_ALTA = "Agregado con carga alta: ";

/**
 * La nota del operativo que deja «Agregar igual»: persona, índice, cuota y el motivo si lo hay. Viaja
 * en `observaciones`, la bitácora que el servidor ya guarda con autor y fecha.
 */
export const notaCargaAlta = (persona: PersonaElegible, motivo: string): string => {
  const partes = [
    `${PREFIJO_NOTA_CARGA_ALTA}${nombreDePersona(persona)}`,
    persona.indiceCarga === undefined ? null : `índice ${conUnDecimal(persona.indiceCarga)}`,
    persona.cuotaJusta === undefined ? null : `cuota ${conUnDecimal(persona.cuotaJusta)}`,
    motivo.trim() ? `Motivo: ${motivo.trim()}` : null,
  ];
  return partes.filter(Boolean).join(" · ");
};

/** ¿Esta nota es la de carga alta de esa persona? Para quitarla si se la retira antes de registrar. */
export const esNotaCargaAltaDe = (nota: string, nombre: string): boolean =>
  nota === `${PREFIJO_NOTA_CARGA_ALTA}${nombre}` || nota.startsWith(`${PREFIJO_NOTA_CARGA_ALTA}${nombre} · `);
