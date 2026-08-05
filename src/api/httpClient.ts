/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: HTTP
 * Archivo: httpClient.ts
 * Responsabilidad: Provee el cliente HTTP centralizado para consumo de APIs.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-27
 */

import axios, { AxiosHeaders } from "axios";
import { env } from "../config/env";
import { CORRELATION_ID_HEADER, createCorrelationId } from "./correlationId";

export type HttpClientError = Error & {
  isHttpClientError: true;
  status?: number;
  code?: string;
  correlationId?: string;
  originalError: unknown;
};

/**
 * Función para obtener el valor de un header específico, normalizando los headers si es necesario.
 * @param headers headers del request
 * @param headerName nombre del header a obtener
 * @returns valor del header o undefined si no existe
 */
function getHeaderValue(headers: unknown, headerName: string) {
  if (!headers) {
    return undefined;
  }

  const normalizedHeaders = AxiosHeaders.from(headers as AxiosHeaders);
  const headerValue = normalizedHeaders.get(headerName);

  return typeof headerValue === "string" ? headerValue : undefined;
}

/**
 * Función para normalizar errores provenientes del cliente HTTP, asegurando que tengan una estructura consistente y contengan información relevante como el status, código de error y correlation ID para facilitar el manejo de errores en la aplicación.
 * @param error error http client
 * @returns error
 */
function normalizeHttpClientError(error: unknown): HttpClientError {
  if (axios.isAxiosError(error)) {
    const normalizedError = new Error(error.message) as HttpClientError;
    const responseCorrelationId = getHeaderValue(
      error.response?.headers,
      CORRELATION_ID_HEADER,
    );
    const requestCorrelationId = getHeaderValue(
      error.config?.headers,
      CORRELATION_ID_HEADER,
    );

    normalizedError.name = "HttpClientError";
    normalizedError.isHttpClientError = true;
    normalizedError.status = error.response?.status;
    normalizedError.code = error.code;
    normalizedError.correlationId =
      responseCorrelationId ?? requestCorrelationId;
    normalizedError.originalError = error;

    return normalizedError;
  }

  if (error instanceof Error) {
    const normalizedError = error as HttpClientError;

    normalizedError.isHttpClientError = true;
    normalizedError.originalError = error;

    return normalizedError;
  }

  const normalizedError = new Error(
    "Unexpected HTTP client error",
  ) as HttpClientError;

  normalizedError.name = "HttpClientError";
  normalizedError.isHttpClientError = true;
  normalizedError.originalError = error;

  return normalizedError;
}

/**
 * Cliente HTTP centralizado utilizando Axios, configurado con una base URL, timeout y headers por defecto. Incluye interceptores para agregar automáticamente el token de autenticación y un correlation ID a cada solicitud, así como para normalizar los errores de respuesta en una estructura consistente.
 */
export const httpClient = axios.create({
  baseURL: `${env.apiBaseUrl}/api/v1`,
  timeout: 5000,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * PENDIENTE DE LA ETAPA E12 · identidad real.
 *
 * Aquí se registrará el resolutor de token contra el microservicio de identidad, y se
 * añadirá la cabecera `Authorization`. Mientras tanto el backend resuelve la identidad
 * con `x-usuario-prueba`, que **este cliente todavía no envía**: la primera pantalla
 * que consuma la API (M-21) debe añadirla tomándola del perfil de `UserProvider`, o
 * toda petición recibirá 401. Está registrado en CODE_REVIEW.md como hallazgo I-01.
 *
 * El código de ejemplo que ocupaba este lugar estaba comentado desde marzo. Se retiró:
 * el código comentado no se compila, no se prueba y envejece sin que nadie lo note.
 */
httpClient.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);

  // El identificador de correlación enlaza la petición completa, desde el clic del
  // usuario hasta la consulta a la base. Ver docs/FASE4-arquitectura-tecnica.md §12.3.
  if (!headers.has(CORRELATION_ID_HEADER)) {
    headers.set(CORRELATION_ID_HEADER, createCorrelationId());
  }

  config.headers = headers;
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeHttpClientError(error)),
);

export default httpClient;