/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Transversal
 * Archivo: texto.util.ts
 * Responsabilidad: Utilidades de texto — comparar sin tildes ni mayúsculas y la fecha del cuadro
 *   en palabras.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-07
 *
 * PLANTILLA VISUAL (2026-10-24): `conDiaYMesEnMayuscula` se retiró. Capitalizaba la `fechaNatural`
 * del servidor para los chips de la Jornada, la Matriz y Órdenes; ahora las cinco pantallas del
 * cuadro dicen la fecha con `fechaEnPalabras`, a partir de la fecha `AAAA-MM-DD`. `horarioLegible`
 * se retiró el 2026-11-26: los horarios de los operativos se leen «08H00 a 16H30» (`utils/horarioOperativo.util.ts`).
 *
 * ESTABA REPETIDA EN DOS SITIOS, Y AL ESCRIBIR EL TERCERO SE EXTRAJO. `personal.util.ts`
 * y `listadoOperativos.util.ts` declaraban cada uno su `normalizar` idéntica. Tres copias
 * de la misma regla son tres sitios donde corregirla el día que aparezca la «ñ» o una
 * diéresis mal descompuesta, y el tercero siempre se olvida.
 *
 * Los nombres del maestro llegan acentuados —«REDROVÁN», «Instrucción»— y quien busca
 * escribe deprisa y sin tildes. Sin esto, «redrovan» no encontraría «REDROVÁN» y el
 * filtro parecería roto.
 */

/** Sin tildes, sin mayúsculas y sin espacios sobrantes. */
export const normalizar = (texto: string): string =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * LA FECHA EN UN SOLO FORMATO EN TODAS LAS PANTALLAS (plantilla visual, 2026-10-24): «Sábado 24 de
 * octubre de 2026». Recibe la fecha del cuadro `AAAA-MM-DD` (sin hora, así que no hay zona que la
 * corra de día) y solo pone en mayúscula la primera letra.
 */
export const fechaEnPalabras = (fecha: string): string => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  if (!anio || !mes || !dia) return fecha;
  const texto = new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(anio, mes - 1, dia)))
    .replace(",", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** Conectores que van en minúscula dentro de un nombre en tipo título (salvo al inicio). */
const CONECTORES = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "en", "con", "a", "al", "para", "por"]);

/**
 * Un nombre en MAYÚSCULAS del servidor, en tipo título (2026-12-01, Catálogos): «OPERATIVOS DE
 * CONTROL FIJOS» → «Operativos de control fijos». Solo la primera palabra va con mayúscula inicial;
 * los conectores quedan en minúscula. SE CONSERVAN LAS SIGLAS: lo que va entre paréntesis
 * («(PMO)», «(UIG - UIT)»), las palabras con guion entre letras («DMIT-DMIP») y las de hasta 4 letras
 * que no son conectores («ECU»). Es solo presentación: el nombre guardado no cambia.
 */
/**
 * El nombre de una persona en tipo título (2026-12-02, panel de turnos de Flota): «ESCALERAS KEVIN
 * ANDRES» → «Escaleras Kevin Andres»; las partículas («de», «la», «del») van en minúscula salvo al
 * principio. Es solo presentación.
 */
export const nombrePropio = (nombre: string): string =>
  nombre
    .trim()
    .split(/\s+/)
    .map((palabra, indice) => {
      const minuscula = palabra.toLocaleLowerCase("es");
      if (indice > 0 && CONECTORES.has(minuscula)) return minuscula;
      return minuscula.charAt(0).toLocaleUpperCase("es") + minuscula.slice(1);
    })
    .join(" ");

export const nombreEnTitulo = (nombre: string): string => {
  let enParentesis = false;
  return nombre
    .trim()
    .split(/\s+/)
    .map((palabra, indice) => {
      const abre = palabra.includes("(");
      const sigla =
        enParentesis ||
        abre ||
        /\p{L}-\p{L}/u.test(palabra) ||
        (palabra.replace(/[^\p{L}]/gu, "").length <= 4 &&
          !CONECTORES.has(palabra.toLowerCase()) &&
          palabra === palabra.toUpperCase() &&
          /\p{L}/u.test(palabra));
      if (abre) enParentesis = true;
      if (palabra.includes(")")) enParentesis = false;
      if (sigla && indice > 0) return palabra;
      const minuscula = palabra.toLowerCase();
      return indice === 0 ? minuscula.charAt(0).toUpperCase() + minuscula.slice(1) : minuscula;
    })
    .join(" ");
};
