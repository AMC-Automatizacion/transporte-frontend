/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: campana.util.ts
 * Responsabilidad: Los textos de la campana —tiempo relativo, hora corta, jornada corta, etiqueta de
 *   lo que pide, resumen de «Anteriores», título de cada semana y estado de cada aviso— y el panel
 *   tras marcar leídos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-13
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6):
 * el número sale del `sinLeer` del servidor y cada aviso dice su estado (Sin leer, Leída, Resuelta u
 * Obsoleta).
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`
 * §3): el servidor ya entrega las secciones («Requiere su atención», «Hoy», «Anteriores») y el ×N de
 * cada jornada, así que aquí no se agrupa nada. Se retiraron `avisosPorDia`, `diaDelAviso`,
 * `textoAnteriores`, `etiquetaDelAviso` y `fueraDelPanel`: las reemplazan la fila compacta, el chip
 * ×N y la etiqueta de «Requiere su atención» (`etiquetaDeAtencion`).
 */

import type {
  AvisoCampana,
  EstadoCampana,
  PanelCampana,
  SemanaCampana,
} from "../interfaces/Aprobacion.ts";
import type { VarianteBadgeTodas as VarianteInsignia } from "../components/ui/Badge.tsx";

/** Minutos desde que llegó el aviso (nunca negativo). */
const minutosDesde = (creadaEn: string, ahora: Date): number =>
  Math.max(0, Math.floor((ahora.getTime() - new Date(creadaEn).getTime()) / 60_000));

/** «ahora», «hace 5 min», «hace 3 h», «ayer», «hace 4 días»: la tarjeta completa y «Ver todas». */
export function tiempoRelativo(creadaEn: string, ahora: Date): string {
  const minutos = minutosDesde(creadaEn, ahora);
  if (minutos < 1) return "ahora";
  if (minutos < 60) return `hace ${minutos} min`;
  if (minutos < 1440) return `hace ${Math.floor(minutos / 60)} h`;
  if (minutos < 2880) return "ayer";
  return `hace ${Math.floor(minutos / 1440)} días`;
}

/** «ahora», «40 min», «3 h», «ayer», «4 d»: la hora corta de la fila compacta. */
export function tiempoCorto(creadaEn: string, ahora: Date): string {
  const minutos = minutosDesde(creadaEn, ahora);
  if (minutos < 1) return "ahora";
  if (minutos < 60) return `${minutos} min`;
  if (minutos < 1440) return `${Math.floor(minutos / 60)} h`;
  if (minutos < 2880) return "ayer";
  return `${Math.floor(minutos / 1440)} d`;
}

/** «2026-11-20» → «20/11». */
export const jornadaCorta = (fecha: string | null): string | null =>
  fecha ? `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}` : null;

/** «20/11 · Operativos»: la segunda parte de la fila compacta (sin vacíos). */
export const contextoDeFila = (
  aviso: Pick<AvisoCampana, "fechaJornada" | "departamentoCorto">,
): string => [jornadaCorta(aviso.fechaJornada), aviso.departamentoCorto].filter(Boolean).join(" · ");

/** La ruta de la aplicación a la que lleva el aviso: el enlace del servidor bajo /home. */
export const rutaDelAviso = (aviso: Pick<AvisoCampana, "enlace">): string | null =>
  aviso.enlace ? `/home${aviso.enlace}` : null;

/**
 * Lo que pide una tarjeta de «Requiere su atención»: la devuelta o reabierta, «Corregir y
 * reenviar»; el envío o el cambio posterior, «Pendiente de revisión».
 */
export const etiquetaDeAtencion = (aviso: Pick<AvisoCampana, "tipo">): string =>
  aviso.tipo === "DEVUELTO" || aviso.tipo === "REABIERTO"
    ? "Corregir y reenviar"
    : aviso.tipo === "SIN_TRANSPORTE"
      ? "Revisar el transporte"
      : "Pendiente de revisión";

/** «· todas resueltas o leídas» o «· 2 sin leer», el resumen del acordeón «Anteriores». */
export const resumenAnteriores = (sinLeer: number): string =>
  sinLeer === 0 ? "todas resueltas o leídas" : `${sinLeer} sin leer`;

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «Semana 47 · 16–22 nov» (o «Semana 1 · 29 dic – 4 ene» si cambia el mes). */
export function tituloDeSemana(semana: Pick<SemanaCampana, "numero" | "desde" | "hasta">): string {
  const dia = (fecha: string) => Number(fecha.slice(8, 10));
  const mes = (fecha: string) => MESES[Number(fecha.slice(5, 7)) - 1];
  const rango =
    mes(semana.desde) === mes(semana.hasta)
      ? `${dia(semana.desde)}–${dia(semana.hasta)} ${mes(semana.hasta)}`
      : `${dia(semana.desde)} ${mes(semana.desde)} – ${dia(semana.hasta)} ${mes(semana.hasta)}`;
  return `Semana ${semana.numero} · ${rango}`;
}

/** El lunes de la semana de `ahora` en Quito, «2026-11-23»: «Ver todas» abre esa semana. */
export function lunesDeLaSemana(ahora: Date): string {
  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
  const fecha = new Date(`${hoy}T00:00:00.000Z`);
  const desdeLunes = (fecha.getUTCDay() + 6) % 7;
  return new Date(fecha.getTime() - desdeLunes * 86_400_000).toISOString().slice(0, 10);
}

/** El estado de un aviso en «Ver todas»: lo no leído manda sobre el motivo. */
export const estadoDelAviso = (aviso: Pick<AvisoCampana, "leida" | "motivoCierre">): EstadoCampana => {
  if (!aviso.leida) return "SIN_LEER";
  if (aviso.motivoCierre === "OBSOLETA") return "OBSOLETA";
  if (aviso.motivoCierre === "RESUELTA") return "RESUELTA";
  return "LEIDA";
};

/** El chip de cada estado: su palabra y su familia (el color acompaña, regla 6). */
export const CHIP_ESTADO_AVISO: Record<EstadoCampana, { texto: string; variante: VarianteInsignia }> = {
  SIN_LEER: { texto: "Sin leer", variante: "info" },
  LEIDA: { texto: "Leída", variante: "neutro" },
  RESUELTA: { texto: "Resuelta", variante: "exito" },
  OBSOLETA: { texto: "Obsoleta", variante: "aviso" },
};

/**
 * El panel tras marcar leídos, antes de volver a preguntar: sin `id`, todos (y `sinLeer` en 0); con
 * `id`, ese, y `sinLeer` baja en uno si estaba sin leer. Una tarjeta de «Requiere su atención» que se
 * lee sale de la sección y pasa a «Hoy» como fila: ya no pide nada a la vista.
 */
export function descontarLeidos(panel: PanelCampana, id: number | undefined, ahora: Date): PanelCampana {
  const marca = ahora.toISOString();
  let marcados = 0;
  const leer = (aviso: AvisoCampana): AvisoCampana => {
    if (aviso.leida || (id !== undefined && aviso.id !== id)) return aviso;
    marcados += 1;
    return { ...aviso, leida: true, leidaEn: marca, motivoCierre: "LEIDA" };
  };
  const atencion = panel.atencion.map(leer);
  const hoy = panel.hoy.map(leer);
  const items = panel.anteriores.items.map(leer);
  const leidasDeAtencion = atencion.filter((aviso) => aviso.leida);
  const marcadosAnteriores = items.filter(
    (aviso, indice) => aviso.leida && !panel.anteriores.items[indice].leida,
  ).length;
  return {
    ...panel,
    atencion: atencion.filter((aviso) => !aviso.leida),
    hoy: [...leidasDeAtencion, ...hoy],
    anteriores: {
      ...panel.anteriores,
      items,
      sinLeer: id === undefined ? 0 : Math.max(0, panel.anteriores.sinLeer - marcadosAnteriores),
    },
    sinLeer: id === undefined ? 0 : Math.max(0, panel.sinLeer - marcados),
  };
}
