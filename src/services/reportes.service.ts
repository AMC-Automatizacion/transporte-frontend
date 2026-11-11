/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: reportes.service.ts
 * Responsabilidad: Hablar con el generador de reportes y el centro de descargas del servidor. El
 *                  alcance y los permisos los decide él, nunca este cliente.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * Los archivos llegan por `httpClient` como `Blob` (con la sesión), no como enlace directo: un
 * `<a href>` al servidor no llevaría la identidad. El nombre lo da el servidor en
 * `Content-Disposition`; si no viene, se arma igual que allá.
 *
 * GENERADOR (2026-11-10): «Descargar ahora» lleva las columnas en orden y el CSV; el segundo plano,
 * el centro de descargas y las plantillas tienen sus propios endpoints.
 *
 * DUPLICADOS (2026-11-10): los dos modos llevan `plantillaId` y `repetir`. Si ya hay uno igual listo,
 * el servidor responde 409 `REPORTE_YA_LISTO`; `ejecucionRepetida` lo reconoce. Como la descarga
 * pide un `Blob`, el cuerpo de un error llega como `Blob`: `conCuerpoLeido` lo convierte en JSON
 * para que el mensaje del servidor se muestre tal cual (regla 7).
 */

import httpClient from "../api/httpClient";
import type {
  CentroDescargas,
  ConfiguracionReportes,
  EjecucionRepetida,
  EjecucionReporte,
  EstimacionReporte,
  FiltrosReporte,
  FormatoExportacion,
  NuevaPlantilla,
  OpcionesGeneracion,
  PlantillaReporte,
  TipoReporte,
} from "../interfaces/Reportes.ts";
import { cuerpoDeError } from "../utils/errorApi.util.ts";

type ErrorConRespuesta = { originalError?: { response?: { data?: unknown } } };

/** Un error de una petición `blob` trae el cuerpo JSON como `Blob`: se lee y se reemplaza. */
export const conCuerpoLeido = async (fallo: unknown): Promise<unknown> => {
  const respuesta = (fallo as ErrorConRespuesta | null)?.originalError?.response;
  if (respuesta && respuesta.data instanceof Blob) {
    try {
      respuesta.data = JSON.parse(await respuesta.data.text()) as unknown;
    } catch {
      // No era JSON: queda como estaba y el mensaje será el genérico.
    }
  }
  return fallo;
};

/** La ejecución lista que ya tiene esa configuración, si el fallo es el 409 `REPORTE_YA_LISTO`. */
export const ejecucionRepetida = (fallo: unknown): EjecucionRepetida | null => {
  const cuerpo = cuerpoDeError(fallo as Parameters<typeof cuerpoDeError>[0]);
  if (cuerpo?.codigo !== "REPORTE_YA_LISTO") return null;
  const ejecucion = (cuerpo.detalles as { ejecucion?: EjecucionRepetida } | undefined)?.ejecucion;
  return ejecucion && typeof ejecucion.id === "string" ? ejecucion : null;
};

/** `plantillaId` y `repetir` como parámetros de consulta, sin los vacíos. */
const parametrosDeOpciones = (opciones: OpcionesGeneracion): Record<string, string> => ({
  ...(opciones.plantillaId !== undefined ? { plantillaId: String(opciones.plantillaId) } : {}),
  ...(opciones.repetir ? { repetir: "true" } : {}),
});

/** Los filtros (y las columnas) como parámetros de consulta, sin los vacíos. */
export const parametrosDe = (
  filtros: FiltrosReporte,
  columnas?: readonly string[],
): Record<string, string> => ({
  ...Object.fromEntries(
    Object.entries(filtros)
      .filter(([, valor]) => valor !== undefined && valor !== null && valor !== "")
      .map(([clave, valor]) => [clave, String(valor)]),
  ),
  ...(columnas ? { columnas: columnas.join(",") } : {}),
});

/** El nombre del archivo de `Content-Disposition`, o el que arma el servidor. */
export const nombreDeDescarga = (
  cabecera: string | undefined,
  tipo: TipoReporte,
  filtros: FiltrosReporte,
  formato: FormatoExportacion,
): string => {
  const dado = cabecera?.match(/filename="([^"]+)"/)?.[1];
  if (dado) return dado;
  const periodo =
    filtros.desde === filtros.hasta ? filtros.desde : `${filtros.desde}-al-${filtros.hasta}`;
  return `reporte-${tipo}-${periodo}.${formato}`;
};

const configuracion = async (): Promise<ConfiguracionReportes> =>
  (await httpClient.get<ConfiguracionReportes>("/reportes/configuracion")).data;

const estimar = async (
  tipo: TipoReporte,
  formato: FormatoExportacion,
  filtros: FiltrosReporte,
  columnas: readonly string[],
  signal?: AbortSignal,
): Promise<EstimacionReporte> =>
  (
    await httpClient.get<EstimacionReporte>("/reportes/estimacion", {
      params: { tipo, formato, ...parametrosDe(filtros, columnas) },
      signal,
    })
  ).data;

/** «Descargar ahora» (hasta 31 días): el archivo también queda en el centro de descargas. */
const exportar = async (
  tipo: TipoReporte,
  formato: FormatoExportacion,
  filtros: FiltrosReporte,
  columnas: readonly string[],
  opciones: OpcionesGeneracion = {},
): Promise<{ archivo: Blob; nombre: string }> => {
  const respuesta = await httpClient
    .get<Blob>(`/reportes/${tipo}/${formato}`, {
      params: { ...parametrosDe(filtros, columnas), ...parametrosDeOpciones(opciones) },
      responseType: "blob",
    })
    .catch(async (fallo: unknown) => Promise.reject(await conCuerpoLeido(fallo)));
  const cabecera = respuesta.headers["content-disposition"] as string | undefined;
  return {
    archivo: respuesta.data,
    nombre: nombreDeDescarga(cabecera, tipo, filtros, formato),
  };
};

const encolar = async (
  pedido: {
    tipo: TipoReporte;
    formato: FormatoExportacion;
    filtros: FiltrosReporte;
    columnas: readonly string[];
  } & OpcionesGeneracion,
): Promise<EjecucionReporte> =>
  (await httpClient.post<EjecucionReporte>("/reportes/ejecuciones", pedido)).data;

const centro = async (): Promise<CentroDescargas> =>
  (await httpClient.get<CentroDescargas>("/reportes/ejecuciones")).data;

/** El archivo de una ejecución lista; `nombrePorDefecto` si el servidor no lo dice. */
const descargar = async (
  id: string,
  nombrePorDefecto = "reporte",
): Promise<{ archivo: Blob; nombre: string }> => {
  const respuesta = await httpClient
    .get<Blob>(`/reportes/ejecuciones/${id}/archivo`, { responseType: "blob" })
    .catch(async (fallo: unknown) => Promise.reject(await conCuerpoLeido(fallo)));
  const cabecera = respuesta.headers["content-disposition"] as string | undefined;
  return {
    archivo: respuesta.data,
    nombre: cabecera?.match(/filename="([^"]+)"/)?.[1] ?? nombrePorDefecto,
  };
};

const reintentar = async (id: string): Promise<EjecucionReporte> =>
  (await httpClient.post<EjecucionReporte>(`/reportes/ejecuciones/${id}/reintentar`)).data;

const cancelar = async (id: string): Promise<EjecucionReporte> =>
  (await httpClient.post<EjecucionReporte>(`/reportes/ejecuciones/${id}/cancelar`)).data;

const quitar = async (id: string): Promise<void> => {
  await httpClient.delete(`/reportes/ejecuciones/${id}`);
};

const quitarCaducados = async (): Promise<number> =>
  (await httpClient.post<{ quitados: number }>("/reportes/ejecuciones/quitar-caducados")).data
    .quitados;

const marcarVistas = async (): Promise<void> => {
  await httpClient.post("/reportes/ejecuciones/vistas");
};

const plantillas = async (): Promise<PlantillaReporte[]> =>
  (await httpClient.get<PlantillaReporte[]>("/reportes/plantillas")).data;

const crearPlantilla = async (nueva: NuevaPlantilla): Promise<PlantillaReporte> =>
  (await httpClient.post<PlantillaReporte>("/reportes/plantillas", nueva)).data;

const quitarPlantilla = async (id: number): Promise<void> => {
  await httpClient.delete(`/reportes/plantillas/${id}`);
};

export const ReportesService = {
  configuracion,
  estimar,
  exportar,
  encolar,
  centro,
  descargar,
  reintentar,
  cancelar,
  quitar,
  quitarCaducados,
  marcarVistas,
  plantillas,
  crearPlantilla,
  quitarPlantilla,
};
