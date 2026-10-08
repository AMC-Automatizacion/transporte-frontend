/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas y parámetros
 * Archivo: mensajeVentana.util.ts
 * Responsabilidad: Resolver los marcadores del mensaje de una ventana y detectar horas fijas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * COPIA DEL SERVIDOR (`common/auth/application/mensaje-ventana.ts`), con las MISMAS pruebas. El
 * modal «Editar ventana de carga» las necesita en vivo, mientras se escribe, sin ir al servidor.
 * La autoridad sigue siendo el servidor: lo que el funcionario lee lo resuelve él.
 *
 * `{cierre}` y `{apertura}` se reemplazan por la hora configurada en formato institucional
 * (19H25), así el texto sigue a la hora cuando alguien la mueve.
 */

/** Marcador de la hora de cierre. */
export const MARCADOR_CIERRE = "{cierre}";
/** Marcador de la hora de apertura. */
export const MARCADOR_APERTURA = "{apertura}";

/** Apertura vacía = se puede cargar desde el inicio del día. */
const INICIO_DEL_DIA = "00:00";

/** Una hora escrita en el texto: «18H25», «18h25» o «18:25» (con o sin cero inicial). */
const PATRON_HORA_FIJA =
  /(?<![0-9])((?:[01]?[0-9]|2[0-3]))[Hh:]([0-5][0-9])(?![0-9])/g;

/** `19:25` → `19H25`, el formato de lectura del cuadro. */
export const comoHoraInstitucional = (hora: string): string =>
  hora.replace(":", "H");

/**
 * El mensaje con los marcadores reemplazados por las horas reales.
 *
 *   · `{cierre}`   → la hora de cierre (19H25). Sin cierre, el marcador se quita.
 *   · `{apertura}` → la hora de apertura; sin apertura, 00H00.
 */
export const resolverMensajeVentana = (
  mensaje: string,
  apertura: string | null,
  cierre: string | null,
): string => {
  const textoCierre = cierre === null ? "" : comoHoraInstitucional(cierre);
  const textoApertura = comoHoraInstitucional(apertura ?? INICIO_DEL_DIA);
  return mensaje
    .split(MARCADOR_CIERRE)
    .join(textoCierre)
    .split(MARCADOR_APERTURA)
    .join(textoApertura);
};

/** Una hora fija del mensaje que no coincide con la ventana. */
export interface HoraInconsistente {
  /** Tal como está escrita en el mensaje («18H25», «18:25»). */
  texto: string;
  /** Normalizada a `HH:MM`. */
  hora: string;
}

/**
 * La PRIMERA hora fija del mensaje que no es ni la de apertura ni la de cierre, o `null` si el
 * mensaje no tiene horas fijas o todas coinciden.
 */
export const detectarHoraInconsistente = (
  mensaje: string,
  apertura: string | null,
  cierre: string | null,
): HoraInconsistente | null => {
  for (const coincidencia of mensaje.matchAll(PATRON_HORA_FIJA)) {
    const hora = `${coincidencia[1].padStart(2, "0")}:${coincidencia[2]}`;
    if (hora !== apertura && hora !== cierre) {
      return { texto: coincidencia[0], hora };
    }
  }
  return null;
};

/** Reemplaza en el mensaje la hora fija indicada por el marcador de cierre («Usar {cierre}»). */
export const usarMarcadorCierre = (
  mensaje: string,
  textoHora: string,
): string => mensaje.split(textoHora).join(MARCADOR_CIERRE);
