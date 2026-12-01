/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Carga del personal
 * Archivo: cargaPersonal.util.ts
 * Responsabilidad: El diccionario único del semáforo de carga del personal (baja · media · alta):
 *   el nivel de cada persona, su texto, sus colores, el relleno del anillo y los conteos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-carga-circular.md` (referencia `docs/Prototipo_Carga_Circular.html`). NO CALCULA LA
 * CARGA: el nivel sale de `claseDePersona`, que desde el 2026-11-30 toma el `nivelCarga` de la API
 * (operativos de la semana contra `CARGA_OP_MEDIA` / `CARGA_OP_ALTA`). Lo usan las
 * tarjetas del Registro, de Editar operativo y de la Jornada, el botón y el cajón del reparto.
 *
 * | Nivel | Anillo | Texto |
 * |---|---|---|
 * | baja | success #6ed0bd | #0f6b52 |
 * | media | warning #f48a42 | #b5560f |
 * | alta | error #cb1f03 | #cb1f03 |
 *
 * La DAF (fatiga de los conductores) conserva su propio diccionario (`TONO_CARGA`, D4).
 */

import type { PersonaElegible } from "../interfaces/Personal.ts";
import { claseDePersona, conteoDeReparto, conUnDecimal } from "./listaPersonal.util.ts";
import type { ClaseReparto } from "./personal.util.ts";

export type NivelCarga = "baja" | "media" | "alta";

/** Las tres clases del reparto, como nivel del semáforo. */
const NIVEL_DE_CLASE: Record<ClaseReparto, NivelCarga> = {
  bajo: "baja",
  en: "media",
  sobre: "alta",
};

/** El nivel de carga de una persona (la clase del reparto que ya se calcula). */
export const nivelDeCarga = (persona: PersonaElegible): NivelCarga => NIVEL_DE_CLASE[claseDePersona(persona)];

/** El nivel de una clase del reparto (para las filas que ya traen su clase). */
export const nivelDeClase = (clase: ClaseReparto): NivelCarga => NIVEL_DE_CLASE[clase];

/** El nivel en palabras (regla 6: el texto es la señal, el color lo acompaña). */
export const TEXTO_NIVEL_CARGA: Record<NivelCarga, string> = {
  baja: "Carga baja",
  media: "Carga media",
  alta: "Carga alta",
};

/** El color del texto del nivel. */
export const CLASE_TEXTO_CARGA: Record<NivelCarga, string> = {
  baja: "text-carga-baja-texto",
  media: "text-carga-media-texto",
  alta: "text-carga-alta-texto",
};

/** El color de relleno del nivel (puntos del botón y de la leyenda). */
export const CLASE_FONDO_CARGA: Record<NivelCarga, string> = {
  baja: "bg-carga-baja",
  media: "bg-carga-media",
  alta: "bg-carga-alta",
};

/**
 * Cuánto se llena el anillo, de 0 a 100 (D3): contra el DOBLE de la cuota del puesto, así la cuota
 * es medio anillo y «alta» empieza al 60 %. Sin cuota, contra el propio índice (lleno).
 */
export const rellenoDeCarga = (indice: number, cuota: number | undefined): number => {
  if (indice <= 0) return 0;
  if (cuota === undefined || cuota <= 0) return 100;
  return Math.min(100, (indice / (cuota * 2)) * 100);
};

/** El índice con coma decimal: 24,5. */
export const indiceConComa = (indice: number): string => conUnDecimal(indice);

/** «Índice 24,5 · Carga media», el `title` y el nombre accesible del anillo. */
export const ayudaDeCarga = (indice: number, nivel: NivelCarga): string =>
  `Índice ${indiceConComa(indice)} · ${TEXTO_NIVEL_CARGA[nivel]}`;

/** Cuánto pasa de la cuota quien va en carga alta: «+7,2»; en los demás niveles, nada. */
export const sobreLaCuota = (persona: PersonaElegible): string | null => {
  if (nivelDeCarga(persona) !== "alta" || persona.indiceCarga === undefined) return null;
  const diferencia = persona.desviacionCarga ?? persona.indiceCarga - (persona.cuotaJusta ?? persona.indiceCarga);
  return diferencia > 0 ? `+${conUnDecimal(diferencia)}` : null;
};

/** Cuántas personas hay en cada nivel (solo las que tienen carga calculada). */
export const conteoPorNivel = (candidatos: readonly PersonaElegible[]): Record<NivelCarga, number> => {
  const conteo = conteoDeReparto(candidatos);
  return { baja: conteo.bajo, media: conteo.en, alta: conteo.sobre };
};

/** «1 op. esta semana» / «3 op. esta semana»; sin el dato, nada. */
export const operativosEstaSemana = (cantidad: number | undefined): string | null =>
  cantidad === undefined ? null : `${cantidad} op. esta semana`;
