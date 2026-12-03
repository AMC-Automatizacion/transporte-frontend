/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Planificar el día · Reporte de distribución
 * Archivo: distribucion.service.ts
 * Responsabilidad: Consumir el reporte «Distribución personal - vehicular»: la vista previa, el Excel
 *                  del día y del mes, el PDF y las notas y citas de taller de la jornada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 */

import httpClient from "../api/httpClient";
import type {
  ModeloDistribucion,
  NotaDistribucion,
  TipoNotaDistribucion,
} from "../interfaces/Distribucion";

const BASE = "/transporte/distribucion";

const modelo = async (fecha: string): Promise<ModeloDistribucion> => {
  const { data } = await httpClient.get<ModeloDistribucion>(`${BASE}/${fecha}`);
  return data;
};

const excelDelDia = async (fecha: string): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(`${BASE}/${fecha}/xlsx`, { responseType: "blob" });
  return data;
};

/** `mes` = AAAA-MM: una hoja por día con algo planificado. */
const excelDelMes = async (mes: string): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(`${BASE}/mes/${mes}/xlsx`, { responseType: "blob" });
  return data;
};

const pdfDelDia = async (fecha: string): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(`${BASE}/${fecha}/pdf`, { responseType: "blob" });
  return data;
};

const notas = async (fecha: string): Promise<NotaDistribucion[]> => {
  const { data } = await httpClient.get<NotaDistribucion[]>(`${BASE}/${fecha}/notas`);
  return data;
};

const agregarNota = async (
  fecha: string,
  nota: { tipo: TipoNotaDistribucion; conductor?: string | null; placa?: string | null; detalle: string },
): Promise<NotaDistribucion> => {
  const { data } = await httpClient.post<NotaDistribucion>(`${BASE}/${fecha}/notas`, nota);
  return data;
};

const quitarNota = async (id: number): Promise<void> => {
  await httpClient.delete(`${BASE}/notas/${id}`);
};

export const DistribucionService = {
  modelo,
  excelDelDia,
  excelDelMes,
  pdfDelDia,
  notas,
  agregarNota,
  quitarNota,
};
