/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Zonas de la ciudad
 * Archivo: zonaCiudad.util.ts
 * Responsabilidad: Reglas puras de «Zonas de la ciudad»: sectores, uso en palabras y nombre repetido.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * El nombre repetido es espejo del 409 `CATALOGO_DUPLICADO` del servidor (sin tildes ni
 * mayúsculas): se avisa en vivo, pero quien decide sigue siendo el servidor.
 */

import type { SectorCiudad, UsoDeZona, ZonaCiudad } from "../interfaces/ZonaCiudad.ts";
import { normalizar } from "./texto.util.ts";

/** El DMQ es todo el distrito: no se administra (espejo del servidor). */
export const MOTIVO_DMQ =
  "El DMQ es el ámbito distrital: no se edita, no se desactiva ni se elimina.";

export const SECTORES: readonly { valor: SectorCiudad; nombre: string }[] = [
  { valor: "NORTE", nombre: "Norte" },
  { valor: "CENTRO", nombre: "Centro" },
  { valor: "SUR", nombre: "Sur" },
  { valor: "VALLE", nombre: "Valle" },
];

export const nombreSector = (sector: SectorCiudad | null): string =>
  SECTORES.find((s) => s.valor === sector)?.nombre ?? "Todo el distrito";

const plural = (n: number, uno: string, varios: string): string =>
  `${n} ${n === 1 ? uno : varios}`;

/** Cada uso que pasa de 0, en palabras («6 formularios», «2 garajes o talleres»…). */
const partesDeUso = (uso: UsoDeZona): string[] =>
  [
    uso.formularios > 0 ? plural(uso.formularios, "formulario", "formularios") : null,
    uso.operativos > 0 ? plural(uso.operativos, "operativo", "operativos") : null,
    uso.puntos > 0 ? plural(uso.puntos, "punto", "puntos") : null,
    uso.personal > 0 ? plural(uso.personal, "ficha", "fichas") : null,
    uso.flota > 0 ? plural(uso.flota, "garaje o taller", "garajes o talleres") : null,
  ].filter((parte): parte is string => parte !== null);

const hayUso = (uso: UsoDeZona): boolean => partesDeUso(uso).length > 0;

/** «a, b y c». */
const enumerar = (partes: string[]): string =>
  partes.length <= 1 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;

/**
 * La celda «Uso», en una línea (2026-11-06): «6 formularios · 64 puntos», «Sin uso», o «En uso»
 * si solo la usan operativos, fichas o garajes. El detalle va al tooltip de Eliminar.
 */
export const textoUso = (uso: UsoDeZona): string => {
  const partes = [
    uso.formularios > 0 ? plural(uso.formularios, "formulario", "formularios") : null,
    uso.puntos > 0 ? plural(uso.puntos, "punto", "puntos") : null,
  ].filter((parte): parte is string => parte !== null);
  if (partes.length > 0) return partes.join(" · ");
  return hayUso(uso) ? "En uso" : "Sin uso";
};

/** Todo el uso, para decirlo al confirmar: «2 formularios · 8 operativos · 4 fichas». */
export const detalleUso = (uso: UsoDeZona): string => {
  const partes = partesDeUso(uso);
  return partes.length > 0 ? partes.join(" · ") : "Sin uso";
};

/**
 * El tooltip de «Eliminar» apagado: «No se puede eliminar: la usan 6 formularios, 120 operativos,
 * 4 fichas y 2 garajes o talleres. Desactívela.». Quien decide es `puedeEliminar` del servidor; si
 * dice que no y no hay uso que nombrar, se muestra su motivo.
 */
export const motivoEliminarZona = (zona: ZonaCiudad): string | null => {
  if (zona.puedeEliminar) return null;
  if (zona.esDmq) return MOTIVO_DMQ;
  const partes = partesDeUso(zona.uso);
  if (partes.length === 0) return zona.motivoNoEliminar;
  return `No se puede eliminar: la usan ${enumerar(partes)}. Desactívela.`;
};

/**
 * El tooltip de «Desactivar» apagado: «Primero desactive su zonal en los formularios 1, 2, 3.».
 * Quien decide es `puedeDesactivar` del servidor; sin formularios que nombrar, su motivo.
 */
export const motivoDesactivarZona = (zona: ZonaCiudad): string | null => {
  if (zona.puedeDesactivar) return null;
  if (zona.esDmq) return MOTIVO_DMQ;
  const numeros = zona.formulariosActivos;
  if (numeros.length === 0) return zona.motivoNoDesactivar;
  return numeros.length === 1
    ? `Primero desactive su zonal en el formulario ${numeros[0]}.`
    : `Primero desactive su zonal en los formularios ${numeros.join(", ")}.`;
};

/** «Zonal Calderón · Norte»: cómo se lee una zona al agregarla a un formulario. */
export const etiquetaZona = (zona: { nombre: string; sector?: SectorCiudad | null }): string =>
  `${zona.nombre} · ${nombreSector(zona.sector ?? null)}`;

/** «1 zona por agregar», «3 zonas por agregar». */
export const textoPorAgregar = (n: number): string =>
  `${n} ${n === 1 ? "zona" : "zonas"} por agregar`;

/** La zona que ya tiene ese nombre, sin tildes ni mayúsculas, salvo la que se edita. */
export const zonaConNombre = (
  nombre: string,
  zonas: readonly ZonaCiudad[],
  exceptoId?: number,
): ZonaCiudad | null => {
  const clave = normalizar(nombre.trim().replace(/\s+/g, " "));
  if (clave === "") return null;
  return zonas.find((z) => z.id !== exceptoId && normalizar(z.nombre) === clave) ?? null;
};

/**
 * El aviso de renombrar una zona que algún formulario usa (2026-11-05): el nombre de la zonal es
 * el de la zona, así que el cambio se ve en todos ellos.
 */
export const avisoRenombre = (zona: ZonaCiudad): string | null => {
  const n = zona.uso.formularios;
  if (n === 0) return null;
  return n === 1
    ? "El nuevo nombre se verá en el formulario que la usa."
    : `El nuevo nombre se verá en los ${n} formularios que la usan.`;
};

/** El aviso de cambiar el sector: cuántos traslados toman otro tiempo por defecto. */
export const avisoCambioSector = (zona: ZonaCiudad): string | null =>
  zona.paresSinTiempo > 0
    ? `${plural(zona.paresSinTiempo, "traslado", "traslados")} de la matriz sin tiempo propio tomarán el tiempo por defecto del nuevo sector. Revise «Traslados entre zonales» si hace falta.`
    : null;
