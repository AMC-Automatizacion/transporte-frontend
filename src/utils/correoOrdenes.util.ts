/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · envío por correo
 * Archivo: correoOrdenes.util.ts
 * Responsabilidad: Reglas puras del envío de órdenes firmadas por correo: qué se marca al abrir, en
 *                  qué tandas se envía y cómo se dice cada estado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 */

import type { VarianteInsignia } from "../components/common/Insignia.tsx";
import type {
  EnvioDeOrden,
  EstadoResultadoEnvio,
  OrdenFirmadaParaCorreo,
  ResultadoEnvioOrden,
  UltimoEnvioCorreo,
} from "../interfaces/Documento.ts";

/** Órdenes por pedido: el servidor admite 20 y el proxy corta al minuto. */
export const TAMANO_TANDA_CORREO = 10;

/** Los correos elegidos de cada orden, por id. */
export type SeleccionCorreos = Record<number, string[]>;

/** ¿El último envío llegó al menos a un correo? */
export const yaEntregada = (orden: OrdenFirmadaParaCorreo): boolean =>
  orden.ultimoEnvio?.estado === "ENVIADO" || orden.ultimoEnvio?.estado === "PARCIAL";

/** Cuántas firmadas aún no se entregaron y tienen a dónde enviarse: la N del botón. */
export const cantidadPorEnviar = (ordenes: readonly OrdenFirmadaParaCorreo[]): number =>
  ordenes.filter((orden) => !yaEntregada(orden) && orden.correos.length > 0).length;

/**
 * Al abrir, se marca el correo INSTITUCIONAL (o el único que haya) de las que aún no se entregaron.
 * Las ya entregadas quedan sin marcar: reenviarlas es una decisión.
 */
export const seleccionInicial = (
  ordenes: readonly OrdenFirmadaParaCorreo[],
): SeleccionCorreos => {
  const seleccion: SeleccionCorreos = {};
  for (const orden of ordenes) {
    if (yaEntregada(orden) || orden.correos.length === 0) continue;
    const institucional = orden.correos.find((correo) => correo.tipo === "INSTITUCIONAL");
    seleccion[orden.ordenId] = [(institucional ?? orden.correos[0]).direccion];
  }
  return seleccion;
};

/** Lo que viaja al servidor: solo las órdenes con al menos un correo elegido, en el orden de la lista. */
export const enviosDeSeleccion = (
  ordenes: readonly OrdenFirmadaParaCorreo[],
  seleccion: SeleccionCorreos,
): EnvioDeOrden[] =>
  ordenes
    .filter((orden) => (seleccion[orden.ordenId] ?? []).length > 0)
    .map((orden) => ({ ordenId: orden.ordenId, correos: seleccion[orden.ordenId] }));

export const enTandas = <T,>(lista: readonly T[], tamano: number): T[][] => {
  const tandas: T[][] = [];
  for (let inicio = 0; inicio < lista.length; inicio += tamano) {
    tandas.push(lista.slice(inicio, inicio + tamano));
  }
  return tandas;
};

export const ESTADO_ENVIO: Record<
  EstadoResultadoEnvio,
  { texto: string; variante: VarianteInsignia }
> = {
  ENVIADO: { texto: "En cola de envío", variante: "exito" },
  PARCIAL: { texto: "En cola en parte", variante: "aviso" },
  RECHAZADO: { texto: "Rechazada", variante: "error" },
  FALLIDO: { texto: "Falló", variante: "error" },
  NO_ENVIADA: { texto: "No enviada", variante: "neutro" },
};

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * «En cola de envío desde el 12/11/2026 15:04 para jyunda@quito.gob.ec» o por qué no se entregó al
 * servicio. Notificaciones responde «en cola» y envía después: no confirma la llegada al buzón.
 */
export const textoUltimoEnvio = (envio: UltimoEnvioCorreo): string => {
  const cuando = FORMATO_FECHA_HORA.format(new Date(envio.enviadoEn)).replace(",", "");
  const prueba = envio.simulado ? " (prueba, sin correo real)" : "";
  if (envio.estado === "ENVIADO" || envio.estado === "PARCIAL") {
    return `En cola de envío desde el ${cuando} para ${envio.aceptados.join(", ")}${prueba}`;
  }
  return `No se pudo encolar el ${cuando}${envio.motivo ? `: ${envio.motivo}` : ""}`;
};

/** «3 en cola de envío · 1 sin enviar». */
export const resumenEnvio = (resultados: readonly ResultadoEnvioOrden[]): string => {
  const enviadas = resultados.filter(
    (r) => r.estado === "ENVIADO" || r.estado === "PARCIAL",
  ).length;
  const sinEnviar = resultados.length - enviadas;
  return `${enviadas} en cola de envío · ${sinEnviar} sin enviar`;
};
