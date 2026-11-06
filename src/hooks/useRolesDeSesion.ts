/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Identidad del usuario
 * Archivo: useRolesDeSesion.ts
 * Responsabilidad: Nombrar los roles de la sesión para la barra superior y el panel de perfil.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL NOMBRE SALE DEL CATÁLOGO, CON RESPALDO LOCAL.
 *
 * `useCatalogoRoles` es la fuente de los nombres (ningún rol escrito en el frontend), pero
 * `GET /administracion/roles` exige `roles:ver` y solo lo tienen las cuentas de administración.
 * Por eso se consulta solo con ese permiso, y si el catálogo no responde —o la persona no puede
 * leerlo— se usa `NOMBRE_DIRECCION`. Nunca se muestra el código pelado (`DMIP_OPERATIVOS`).
 *
 * EL PRINCIPAL ES EL PRIMERO DE `rolCodes`, en el orden del servidor. La barra no conoce la
 * pantalla, y adivinar desde aquí el rol efectivo duplicaría la elección de `RolesGuard`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo } from "react";

import type { RolDepartamental } from "../config/env.ts";
import { useCatalogoRoles } from "./useCatalogoRoles.ts";
import { useUser } from "./useUser.ts";
import { NOMBRE_DIRECCION } from "../utils/personal.util.ts";

/** El permiso que abre `GET /administracion/roles`. */
const PERMISO_CATALOGO = "roles:ver";

export type RolesDeSesion = {
  /** El rol principal, nombrado; vacío sin sesión o sin roles. */
  principal: string;
  /** Todos, nombrados y en el orden de la sesión. */
  todos: string[];
  /**
   * El rol bajo el que trabaja una pantalla, nombrado: el primero de `rolesDeLaPantalla` que la
   * persona tenga —la misma elección que `useVentanaCarga` y `RolesGuard`— o, si no tiene
   * ninguno, el principal. Es lo que dice el chip «Perfil: …» de `EncabezadoPagina`.
   */
  rolDePantalla: (rolesDeLaPantalla: readonly string[]) => string;
};

export const useRolesDeSesion = (): RolesDeSesion => {
  const { user } = useUser();
  const { nombreDe } = useCatalogoRoles({
    // `?.` también en `permisos`: una sesión antigua puede no traerlos (`UserProvider` ya los
    // completa, pero este hook lo monta cada pantalla del Cuadro y no debe caerse por eso).
    consultar: user?.permisos?.includes(PERMISO_CATALOGO) ?? false,
  });

  return useMemo(() => {
    const codigos = user?.rolCodes ?? [];
    const nombrar = (codigo: RolDepartamental): string => {
      const delCatalogo = nombreDe(codigo);
      // `nombreDe` devuelve el código cuando no lo encuentra.
      return delCatalogo !== codigo
        ? delCatalogo
        : (NOMBRE_DIRECCION[codigo] ?? codigo);
    };
    const todos = codigos.map(nombrar);
    const principal = todos[0] ?? "";
    const rolDePantalla = (rolesDeLaPantalla: readonly string[]): string => {
      const elegido = rolesDeLaPantalla.find((rol): rol is RolDepartamental =>
        codigos.includes(rol as RolDepartamental),
      );
      return elegido ? nombrar(elegido) : principal;
    };
    return { principal, todos, rolDePantalla };
  }, [user, nombreDe]);
};
