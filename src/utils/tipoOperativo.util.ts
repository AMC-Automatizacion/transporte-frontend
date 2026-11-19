/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Id Operativo con tipo elegible
 * Archivo: tipoOperativo.util.ts
 * Responsabilidad: Reglas puras del tipo de operativo: el tipo por defecto, los textos y los ejemplos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * ESPEJO DE `configuracion/domain/configuracion-id-operativo.ts` del backend: la pantalla PROPONE el
 * tipo con la misma regla que el servidor configura, sin preguntar por el número del formulario ni por
 * la sigla AMC. El Id definitivo lo asigna el servidor al registrar.
 */

import type {
  ConfiguracionIdOperativo,
  FormularioAdmin,
  ReglaTipoDefecto,
  TipoOperativo,
} from "../interfaces/Formulario.ts";

/** Abreviatura castellana de tres letras, la misma del servidor (no `Intl`: daría «sept.»). */
const MESES = [
  "ENE",
  "FEB",
  "MAR",
  "ABR",
  "MAY",
  "JUN",
  "JUL",
  "AGO",
  "SEP",
  "OCT",
  "NOV",
  "DIC",
] as const;

/** ¿El formulario deja elegir el tipo? Sin configuración (servidor anterior), no. */
export const esTipoElegible = (
  configuracion: ConfiguracionIdOperativo | null | undefined,
): configuracion is ConfiguracionIdOperativo =>
  configuracion?.modo === "TIPO_ELEGIBLE";

/** Los tipos activos en el orden en que se ofrecen. */
export const tiposActivos = (
  configuracion: Pick<ConfiguracionIdOperativo, "tipos">,
): TipoOperativo[] =>
  configuracion.tipos
    .filter((tipo) => tipo.activo)
    .sort((a, b) => a.orden - b.orden || a.codigo.localeCompare(b.codigo));

const cumpleInstitucionesExactas = (
  regla: ReglaTipoDefecto,
  institucionIds: readonly number[],
): boolean => {
  const elegidas = new Set(institucionIds);
  const esperadas = new Set(regla.institucionIds);
  if (esperadas.size === 0 || elegidas.size !== esperadas.size) return false;
  return [...esperadas].every((id) => elegidas.has(id));
};

/**
 * El tipo que se PROPONE para las instituciones elegidas: el de la regla (solo AMC → IC; cualquier
 * otra combinación → OC en el 7), o el primer activo si no hay regla o apunta a uno inactivo.
 */
export const tipoPorDefecto = (
  configuracion: ConfiguracionIdOperativo,
  institucionIds: readonly number[],
): string | null => {
  if (configuracion.modo !== "TIPO_ELEGIBLE") return null;
  const activos = tiposActivos(configuracion).map((tipo) => tipo.codigo);
  if (activos.length === 0) return null;
  const regla = configuracion.regla;
  if (!regla) return activos[0];
  const propuesto = cumpleInstitucionesExactas(regla, institucionIds)
    ? regla.tipoSiCumple
    : regla.tipoEnOtroCaso;
  return activos.includes(propuesto) ? propuesto : activos[0];
};

/** `PREFIJO-NNN-DD-MES-AAAA` a partir de una fecha `AAAA-MM-DD`. */
export const componerIdentificador = (
  prefijo: string,
  numero: number,
  fechaIso: string,
): string => {
  const [anio, mes, dia] = fechaIso.split("-");
  return `${prefijo}-${String(numero).padStart(3, "0")}-${dia}-${MESES[Number(mes) - 1]}-${anio}`;
};

/** La fecha de hoy como `AAAA-MM-DD` local, para los ejemplos de la administración. */
const hoyIso = (): string => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
};

/** «Prefijo fijo: OCF» o «Tipo elegible: OC / IC»: la columna «Id Operativo» de la tabla. */
export const describirIdOperativo = (
  formulario: Pick<FormularioAdmin, "idOperativo" | "prefijoMostrado">,
): string =>
  esTipoElegible(formulario.idOperativo)
    ? `Tipo elegible: ${tiposActivos(formulario.idOperativo)
        .map((tipo) => tipo.codigo)
        .join(" / ")}`
    : `Prefijo fijo: ${formulario.prefijoMostrado ?? "—"}`;

/** Un Id de ejemplo por cada prefijo que el formulario puede emitir hoy. */
export const ejemplosDeId = (
  formulario: Pick<FormularioAdmin, "idOperativo" | "prefijoMostrado">,
  fechaIso: string = hoyIso(),
): string[] => {
  const prefijos = esTipoElegible(formulario.idOperativo)
    ? tiposActivos(formulario.idOperativo).map((tipo) => tipo.codigo)
    : formulario.prefijoMostrado
      ? [formulario.prefijoMostrado]
      : [];
  return prefijos.map((prefijo) => componerIdentificador(prefijo, 1, fechaIso));
};

/**
 * La regla dicha en palabras: «Si las instituciones son solo AMC → IC; en cualquier otro caso → OC».
 * Las siglas salen del catálogo del formulario; una institución que ya no está se omite.
 */
export const textoDeLaRegla = (
  regla: ReglaTipoDefecto | null,
  instituciones: readonly { id: number; sigla: string }[],
): string => {
  if (!regla) return "Sin regla por defecto: se propone el primer tipo activo.";
  const siglas = regla.institucionIds
    .map((id) => instituciones.find((institucion) => institucion.id === id)?.sigla)
    .filter((sigla): sigla is string => Boolean(sigla));
  const lista = siglas.length > 0 ? siglas.join(" + ") : "las de la regla";
  return `Si las instituciones son solo ${lista} → ${regla.tipoSiCumple}; en cualquier otro caso → ${regla.tipoEnOtroCaso}.`;
};

/** El código de un tipo es un prefijo: de una a doce letras mayúsculas, como en el servidor. */
const PATRON_CODIGO = /^[A-Z]{1,12}$/;

/**
 * Lo que falta o sobra en una configuración del Id antes de enviarla (la misma forma que valida el
 * servidor; lo que depende de la base —códigos de otros formularios, tipos en uso— lo dice él).
 * `null` si está bien. En «Prefijo fijo» no hay nada que revisar.
 */
export const errorDeConfiguracionId = (
  configuracion: ConfiguracionIdOperativo,
): string | null => {
  if (configuracion.modo === "PREFIJO_FIJO") return null;
  const codigos = configuracion.tipos.map((tipo) => tipo.codigo);
  const invalido = codigos.find((codigo) => !PATRON_CODIGO.test(codigo));
  if (invalido !== undefined) {
    return `El código «${invalido}» no es válido: se escribe en mayúsculas, de una a doce letras.`;
  }
  const repetido = codigos.find((codigo, indice) => codigos.indexOf(codigo) !== indice);
  if (repetido !== undefined) return `El tipo ${repetido} está repetido.`;
  if (configuracion.tipos.some((tipo) => tipo.nombre.trim() === "")) {
    return "Cada tipo necesita un nombre.";
  }
  const activos = tiposActivos(configuracion).map((tipo) => tipo.codigo);
  if (activos.length === 0) return "Debe quedar al menos un tipo activo.";
  const regla = configuracion.regla;
  if (regla) {
    if (regla.institucionIds.length === 0) {
      return "La regla por defecto necesita al menos una institución.";
    }
    if (!activos.includes(regla.tipoSiCumple) || !activos.includes(regla.tipoEnOtroCaso)) {
      return "La regla por defecto solo puede proponer tipos activos.";
    }
  }
  return null;
};
