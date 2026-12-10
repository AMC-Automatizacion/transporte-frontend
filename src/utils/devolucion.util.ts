/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · devolver con observaciones
 * Archivo: devolucion.util.ts
 * Responsabilidad: Las reglas puras del modal «Devolver»: qué alertas del panel se ofrecen y cuáles
 *   van marcadas, el texto de cada una, el motivo numerado y lo que se guarda para el departamento.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 *
 * Prototipo `Prototipo_Devolver_Observaciones.html`. Antes el modal abría con UN texto (el del aporte
 * faltante o, si no había, el de los operativos sin personal): con los dos, lo que bloqueaba no
 * llegaba al departamento. Ahora se parte de la MISMA lista del panel (`listaDeAlertas`), sin
 * recalcular nada:
 *  - lo que bloquea y lo que depende de otro departamento va marcado;
 *  - lo informativo no se lista.
 *
 * LA DAF NUNCA SE DEVUELVE (2026-12-09, plan `transporte-backend/docs/PLAN-daf-tras-aprobacion.md`,
 * D6). El conductor y la placa no son tarea del departamento ni de su Aprobador: la DAF los asigna
 * cuando toda la jornada está aprobada. Sus alertas no se ofrecen en ningún estado. El aporte
 * faltante lleva un subtítulo corto, «<departamento> - <formulario> (<ids cortos>)», y el motivo
 * guardado sigue usando el texto completo del servidor (regla 7).
 */

import type { AlertaDevolucion, AporteFaltante } from "../interfaces/Aprobacion.ts";
import { identificadorCorto, type AlertaJornada } from "./alertasJornada.util.ts";

/** Lo que resuelve la DAF: nunca se ofrece al devolver. */
const TIPOS_DE_LA_DAF: readonly string[] = ["daf-sin-conductor", "transporte-liberado"];

/** El tope del motivo en el servidor (`AccionAprobacionDto.comentario`). */
export const MAXIMO_MOTIVO = 2000;

export type ClaseObservacion = "bloquea" | "otro-departamento";

export const ETIQUETA_CLASE: Record<ClaseObservacion, string> = {
  bloquea: "Bloquea",
  "otro-departamento": "Depende de otro departamento",
};

/** Un renglón de «Observaciones detectadas». */
export type ObservacionDetectada = {
  alerta: AlertaJornada;
  clase: ClaseObservacion;
  marcadaPorDefecto: boolean;
  /** Lo que se escribe en el motivo: «Operativos sin personal (3): OCF-001, OCL-001, OCECU-001». */
  linea: string;
  /** Los identificadores cortos, para los chips. */
  operativosCortos: string[];
  /** La línea gris bajo el título; en el aporte faltante, la corta (sin el texto del servidor). */
  subtitulo: string;
};

/** Quita la fecha de los identificadores escritos en un texto del servidor. */
const sinFechas = (texto: string): string => texto.replace(/(-\d{3})-\d{2}-[A-Z]{3}-\d{4}/g, "$1");

/** Sin el punto final, para que el motivo los ponga todos igual. */
const sinPuntoFinal = (texto: string): string => texto.trim().replace(/\.+$/, "");

/**
 * El texto de una alerta en el motivo. El aporte faltante usa el texto del servidor, que ya nombra
 * al departamento, el formulario y los operativos (regla 7); las demás, el mensaje del panel con su
 * cuenta y los identificadores cortos.
 */
export const lineaDeObservacion = (alerta: AlertaJornada, textoAporte: string | null = null): string => {
  if (alerta.tipo === "aporte-faltante" && textoAporte) return sinPuntoFinal(sinFechas(textoAporte));
  const cortos = alerta.operativos.map(identificadorCorto);
  return cortos.length > 0
    ? `${alerta.mensaje} (${cortos.length}): ${cortos.join(", ")}`
    : `${alerta.mensaje} (${alerta.contador})`;
};

/** La clase de una alerta que no es informativa. */
const claseDe = (alerta: AlertaJornada): ClaseObservacion =>
  alerta.gravedad === "bloquea" ? "bloquea" : "otro-departamento";

/** «1 operativo» / «2 operativos». */
const operativos = (cantidad: number): string => (cantidad === 1 ? "1 operativo" : `${cantidad} operativos`);

/**
 * El subtítulo corto del aporte faltante: «DMIT · Instrucción - PATRULLA ECU DIURNA (OCECU-001)», uno
 * por departamento y formulario. Al que aporta el servidor no le nombra los códigos (RN-48): va la
 * cuenta. Un servidor anterior no manda `detalle`: se arma con los operativos de la alerta.
 */
export const subtituloDeAporte = (aporte: AporteFaltante | null, alerta: AlertaJornada): string => {
  const detalle = aporte?.detalle ?? [];
  if (detalle.length === 0) {
    const cortos = alerta.operativos.map(identificadorCorto);
    return cortos.length > 0 ? `Formulario compartido (${cortos.join(", ")})` : "Formulario compartido";
  }
  return detalle
    .map(
      (parte) =>
        `${parte.departamento} - ${parte.formulario} (${
          parte.identificadores.length > 0
            ? parte.identificadores.map(identificadorCorto).join(", ")
            : operativos(parte.operativos)
        })`,
    )
    .join("; ");
};

/** Las alertas del panel que se ofrecen al devolver, en el orden del panel. Nunca las de la DAF. */
export const observacionesParaDevolver = (
  alertas: readonly AlertaJornada[],
  aporte: AporteFaltante | null = null,
): ObservacionDetectada[] =>
  alertas
    .filter((alerta) => alerta.gravedad !== "info" && !TIPOS_DE_LA_DAF.includes(alerta.tipo))
    .map((alerta) => ({
      alerta,
      clase: claseDe(alerta),
      marcadaPorDefecto: true,
      linea: lineaDeObservacion(alerta, aporte?.texto ?? null),
      operativosCortos: alerta.operativos.map(identificadorCorto),
      subtitulo: alerta.tipo === "aporte-faltante" ? subtituloDeAporte(aporte, alerta) : alerta.detalle,
    }));

/** Las líneas del motivo: las marcadas, en orden, y la observación adicional al final. */
export const lineasDelMotivo = (marcadas: readonly ObservacionDetectada[], adicional: string): string[] => {
  const extra = adicional.trim();
  return [...marcadas.map((observacion) => observacion.linea), ...(extra ? [extra] : [])];
};

/** «1. …\n2. …»: lo que se guarda y lo que verá el departamento. Vacío si no hay nada. */
export const motivoNumerado = (marcadas: readonly ObservacionDetectada[], adicional: string): string =>
  lineasDelMotivo(marcadas, adicional)
    .map((linea, indice) => `${indice + 1}. ${sinPuntoFinal(linea)}.`)
    .join("\n");

/** Lo que se guarda con la devolución para marcar las alertas en la vista del departamento. */
export const alertasIncluidas = (marcadas: readonly ObservacionDetectada[]): AlertaDevolucion[] =>
  marcadas.map((observacion) => ({
    tipo: observacion.alerta.tipo,
    operativos: [...observacion.alerta.operativos],
  }));

/**
 * Un motivo numerado, en líneas sin su número; `null` si el texto no es una lista («1. …» en cada
 * línea). Así la tarjeta «Devuelta» muestra la lista y una devolución escrita a mano, como antes.
 */
export const itemsDelMotivo = (texto: string): string[] | null => {
  const lineas = texto
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter(Boolean);
  if (lineas.length === 0 || !lineas.every((linea, indice) => linea.startsWith(`${indice + 1}. `))) return null;
  return lineas.map((linea, indice) => linea.slice(`${indice + 1}. `.length));
};
