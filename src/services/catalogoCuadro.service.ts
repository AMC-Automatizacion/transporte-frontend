/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Formularios y catálogos
 * Archivo: catalogoCuadro.service.ts
 * Responsabilidad: Consumir los formularios permitidos, sus catálogos y las ventanas.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * LA LISTA DE FORMULARIOS LLEGA YA FILTRADA POR EL SERVIDOR (PER-01). Aquí no se filtra
 * nada por rol: si la interfaz recortara una lista completa, bastaría con no recortarla
 * para ver los formularios de otro departamento.
 */

import httpClient from "../api/httpClient";
import type {
  CatalogosFormulario,
  EstadoVentana,
  Formulario,
  PuntoEncuentro,
  Zonal,
} from "../interfaces/Formulario";

/** `GET /formularios/permitidos`. Los que el rol puede abrir, con su acceso. */
const listarPermitidos = async (): Promise<Formulario[]> => {
  const { data } = await httpClient.get<Formulario[]>("/formularios/permitidos");
  return data;
};

/** `GET /formularios/:codigo/catalogos`. Puntos, tipos e instituciones delimitados. */
const obtenerCatalogos = async (
  codigo: string,
): Promise<CatalogosFormulario> => {
  const { data } = await httpClient.get<CatalogosFormulario>(
    `/formularios/${codigo}/catalogos`,
  );
  return data;
};

/**
 * `GET /formularios/:codigo/zonales/:zonalId/puntos`. RN-17.
 *
 * El punto depende de la zonal elegida, y esa dependencia la resuelve el servidor: es la
 * matriz zonal ↔ punto que sigue pendiente de validación (PV-01).
 */
const obtenerPuntos = async (
  codigo: string,
  zonalId: number,
): Promise<PuntoEncuentro[]> => {
  const { data } = await httpClient.get<PuntoEncuentro[]>(
    `/formularios/${codigo}/zonales/${zonalId}/puntos`,
  );
  return data;
};

/** `GET /zonales`. Las once filas: las diez zonales más el ámbito distrital. */
const listarZonales = async (): Promise<Zonal[]> => {
  const { data } = await httpClient.get<Zonal[]>("/zonales");
  return data;
};

/**
 * `GET /ventanas/estado`. Si el rol puede escribir ahora, y hasta cuándo.
 *
 * No lleva parámetro de rol: el servidor lo resuelve de la identidad. Pedirlo permitiría
 * consultar la ventana de otro departamento, que no es asunto de este.
 */
const obtenerMiVentana = async (): Promise<EstadoVentana> => {
  const { data } = await httpClient.get<EstadoVentana>("/ventanas/estado");
  return data;
};

export const CatalogoCuadroService = {
  listarPermitidos,
  obtenerCatalogos,
  obtenerPuntos,
  listarZonales,
  obtenerMiVentana,
};
