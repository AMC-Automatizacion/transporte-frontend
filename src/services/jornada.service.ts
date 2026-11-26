/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: jornada.service.ts
 * Responsabilidad: Consultar la jornada del día para el rol que la pide.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * LA CONSULTA Y, DESDE EL 2026-11-12, EL EXCEL. Nada más contra su propio endpoint.
 *
 * No hay PDF —es de la Dirección, RN-44 y RN-47— ni cierre de cuadro. El Excel lo decidió el
 * usuario el 2026-11-12 y lleva solo lo que el rol ve en pantalla. La
 * escritura de esta pantalla es el personal, y va por `operativo.service.ts`, que ya
 * tiene `asignarPersonal` y `retirarPersonal` con todas sus comprobaciones.
 *
 * EL ROL NO VIAJA EN LA PETICIÓN. Lo resuelve el servidor desde la sesión; mandarlo desde
 * aquí dejaría que cualquiera pidiera la jornada «como Director».
 */

import httpClient from "../api/httpClient.ts";
import type { RolDepartamental } from "../config/env.ts";
import type { Jornada } from "../interfaces/Jornada.ts";

/**
 * `GET /jornada/:fecha`. `departamento` (2026-11-13) elige cuál mira quien aprueba o llena más de
 * uno; sin él, el servidor toma el primero que aprueba.
 */
const consultarJornada = async (
  fecha: string,
  departamento: RolDepartamental | "" = "",
): Promise<Jornada> => {
  const { data } = await httpClient.get<Jornada>(`/jornada/${fecha}`, {
    params: departamento ? { departamento } : {},
  });
  return data;
};

/**
 * `GET /jornada/:fecha/exportar` (2026-11-12). El libro Resumen · Jornada · Datos con los
 * formularios del rol; `formulario` (código) lo limita al filtro de la pantalla.
 */
const exportarJornada = async (
  fecha: string,
  formulario = "",
  departamento: RolDepartamental | "" = "",
): Promise<Blob> => {
  const { data } = await httpClient.get<Blob>(`/jornada/${fecha}/exportar`, {
    params: {
      ...(formulario ? { formulario } : {}),
      ...(departamento ? { departamento } : {}),
    },
    responseType: "blob",
  });
  return data;
};

export const JornadaService = {
  consultarJornada,
  exportarJornada,
};
