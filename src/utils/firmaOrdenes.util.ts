/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica
 * Archivo: firmaOrdenes.util.ts
 * Responsabilidad: Las decisiones del modal «Firmar órdenes»: agrupar por departamento, el estado de
 *   cada fila, los conteos del resultado y sus textos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * Plan `transporte-backend/docs/PLAN-firmar-ordenes-modal.md` F3, F7-F9. «Ya estaba firmada»
 * cuenta como firmada en los totales (el resultado es el mismo para el Director) y conserva su
 * motivo en la fila.
 */

import type {
  AvanceLoteFirma,
  EstadoItemLote,
  OrdenPendienteDeFirma,
} from "../interfaces/Documento.ts";

/** Sin conductor o sin placa: sale «Por asignar» y habría que volver a firmar al asignarlo. */
export const sinTransporte = (orden: Pick<OrdenPendienteDeFirma, "conTransporte">): boolean =>
  !orden.conTransporte;

/** Las órdenes por departamento (el formato con que se emitieron), en orden de aparición. */
export function porDepartamento(
  ordenes: readonly OrdenPendienteDeFirma[],
): { departamento: string; ordenes: OrdenPendienteDeFirma[] }[] {
  const grupos = new Map<string, OrdenPendienteDeFirma[]>();
  for (const orden of ordenes) {
    grupos.set(orden.formato, [...(grupos.get(orden.formato) ?? []), orden]);
  }
  return [...grupos].map(([departamento, lista]) => ({ departamento, ordenes: lista }));
}

/** «1 orden», «5 órdenes». */
export const ordenesTexto = (cantidad: number): string =>
  `${cantidad} ${cantidad === 1 ? "orden" : "órdenes"}`;

/** El distintivo de cada estado del lote, con símbolo y palabra (regla 6). */
export const DISTINTIVO_ITEM: Record<
  EstadoItemLote,
  { texto: string; familia: "exito" | "info" | "neutro" | "error" }
> = {
  EN_COLA: { texto: "En cola", familia: "neutro" },
  FIRMANDO: { texto: "Firmando", familia: "info" },
  FIRMADA: { texto: "✓ Firmada", familia: "exito" },
  YA_FIRMADA: { texto: "✓ Ya firmada", familia: "exito" },
  FALLIDA: { texto: "✕ Falló", familia: "error" },
};

/** Los totales del resultado: firmadas (con las que ya lo estaban), con error y pendientes. */
export function totalesDelLote(avance: Pick<AvanceLoteFirma, "total" | "firmadas" | "omitidas" | "fallidas">): {
  firmadas: number;
  conError: number;
  pendientes: number;
} {
  const firmadas = avance.firmadas + avance.omitidas;
  return {
    firmadas,
    conError: avance.fallidas,
    pendientes: Math.max(0, avance.total - firmadas - avance.fallidas),
  };
}

/** Los ids de las fallidas: lo que vuelve a firmar «↻ Reintentar». */
export const idsFallidos = (avance: Pick<AvanceLoteFirma, "items">): number[] =>
  avance.items.filter((item) => item.estado === "FALLIDA").map((item) => item.ordenId);

/** Los ids de las firmadas (también las que ya lo estaban): lo que se ofrece enviar por correo. */
export const idsFirmados = (avance: Pick<AvanceLoteFirma, "items">): number[] =>
  avance.items
    .filter((item) => item.estado === "FIRMADA" || item.estado === "YA_FIRMADA")
    .map((item) => item.ordenId);

/** «Firmando 3 de 5…»: la orden que se firma ahora (la siguiente a las terminadas). */
export const textoAvance = (avance: Pick<AvanceLoteFirma, "procesadas" | "total">): string =>
  `Firmando ${Math.min(avance.procesadas + 1, avance.total)} de ${avance.total}…`;
