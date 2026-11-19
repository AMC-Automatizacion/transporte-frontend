/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.util.ts
 * Responsabilidad: Ordenar los avisos de la campana por día («Hoy», «Ayer», «Anteriores»), decir
 *   cuánto hace de cada uno y a dónde lleva.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-13
 *
 * ENTREGA UNIFICADA (2026-11-19, plan §7 y prototipo «flujo completo»): los avisos YA NO se agrupan
 * por enlace. El servidor deja un solo aviso de «parcial» o «aprobado por todos» por operativo y
 * persona (reemplaza el anterior por `clave`), así que cada aviso va en su línea, bajo el día en que
 * llegó (hora de Quito) y con el tiempo relativo. El número de la campana cuenta los avisos sin leer.
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6):
 * el número sale del `sinLeer` del servidor (`descontarLeidos` lo ajusta al marcar), cada aviso dice
 * su estado (Sin leer, Leída, Resuelta u Obsoleta) y el panel cuenta los obsoletos plegados («N
 * anteriores de esta jornada»).
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan
 * `transporte-backend/docs/PLAN-notificaciones-prototipo-operativos.md` §3, A5 y A9): cada aviso del
 * panel lleva, bajo el detalle, la etiqueta de lo que pide (`etiquetaDelAviso`: «Sin acción
 * pendiente», «Resuelta» o «Pendiente de su revisión»), y el pie ya no cuenta las más antiguas.
 */

import type { AvisoCampana, PanelCampana } from "../interfaces/Aprobacion.ts";
import type { VarianteInsignia } from "../components/common/Insignia.tsx";

export type DiaCampana = "Hoy" | "Ayer" | "Anteriores";

/** «2026-11-19»: el día de un instante en Quito. */
const diaEnQuito = (instante: Date): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instante);

/** El grupo de un aviso según el día de Quito en que llegó. */
export function diaDelAviso(creadaEn: string, ahora: Date): DiaCampana {
  const dia = diaEnQuito(new Date(creadaEn));
  if (dia === diaEnQuito(ahora)) return "Hoy";
  if (dia === diaEnQuito(new Date(ahora.getTime() - 86_400_000))) return "Ayer";
  return "Anteriores";
}

/** «ahora», «hace 5 min», «hace 3 h», «ayer», «hace 4 días». */
export function tiempoRelativo(creadaEn: string, ahora: Date): string {
  const minutos = Math.max(0, Math.floor((ahora.getTime() - new Date(creadaEn).getTime()) / 60_000));
  if (minutos < 1) return "ahora";
  if (minutos < 60) return `hace ${minutos} min`;
  if (minutos < 1440) return `hace ${Math.floor(minutos / 60)} h`;
  if (minutos < 2880) return "ayer";
  return `hace ${Math.floor(minutos / 1440)} días`;
}

/** Los avisos, del más reciente al más antiguo, bajo «Hoy», «Ayer» y «Anteriores» (sin vacíos). */
export function avisosPorDia(
  avisos: readonly AvisoCampana[],
  ahora: Date,
): { dia: DiaCampana; avisos: AvisoCampana[] }[] {
  const ordenados = [...avisos].sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
  return (["Hoy", "Ayer", "Anteriores"] as const)
    .map((dia) => ({
      dia,
      avisos: ordenados.filter((aviso) => diaDelAviso(aviso.creadaEn, ahora) === dia),
    }))
    .filter((grupo) => grupo.avisos.length > 0);
}

/** La ruta de la aplicación a la que lleva el aviso: el enlace del servidor bajo /home. */
export const rutaDelAviso = (aviso: AvisoCampana): string | null =>
  aviso.enlace ? `/home${aviso.enlace}` : null;

/** Lo que abarca el panel de la campana: los últimos 7 días. */
const SIETE_DIAS_MS = 7 * 86_400_000;

/** Si el aviso ya no sale en el panel porque tiene más de 7 días («fuera del panel»). */
export const fueraDelPanel = (creadaEn: string, ahora: Date): boolean =>
  ahora.getTime() - new Date(creadaEn).getTime() > SIETE_DIAS_MS;

/** «▸ 1 anterior de esta jornada», «▾ 3 anteriores de esta jornada». */
export const textoAnteriores = (cantidad: number, desplegado: boolean): string =>
  `${desplegado ? "▾" : "▸"} ${cantidad} ${cantidad === 1 ? "anterior" : "anteriores"} de esta jornada`;

/** La etiqueta en línea de un aviso del panel: su texto y su familia tenue (el texto es la señal). */
export type EtiquetaAviso = { texto: string; familia: "neutro" | "exito" | "info" };

/**
 * Lo que pide el aviso, en este orden: un retiro no pide nada («Sin acción pendiente»); lo que el
 * servidor cerró como resuelto, «Resuelta»; un envío sin leer, «Pendiente de su revisión». El resto
 * no lleva etiqueta.
 */
export function etiquetaDelAviso(
  aviso: Pick<AvisoCampana, "tipo" | "motivoCierre" | "leida">,
): EtiquetaAviso | null {
  if (aviso.tipo === "RETIRO") return { texto: "Sin acción pendiente", familia: "neutro" };
  if (aviso.motivoCierre === "RESUELTA") return { texto: "Resuelta", familia: "exito" };
  if (aviso.tipo === "ENVIO" && !aviso.leida) {
    return { texto: "Pendiente de su revisión", familia: "info" };
  }
  return null;
}

export type EstadoAviso = "sinLeer" | "leida" | "resuelta" | "obsoleta";

/** El estado de un aviso en «Todas las notificaciones»: lo no leído manda sobre el motivo. */
export const estadoDelAviso = (aviso: Pick<AvisoCampana, "leida" | "motivoCierre">): EstadoAviso => {
  if (!aviso.leida) return "sinLeer";
  if (aviso.motivoCierre === "OBSOLETA") return "obsoleta";
  if (aviso.motivoCierre === "RESUELTA") return "resuelta";
  return "leida";
};

/** El chip de cada estado: su palabra y su familia (el color acompaña, regla 6). */
export const CHIP_ESTADO_AVISO: Record<EstadoAviso, { texto: string; variante: VarianteInsignia }> = {
  sinLeer: { texto: "Sin leer", variante: "info" },
  leida: { texto: "Leída", variante: "neutro" },
  resuelta: { texto: "Resuelta", variante: "exito" },
  obsoleta: { texto: "Obsoleta", variante: "aviso" },
};

/**
 * El panel tras marcar leídos: sin `ids`, todos (y `sinLeer` queda en 0); con `ids`, esos, y
 * `sinLeer` baja por cada uno que estaba sin leer, sin pasar de 0. Lo ya cerrado no cambia.
 */
export function descontarLeidos(
  panel: PanelCampana,
  ids: readonly number[] | undefined,
  ahora: Date,
): PanelCampana {
  const marca = ahora.toISOString();
  let marcados = 0;
  const avisos = panel.avisos.map((aviso) => {
    if (aviso.leida || (ids && !ids.includes(aviso.id))) return aviso;
    marcados += 1;
    return { ...aviso, leida: true, leidaEn: marca, motivoCierre: "LEIDA" as const };
  });
  return {
    ...panel,
    avisos,
    sinLeer: ids ? Math.max(0, panel.sinLeer - marcados) : 0,
  };
}
