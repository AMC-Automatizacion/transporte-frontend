/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Traslados entre zonales
 * Archivo: matrizTraslados.util.ts
 * Responsabilidad: Reglas puras de la matriz de traslados: grupos por sector, nombre corto, mapa de
 *                  calor, validación 5–240, completar con el regreso, ruta alternativa (▲), la
 *                  propuesta de la base Matriz y los estimados de DMQ (espejo del servidor).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan `transporte-backend/docs/PLAN-traslados-zonales-prototipo.md`. Las claves de par son
 * «origen-destino», como en la pantalla y en el servidor.
 */

/** Lo que la matriz sabe de una zonal. */
export interface ZonalDeMatriz {
  id: number;
  nombre: string;
  sector: string | null;
  codigo?: string;
  esBase?: boolean;
  esTodoElDistrito?: boolean;
  fueraDelMaximo?: boolean;
}

export const clavePar = (origen: number, destino: number): string => `${origen}-${destino}`;

/** El orden de los grupos: la base primero y luego los sectores de la ciudad. */
export const GRUPOS = ["BASE", "NORTE", "CENTRO", "SUR", "VALLE"] as const;

export const NOMBRE_GRUPO: Record<string, string> = {
  BASE: "Base",
  NORTE: "Norte",
  CENTRO: "Centro",
  SUR: "Sur",
  VALLE: "Valle",
  SIN_SECTOR: "Sin sector",
};

export const grupoDe = (zonal: ZonalDeMatriz): string =>
  zonal.esBase ? "BASE" : (zonal.sector ?? "SIN_SECTOR");

/** Agrupadas por sector (Base, Norte, Centro, Sur, Valle, sin sector); dentro, el orden del servidor. */
export const ordenarPorGrupo = <T extends ZonalDeMatriz>(zonales: readonly T[]): T[] => {
  const posicion = (zonal: T): number => {
    const indice = (GRUPOS as readonly string[]).indexOf(grupoDe(zonal));
    return indice < 0 ? GRUPOS.length : indice;
  };
  return zonales
    .map((zonal, indice) => ({ zonal, indice }))
    .sort((a, b) => posicion(a.zonal) - posicion(b.zonal) || a.indice - b.indice)
    .map(({ zonal }) => zonal);
};

/** «Zonal Calderón» → «Calderón». */
export const nombreCorto = (nombre: string): string => nombre.replace(/^zonal\s+/i, "");

/** El mapa de calor: 1 ≤ 30 · 2 31–60 · 3 61–90 · 4 > 90. */
export const nivelDeCalor = (minutos: number): 1 | 2 | 3 | 4 =>
  minutos <= 30 ? 1 : minutos <= 60 ? 2 : minutos <= 90 ? 3 : 4;

export const MINUTOS_MINIMO = 5;
export const MINUTOS_MAXIMO = 240;

/** Un tiempo propio válido: entero de 5 a 240. */
export const esMinutoValido = (texto: string): boolean => {
  const limpio = texto.trim();
  if (!/^\d{1,3}$/.test(limpio)) return false;
  const numero = Number(limpio);
  return numero >= MINUTOS_MINIMO && numero <= MINUTOS_MAXIMO;
};

/**
 * «Completar con el tiempo de regreso»: los pares A→B SIN tiempo propio toman B→A cuando éste lo
 * tiene. Nunca toca un par que ya tiene el suyo. Devuelve solo lo que se llenaría.
 */
export const completarConRegreso = (
  zonales: readonly ZonalDeMatriz[],
  valorDe: (origen: number, destino: number) => string,
): Record<string, string> => {
  const llenos: Record<string, string> = {};
  for (const a of zonales) {
    for (const b of zonales) {
      if (a.id === b.id) continue;
      if (valorDe(a.id, b.id).trim() !== "") continue;
      const regreso = valorDe(b.id, a.id).trim();
      if (regreso !== "") llenos[clavePar(a.id, b.id)] = regreso;
    }
  }
  return llenos;
};

/** Cuánto más largo debe ser A→C que A→B + B→C para avisar ▲. */
export const UMBRAL_RUTA_ALTERNATIVA = 20;

/**
 * ▲ (2026-11-24): A→C supera en más de 20 min a A→B + B→C para algún B con tiempos propios. Devuelve
 * la mejor ruta por B, o `null`. Solo mira pares con tiempo propio.
 */
export const rutaAlternativa = (
  origen: number,
  destino: number,
  zonales: readonly ZonalDeMatriz[],
  propio: (a: number, b: number) => number | null,
): { via: number; minutos: number } | null => {
  const directo = propio(origen, destino);
  if (directo === null) return null;
  let mejor: { via: number; minutos: number } | null = null;
  for (const zonal of zonales) {
    if (zonal.id === origen || zonal.id === destino) continue;
    const ida = propio(origen, zonal.id);
    const vuelta = propio(zonal.id, destino);
    if (ida === null || vuelta === null) continue;
    if (mejor === null || ida + vuelta < mejor.minutos) mejor = { via: zonal.id, minutos: ida + vuelta };
  }
  return mejor && directo > mejor.minutos + UMBRAL_RUTA_ALTERNATIVA ? mejor : null;
};

/**
 * La propuesta de tiempos de la base Matriz (2026-11-24, D2), por código de la zonal destino. Ida y
 * vuelta iguales, tomando como base La Mariscal.
 */
export const PROPUESTA_BASE: Readonly<Record<string, number>> = {
  LA_MARISCAL: 10,
  EUGENIO_ESPEJO: 15,
  MANUELA_SAENZ: 15,
  ELOY_ALFARO: 25,
  TUMBACO: 35,
  LA_DELICIA: 35,
  CALDERON: 40,
  QUITUMBE: 40,
  VALLE_DE_LOS_CHILLOS: 40,
  CHOCO_ANDINO: 105,
};

/** Los pares de la base sin tiempo propio, con el valor de la propuesta (ida y vuelta). */
export const propuestaDeLaBase = (
  zonales: readonly ZonalDeMatriz[],
  tieneTiempo: (origen: number, destino: number) => boolean,
): Record<string, string> => {
  const base = zonales.find((zonal) => zonal.esBase);
  if (!base) return {};
  const propuesta: Record<string, string> = {};
  for (const zonal of zonales) {
    const minutos = zonal.codigo ? PROPUESTA_BASE[zonal.codigo] : undefined;
    if (minutos === undefined || zonal.id === base.id) continue;
    if (!tieneTiempo(base.id, zonal.id)) propuesta[clavePar(base.id, zonal.id)] = String(minutos);
    if (!tieneTiempo(zonal.id, base.id)) propuesta[clavePar(zonal.id, base.id)] = String(minutos);
  }
  return propuesta;
};

/**
 * Los pares estimados de DMQ (espejo de `tablaConEstimadosDmq` del servidor): para cada zonal con
 * tiempos propios, Z → DMQ y DMQ → Z valen su mayor tiempo propio hacia una zonal que no sea DMQ ni
 * esté fuera del máximo (el Chocó Andino).
 */
export const paresEstimadosDmq = (
  zonales: readonly ZonalDeMatriz[],
  pares: readonly { zonalOrigenId: number; zonalDestinoId: number; minutos: number }[],
): { zonalOrigenId: number; zonalDestinoId: number; minutos: number }[] => {
  const dmq = zonales.filter((zonal) => zonal.esTodoElDistrito).map((zonal) => zonal.id);
  if (dmq.length === 0) return [];
  const excluidas = new Set(
    zonales.filter((zonal) => zonal.esTodoElDistrito || zonal.fueraDelMaximo).map((zonal) => zonal.id),
  );
  const existentes = new Set(pares.map((par) => clavePar(par.zonalOrigenId, par.zonalDestinoId)));
  const estimados: { zonalOrigenId: number; zonalDestinoId: number; minutos: number }[] = [];
  for (const zonal of zonales) {
    if (excluidas.has(zonal.id)) continue;
    const mayor = pares
      .filter((par) => par.zonalOrigenId === zonal.id && !excluidas.has(par.zonalDestinoId))
      .reduce<number | null>((max, par) => (max === null || par.minutos > max ? par.minutos : max), null);
    if (mayor === null) continue;
    for (const id of dmq) {
      if (!existentes.has(clavePar(zonal.id, id)))
        estimados.push({ zonalOrigenId: zonal.id, zonalDestinoId: id, minutos: mayor });
      if (!existentes.has(clavePar(id, zonal.id)))
        estimados.push({ zonalOrigenId: id, zonalDestinoId: zonal.id, minutos: mayor });
    }
  }
  return estimados;
};
