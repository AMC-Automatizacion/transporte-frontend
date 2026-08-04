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

// type AccessTokenResolver = () => string | null;

export type HttpClientError = Error & {
  isHttpClientError: true;
  status?: number;
  code?: string;
  correlationId?: string;
  originalError: unknown;
};

// let resolveAccessToken: AccessTokenResolver = () => null;

// /**
//  * Función para registrar un resolver de token de acceso que será utilizado por el cliente HTTP para obtener el token de autenticación en cada solicitud. Esto permite que el cliente HTTP se mantenga desacoplado de la lógica de autenticación y pueda obtener el token dinámicamente, facilitando la integración con diferentes mecanismos de gestión de tokens en la aplicación.
//  * @param resolver función que resuelve el token de acceso
//  */
// export function registerAccessTokenResolver(resolver: AccessTokenResolver) {
//   resolveAccessToken = resolver;
// }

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

httpClient.interceptors.request.use((config) => {
  const headers = AxiosHeaders.from(config.headers);
  //TODO: Resolver como tomaría el token de acceso desde el login que esta en otro microservicio
  // const accessToken = resolveAccessToken();

  // if (accessToken && !headers.has("Authorization")) {
  //   headers.set("Authorization", `Bearer ${accessToken}`);
  // }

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