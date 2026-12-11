/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobar y firmar el cuadro
 * Archivo: aprobacionCuadro.util.ts
 * Responsabilidad: Los textos del modal «Aprobar cuadro»: por qué todavía no se firma, la línea y el
 *   distintivo de cada departamento, los que faltan, el primer apellido, las iniciales y las fechas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * El cuadro se firma desde «Listo para aprobar» (`APROBADO`), al que llega cuando cierran las
 * ventanas de carga de los departamentos y después la de la DAF.
 *
 * MODAL SEGÚN EL PROTOTIPO (2026-11-23, plan `transporte-backend/docs/PLAN-aprobar-cuadro-modal.md`
 * F4 y F5): cada departamento dice «Aprobado por Navarrete · 9:51 AM · 3 operativos», «Enviado a
 * Salazar · en revisión · 1 operativo» o «Sin Aprobador · no registró operativos», con su distintivo
 * en una línea. Los sin Aprobador no cuentan ni bloquean: lo decide el servidor (`pendiente`).
 */

import type {
  EstadoCuadro,
  EstadoDepartamentoResumen,
  ResumenAprobacionCuadro,
} from "../interfaces/CuadroDiario.ts";
import { formatHora12 } from "./horario.util.ts";

type DepartamentoResumen = ResumenAprobacionCuadro["departamentos"][number];

const ZONA = "America/Guayaquil";

/** Por qué el cuadro todavía no se firma; `null` si su estado ya lo admite. */
export function motivoCuadroNoListo(estado: EstadoCuadro): string | null {
  if (estado === "BORRADOR") {
    return "El cuadro sigue en carga: el registro de algún departamento está abierto. Se podrá aprobar cuando las áreas aprueben y la DAF finalice el transporte.";
  }
  if (estado === "EN_TRANSPORTE") {
    return "La DAF todavía no finaliza el transporte. Se podrá aprobar cuando lo finalice en «Planificar el día».";
  }
  return null;
}

/** Partículas que van con el primer apellido: «De La Guerra», «Del Pozo». */
const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y", "san", "santa", "da", "di", "van", "von"]);

/**
 * El primer apellido de un nombre escrito apellidos primero, como el servidor: «Navarrete Jungal
 * Franklin Fernando» → «Navarrete»; «De La Guerra Portugal Lider Franklin» → «De La Guerra».
 */
export function primerApellido(nombre: string): string {
  const tomadas: string[] = [];
  for (const palabra of nombre.trim().split(/\s+/).filter(Boolean)) {
    tomadas.push(palabra);
    if (!PARTICULAS.has(palabra.toLocaleLowerCase("es"))) break;
  }
  return tomadas.join(" ");
}

/** «DL»: la inicial de las dos primeras palabras, para el avatar del firmante. */
export const iniciales = (nombre: string): string =>
  nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toLocaleUpperCase("es") ?? "")
    .join("");

/** «9:51 AM» en hora de Quito (12 h desde el Design System de Ejecución, 2026-11-26). */
export const horaCorta = (instante: string): string => formatHora12(new Date(instante));

/** «24/11/2026 2:05 PM» en hora de Quito. */
export const fechaHoraCorta = (instante: string): string => {
  const fecha = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(instante));
  return `${fecha} ${horaCorta(instante)}`;
};

/** «2026-11-24» → «24/11/2026». */
export const fechaDeCalendario = (fecha: string): string =>
  `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

/** «1 operativo», «3 operativos». */
const operativos = (cantidad: number): string => `${cantidad} ${cantidad === 1 ? "operativo" : "operativos"}`;

/** La línea bajo el nombre de cada departamento. */
export function lineaDeDepartamento(fila: DepartamentoResumen): string {
  const aprobadores = fila.aprobadores.map(primerApellido).join(", ");
  if (!fila.conAprobador) {
    return fila.operativos === 0
      ? "Sin Aprobador · no registró operativos"
      : `Sin Aprobador · no requiere aprobación · ${operativos(fila.operativos)}`;
  }
  if (fila.operativos === 0) return `Sin operativos · ${aprobadores || "Aprobador asignado"}`;
  switch (fila.estado) {
    case "APROBADO":
      return [
        fila.aprobadoPor ? `Aprobado por ${primerApellido(fila.aprobadoPor)}` : "Aprobado",
        fila.aprobadoEn ? horaCorta(fila.aprobadoEn) : null,
        operativos(fila.operativos),
      ]
        .filter(Boolean)
        .join(" · ");
    case "EN_REVISION":
      return `Enviado a ${aprobadores || "su Aprobador"} · en revisión · ${operativos(fila.operativos)}`;
    case "DEVUELTO":
      return `Devuelta por ${fila.devueltoPor ? primerApellido(fila.devueltoPor) : aprobadores || "su Aprobador"} · ${operativos(fila.operativos)}`;
    default:
      return `Sin enviar a ${aprobadores || "su Aprobador"} · ${operativos(fila.operativos)}`;
  }
}

/** El distintivo de cada estado, con símbolo y palabra (regla 6). */
export const DISTINTIVO_DEPARTAMENTO: Record<
  EstadoDepartamentoResumen,
  { texto: string; familia: "exito" | "info" | "aviso" | "neutro" }
> = {
  APROBADO: { texto: "✓ Aprobado", familia: "exito" },
  EN_REVISION: { texto: "⟳ En revisión", familia: "info" },
  DEVUELTO: { texto: "↩ Devuelta", familia: "aviso" },
  BORRADOR: { texto: "✎ Sin enviar", familia: "aviso" },
  SIN_INFORMACION: { texto: "Sin información", familia: "neutro" },
  SIN_APROBADOR: { texto: "No requiere", familia: "neutro" },
};

/** Los nombres de los departamentos que impiden firmar: «DMIT · Instrucción». */
export const departamentosPendientes = (resumen: Pick<ResumenAprobacionCuadro, "departamentos">): string[] =>
  resumen.departamentos.filter((fila) => fila.pendiente).map((fila) => fila.nombre);

/**
 * El bloqueo por transporte (flujo secuencial, 2026-12-11): «La DAF aún no carga conductor y vehículo
 * en 3 operativos: OCPMO-001, OCL-001 y OCF-002.». Muestra hasta cinco identificadores.
 */
export function textoEsperaDaf(operativos: readonly string[]): string {
  const muestra = operativos.slice(0, 5);
  const resto = operativos.length - muestra.length;
  const lista = resto > 0 ? `${muestra.join(", ")} y ${resto} más` : listaConY(muestra);
  const cuantos = operativos.length === 1 ? "un operativo" : `${operativos.length} operativos`;
  return `La DAF aún no carga conductor y vehículo en ${cuantos}: ${lista}.`;
}

/** «DMIT · Instrucción», «A y B», «A, B y C». */
export const listaConY = (nombres: readonly string[]): string =>
  nombres.length <= 1
    ? (nombres[0] ?? "")
    : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
