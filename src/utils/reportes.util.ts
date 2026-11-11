/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: reportes.util.ts
 * Responsabilidad: Las reglas puras del generador: periodo y sus atajos, filtros en la URL,
 *                  validación del rango, columnas y los textos del centro de descargas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * GENERADOR (2026-11-10). Una sola ruta, `/home/reportes`, con el tipo en la URL (`?tipo=`). Los
 * ayudantes de los gráficos (ejes, series, variaciones) salieron con la pantalla de gráficos.
 *
 * EL RANGO SE VALIDA AQUÍ Y EN EL SERVIDOR con el mismo tope (`REPORTES_RANGO_MAX_DIAS`, que la
 * pantalla lee de `/reportes/configuracion`): aquí para avisar antes, allá porque es la regla.
 */

import type {
  AlcanceReporte,
  ColumnaCatalogo,
  Departamento,
  EjecucionReporte,
  EstadoEjecucion,
  FiltrosReporte,
  FormatoExportacion,
  PeriodoPlantilla,
  TipoReporte,
} from "../interfaces/Reportes.ts";
import type { Zonal } from "../interfaces/Formulario.ts";
import { hoyEnGuayaquil } from "./flota.util.ts";
import { sumarDias } from "./jornada.util.ts";

/** La pantalla única del generador y del centro de descargas. */
export const RUTA_REPORTES = "/home/reportes";

/** El centro de descargas filtrado en «Listos» (lo abre la campana). */
export const RUTA_CENTRO_LISTOS = `${RUTA_REPORTES}?centro=LISTO`;

/** Los cuatro reportes, en el orden del control segmentado. */
export const TIPOS_REPORTE: readonly TipoReporte[] = [
  "operativos",
  "personal",
  "transporte",
  "zonas",
];

/** El nombre corto de cada reporte (control segmentado). */
export const NOMBRE_TIPO: Record<TipoReporte, string> = {
  operativos: "Operativos",
  personal: "Personal",
  transporte: "Transporte",
  zonas: "Zonas",
};

/** El nombre largo (centro de descargas, plantillas, resumen). */
export const TITULO_REPORTE: Record<TipoReporte, string> = {
  operativos: "Operativos",
  personal: "Personal y carga",
  transporte: "Transporte",
  zonas: "Zonas",
};

/** El permiso de cada reporte (el mismo que exige el servidor). */
export const PERMISO_REPORTE: Record<TipoReporte, string> = {
  operativos: "reportes:operativos",
  personal: "reportes:personal",
  transporte: "reportes:transporte",
  zonas: "reportes:zonas",
};

export const PERMISOS_REPORTES: readonly string[] = Object.values(PERMISO_REPORTE);

/** Nombre de cada departamento. */
export const NOMBRE_DEPARTAMENTO: Record<Departamento, string> = {
  DMIP_OPERATIVOS: "DMIP · Operativos",
  DMIP_INSPECCIONES: "DMIP · Inspecciones",
  DMIT_INSTRUCTOR: "DMIT · Instrucción",
};

export const DEPARTAMENTOS: readonly Departamento[] = [
  "DMIP_OPERATIVOS",
  "DMIP_INSPECCIONES",
  "DMIT_INSTRUCTOR",
];

/** Lo que dice cada formato en su tarjeta. */
export const FORMATOS: readonly {
  id: FormatoExportacion;
  sigla: string;
  nombre: string;
  detalle: string;
}[] = [
  { id: "pdf", sigla: "PDF", nombre: "PDF", detalle: "Para imprimir" },
  { id: "xlsx", sigla: "XLSX", nombre: "Excel", detalle: "Excel, con filtros" },
  { id: "csv", sigla: "CSV", nombre: "CSV", detalle: "Datos planos" },
];

export const SIGLA_FORMATO: Record<FormatoExportacion, string> = {
  pdf: "PDF",
  xlsx: "XLSX",
  csv: "CSV",
};

// ─── Periodo ─────────────────────────────────────────────────────────────────

/** Los atajos del periodo: los mismos periodos relativos que guarda una plantilla. */
export type AtajoPeriodo = PeriodoPlantilla;

export const ATAJOS_PERIODO: readonly { id: AtajoPeriodo; nombre: string }[] = [
  { id: "hoy", nombre: "Hoy" },
  { id: "semana", nombre: "Esta semana" },
  { id: "mes", nombre: "Este mes" },
  { id: "ultimos90", nombre: "Últimos 90 días" },
];

export const NOMBRE_ATAJO: Record<AtajoPeriodo, string> = Object.fromEntries(
  ATAJOS_PERIODO.map((a) => [a.id, a.nombre]),
) as Record<AtajoPeriodo, string>;

/** Día de la semana de una fecha de calendario: 0 = domingo. En UTC: la fecha no tiene huso. */
const diaDeLaSemana = (fecha: string): number => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
};

/** El periodo de un atajo. La semana va de lunes a domingo, como el cuadro. */
export const periodoDeAtajo = (
  atajo: AtajoPeriodo,
  hoy: string = hoyEnGuayaquil(),
): { desde: string; hasta: string } => {
  switch (atajo) {
    case "hoy":
      return { desde: hoy, hasta: hoy };
    case "semana": {
      const lunes = sumarDias(hoy, -((diaDeLaSemana(hoy) + 6) % 7));
      return { desde: lunes, hasta: sumarDias(lunes, 6) };
    }
    case "mes": {
      const primero = `${hoy.slice(0, 8)}01`;
      const siguiente = sumarDias(primero, 32);
      return {
        desde: primero,
        hasta: sumarDias(`${siguiente.slice(0, 8)}01`, -1),
      };
    }
    case "ultimos90":
      return { desde: sumarDias(hoy, -89), hasta: hoy };
  }
};

/** El atajo que corresponde a un periodo, si alguno coincide (para marcarlo activo). */
export const atajoDelPeriodo = (
  desde: string,
  hasta: string,
  hoy: string = hoyEnGuayaquil(),
): AtajoPeriodo | null =>
  ATAJOS_PERIODO.find((atajo) => {
    const periodo = periodoDeAtajo(atajo.id, hoy);
    return periodo.desde === desde && periodo.hasta === hasta;
  })?.id ?? null;

const enDias = (fecha: string): number => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return Date.UTC(anio, mes - 1, dia) / 86_400_000;
};

/** Días del periodo, los dos extremos inclusive (0 o menos si «Hasta» es anterior). */
export const diasDelPeriodo = (desde: string, hasta: string): number =>
  enDias(hasta) - enDias(desde) + 1;

/** Por qué el periodo no sirve, con el texto de la referencia; `null` si sirve. */
export const motivoDelPeriodo = (desde: string, hasta: string, maxDias: number): string | null => {
  const dias = diasDelPeriodo(desde, hasta);
  if (dias <= 0) return "La fecha «Hasta» debe ser igual o posterior a «Desde».";
  if (dias > maxDias) {
    return `El período tiene ${dias} días: el máximo es ${maxDias}. Acorte el rango o divídalo en dos reportes.`;
  }
  return null;
};

/** El motivo corto para el botón bloqueado. */
export const bloqueoDelPeriodo = (desde: string, hasta: string, maxDias: number): string | null => {
  const dias = diasDelPeriodo(desde, hasta);
  if (dias <= 0) return "La fecha «Hasta» es anterior a «Desde».";
  if (dias > maxDias) return `El período supera los ${maxDias} días.`;
  return null;
};

/** «12 días de 92» o «Rango inválido». */
export const textoDias = (desde: string, hasta: string, maxDias: number): string => {
  const dias = diasDelPeriodo(desde, hasta);
  if (dias <= 0) return "Rango inválido";
  return `${dias} ${dias === 1 ? "día" : "días"} de ${maxDias}`;
};

// ─── Filtros en la URL ───────────────────────────────────────────────────────

const esFecha = (valor: string | null): valor is string =>
  valor !== null && /^\d{4}-\d{2}-\d{2}$/.test(valor);

const entero = (valor: string | null): number | undefined => {
  const numero = Number(valor);
  return valor && Number.isInteger(numero) && numero > 0 ? numero : undefined;
};

const esDepartamento = (valor: string | null): valor is Departamento =>
  valor !== null && (DEPARTAMENTOS as readonly string[]).includes(valor);

export const esTipoReporte = (valor: string | null): valor is TipoReporte =>
  valor !== null && (TIPOS_REPORTE as readonly string[]).includes(valor);

/** Los filtros leídos de la URL; sin periodo válido, «Este mes». */
export const filtrosDesdeUrl = (
  busqueda: URLSearchParams,
  hoy: string = hoyEnGuayaquil(),
): FiltrosReporte => {
  const desde = busqueda.get("desde");
  const hasta = busqueda.get("hasta");
  const periodo = esFecha(desde) && esFecha(hasta) ? { desde, hasta } : periodoDeAtajo("mes", hoy);
  const departamento = busqueda.get("departamento");
  return {
    ...periodo,
    departamento: esDepartamento(departamento) ? departamento : undefined,
    formularioId: entero(busqueda.get("formulario")),
    zonaId: entero(busqueda.get("zona")),
  };
};

/** El tipo y los filtros escritos como búsqueda de la URL (con los nombres cortos de la URL). */
export const urlDeFiltros = (tipo: TipoReporte, filtros: FiltrosReporte): URLSearchParams => {
  const busqueda = new URLSearchParams({
    tipo,
    desde: filtros.desde,
    hasta: filtros.hasta,
  });
  if (filtros.departamento) busqueda.set("departamento", filtros.departamento);
  if (filtros.formularioId) busqueda.set("formulario", String(filtros.formularioId));
  if (filtros.zonaId) busqueda.set("zona", String(filtros.zonaId));
  return busqueda;
};

/** «01/11/2026» a partir de «2026-11-01». */
export const fechaCorta = (fecha: string): string =>
  `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

/** «01/10 – 31/10/2026». */
export const periodoCorto = (desde: string, hasta: string): string =>
  desde === hasta ? fechaCorta(desde) : `${fechaCorta(desde).slice(0, 5)} – ${fechaCorta(hasta)}`;

/**
 * El resumen de los filtros activos: «Operativos · 01/11/2026 – 30/11/2026 · Todos los
 * departamentos · Todas las zonales · Todos los formularios».
 */
export const resumenFiltros = (
  tipo: TipoReporte,
  filtros: FiltrosReporte,
  alcance: AlcanceReporte | null,
  zonales: readonly Zonal[],
): string => {
  const formulario = alcance?.formularios.find((f) => f.id === filtros.formularioId);
  const zonal = zonales.find((z) => z.id === filtros.zonaId);
  return [
    TITULO_REPORTE[tipo],
    `${fechaCorta(filtros.desde)} – ${fechaCorta(filtros.hasta)}`,
    filtros.departamento ? NOMBRE_DEPARTAMENTO[filtros.departamento] : "Todos los departamentos",
    zonal ? zonal.nombre : filtros.zonaId ? `Zonal ${filtros.zonaId}` : "Todas las zonales",
    formulario
      ? `${formulario.numero} · ${formulario.codigo}`
      : filtros.formularioId
        ? `Formulario ${filtros.formularioId}`
        : "Todos los formularios",
  ].join(" · ");
};

// ─── Columnas ────────────────────────────────────────────────────────────────

export const columnasPorDefecto = (catalogo: readonly ColumnaCatalogo[]): string[] =>
  catalogo.filter((c) => c.porDefecto).map((c) => c.clave);

/** Mueve una columna `delta` posiciones (−1 sube, +1 baja); fuera de rango, igual. */
export const moverColumna = (lista: readonly string[], indice: number, delta: number): string[] => {
  const destino = indice + delta;
  if (destino < 0 || destino >= lista.length) return [...lista];
  const nueva = [...lista];
  [nueva[indice], nueva[destino]] = [nueva[destino], nueva[indice]];
  return nueva;
};

/** Las columnas de una plantilla que todavía existen en el catálogo, en su orden. */
export const columnasVigentes = (
  claves: readonly string[],
  catalogo: readonly ColumnaCatalogo[],
): string[] => claves.filter((clave) => catalogo.some((c) => c.clave === clave));

// ─── Centro de descargas ─────────────────────────────────────────────────────

/** Los filtros del centro, con su conteo. «En proceso» = en cola o generándose. */
export type FiltroCentro = "todos" | "proceso" | "LISTO" | "FALLIDO" | "CADUCADO";

export const FILTROS_CENTRO: readonly { id: FiltroCentro; nombre: string }[] = [
  { id: "todos", nombre: "Todos" },
  { id: "proceso", nombre: "En proceso" },
  { id: "LISTO", nombre: "Listos" },
  { id: "FALLIDO", nombre: "Fallidos" },
  { id: "CADUCADO", nombre: "Caducados" },
];

export const enProceso = (estado: EstadoEjecucion): boolean =>
  estado === "EN_COLA" || estado === "GENERANDO";

export const pasaFiltroCentro = (estado: EstadoEjecucion, filtro: FiltroCentro): boolean =>
  filtro === "todos" || (filtro === "proceso" ? enProceso(estado) : estado === filtro);

export const esFiltroCentro = (valor: string | null): valor is FiltroCentro =>
  FILTROS_CENTRO.some((f) => f.id === valor);

/**
 * El nombre de una ejecución: su `titulo` del servidor («Semanal norte», «Operativos · Zonal
 * Norte»). El periodo NO va: tiene su columna en el centro (2026-11-10).
 */
export const nombreDeEjecucion = (e: Pick<EjecucionReporte, "titulo" | "tipo">): string =>
  e.titulo.trim() || TITULO_REPORTE[e.tipo];

/** «412 KB», «1,2 MB»; sin tamaño, «—». */
export const tamanoLegible = (bytes: number | null): string => {
  if (bytes === null) return "—";
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toLocaleString("es-EC", { maximumFractionDigits: 1 })} MB`;
};

const horaEnQuito = (momento: Date): string =>
  new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(momento);

/** «Hoy 09:42», «Ayer 17:03» o «01/11/2026», en la hora de Quito. */
export const momentoCorto = (iso: string, ahora: Date = new Date()): string => {
  const momento = new Date(iso);
  const dia = hoyEnGuayaquil(momento);
  const hoy = hoyEnGuayaquil(ahora);
  if (dia === hoy) return `Hoy ${horaEnQuito(momento)}`;
  if (dia === sumarDias(hoy, -1)) return `Ayer ${horaEnQuito(momento)}`;
  return fechaCorta(dia);
};

/** «Vence en 7 días», «Vence hoy», «Caducó el 08/11» o «—». */
export const textoCaducidad = (e: EjecucionReporte, ahora: Date = new Date()): string => {
  if (!e.caducaEn) return "—";
  const dia = hoyEnGuayaquil(new Date(e.caducaEn));
  if (e.estado === "CADUCADO") return `Caducó el ${fechaCorta(dia).slice(0, 5)}`;
  if (e.estado !== "LISTO") return "—";
  const faltan = diasDelPeriodo(hoyEnGuayaquil(ahora), dia) - 1;
  if (faltan <= 0) return "Vence hoy";
  return `Vence en ${faltan} ${faltan === 1 ? "día" : "días"}`;
};

/** «~1.240 filas · 86 KB». */
export const textoEstimacion = (filas: number, bytes: number): string =>
  `~${filas.toLocaleString("es-EC")} ${filas === 1 ? "fila" : "filas"} · ${tamanoLegible(bytes)}`;

/** Cada cuánto se consulta el centro mientras hay reportes en proceso. */
export const INTERVALO_SONDEO_MS = 10_000;

/** Los que pasaron de «en proceso» a terminados entre dos lecturas (para avisar). */
export const recienTerminados = (
  antes: readonly EjecucionReporte[],
  ahora: readonly EjecucionReporte[],
): EjecucionReporte[] => {
  const enCursoAntes = new Set(antes.filter((e) => enProceso(e.estado)).map((e) => e.id));
  return ahora.filter(
    (e) => enCursoAntes.has(e.id) && (e.estado === "LISTO" || e.estado === "FALLIDO"),
  );
};
