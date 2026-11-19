/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Homologación de roles
 * Archivo: rolesAuth.service.ts
 * Responsabilidad: Consumir la administración de la correspondencia con Auth central.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-19
 *
 * Todas las llamadas van por `httpClient`, nunca por `axios` directo: es donde viven la
 * cookie de sesión, la correlación y el tratamiento del 401.
 */

import { httpClient } from "../api/httpClient.ts";
import type {
  ActualizarRolAuth,
  BajaRolAuth,
  CrearRolAuth,
  PanoramaRolesAuth,
  RolAuth,
  RolesDisponiblesAuth,
  VerificacionIdAuth,
} from "../interfaces/RolAuth.ts";

const RUTA = "/administracion/roles-auth";

const consultar = async (): Promise<PanoramaRolesAuth> => {
  const { data } = await httpClient.get<PanoramaRolesAuth>(RUTA);
  return data;
};

const crear = async (datos: CrearRolAuth): Promise<RolAuth> => {
  const { data } = await httpClient.post<RolAuth>(RUTA, datos);
  return data;
};

const actualizar = async (
  idAuth: number,
  cambios: ActualizarRolAuth,
): Promise<RolAuth> => {
  const { data } = await httpClient.put<RolAuth>(`${RUTA}/${idAuth}`, cambios);
  return data;
};

const desactivar = async (idAuth: number): Promise<BajaRolAuth> => {
  const { data } = await httpClient.delete<BajaRolAuth>(`${RUTA}/${idAuth}`);
  return data;
};

/**
 * Los roles de Transporte en Auth sin correspondencia. El servidor los lee del API de Auth y los
 * guarda 60 s; `actualizar` (el botón «Actualizar» del combo) le pide volver a leerlos.
 */
const disponibles = async (
  actualizar = false,
): Promise<RolesDisponiblesAuth> => {
  const { data } = await httpClient.get<RolesDisponiblesAuth>(
    `${RUTA}/disponibles`,
    {
      params: actualizar ? { actualizar: 1 } : undefined,
    },
  );
  return data;
};

/** Qué es un id escrito a mano: disponible, ya registrado, inexistente o de otro módulo. */
const verificar = async (idAuth: number): Promise<VerificacionIdAuth> => {
  const { data } = await httpClient.get<VerificacionIdAuth>(
    `${RUTA}/verificar/${idAuth}`,
  );
  return data;
};

export const RolesAuthService = {
  consultar,
  disponibles,
  verificar,
  crear,
  actualizar,
  desactivar,
};
