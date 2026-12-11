/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · entrega unificada
 * Archivo: iconoEvento.util.ts
 * Responsabilidad: El icono circular y su color tenue de cada evento del Historial y de cada aviso
 *   de la campana.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Una sola tabla para las dos piezas (plan §6 y §7): envío ➤ azul, aprobado ✓ verde, devuelto ↩ y
 * reabierto ↺ naranja, parcial ½ azul, retiro y cambio neutros, y el reporte listo ⬇ verde. El
 * símbolo acompaña al título, que ya dice lo ocurrido (regla 6). Sin tipo (servidor anterior), el
 * del Historial sale de la acción y el de la campana del texto no se adivina: va neutro.
 */

import { CLASES_FAMILIA } from "../components/common/familiasMensaje.ts";
import type {
  AvisoCampana,
  EventoHistorial,
  TipoAviso,
  TipoEvento,
} from "../interfaces/Aprobacion.ts";

/** Lo que pinta el círculo: un tipo de evento, el reporte listo o un aviso sin tipo. */
export type TipoIcono = TipoEvento | "reporte" | "sinTransporte" | "otro";

type FamiliaIcono = keyof typeof CLASES_FAMILIA | "neutro";

export const ICONO_EVENTO: Record<TipoIcono, { simbolo: string; familia: FamiliaIcono }> = {
  envio: { simbolo: "➤", familia: "info" },
  aprobado: { simbolo: "✓", familia: "exito" },
  devuelto: { simbolo: "↩", familia: "advertencia" },
  reabierto: { simbolo: "↺", familia: "advertencia" },
  parcial: { simbolo: "½", familia: "info" },
  retiro: { simbolo: "⤺", familia: "neutro" },
  cambio: { simbolo: "✎", familia: "neutro" },
  reporte: { simbolo: "⬇", familia: "exito" },
  sinTransporte: { simbolo: "⚠", familia: "advertencia" },
  otro: { simbolo: "•", familia: "neutro" },
};

/** La acción del servidor (`e_accion_aprobacion`) cuando el evento no trae `tipo`. */
const TIPO_DE_ACCION: Record<string, TipoEvento> = {
  ENVIAR: "envio",
  REENVIAR: "envio",
  APROBAR: "aprobado",
  APROBADO_POR_TODOS: "aprobado",
  APROBACION_PARCIAL: "parcial",
  DEVOLVER: "devuelto",
  REABRIR: "reabierto",
  RETIRAR: "retiro",
  CAMBIO_POSTERIOR: "cambio",
};

/** El tipo de un evento del Historial: el del servidor o, sin él, el de su acción. */
export const tipoDeEvento = (evento: Pick<EventoHistorial, "tipo" | "accion">): TipoIcono =>
  evento.tipo ?? TIPO_DE_ACCION[evento.accion] ?? "otro";

const TIPO_DE_AVISO: Record<TipoAviso, TipoIcono> = {
  ENVIO: "envio",
  APROBADO: "aprobado",
  DEVUELTO: "devuelto",
  REABIERTO: "reabierto",
  PARCIAL: "parcial",
  CAMBIO: "cambio",
  RETIRO: "retiro",
  SIN_TRANSPORTE: "sinTransporte",
};

/** El tipo de un aviso de la campana; los antiguos (sin tipo) van neutros. */
export const tipoDeAviso = (aviso: Pick<AvisoCampana, "tipo">): TipoIcono =>
  aviso.tipo ? TIPO_DE_AVISO[aviso.tipo] : "otro";

/** Las clases del círculo: el fondo, el borde y el color tenues de su familia. */
export const clasesDelCirculo = (familia: FamiliaIcono): string =>
  familia === "neutro"
    ? "border-neutro-borde bg-neutro-fondo text-neutro-texto"
    : `${CLASES_FAMILIA[familia].fondo} ${CLASES_FAMILIA[familia].borde} ${CLASES_FAMILIA[familia].color}`;
