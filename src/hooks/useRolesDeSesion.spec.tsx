/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Identidad del usuario
 * Archivo: useRolesDeSesion.spec.tsx
 * Responsabilidad: Fijar qué rol dice el chip «Perfil: …» de cada pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-06
 *
 * POR QUÉ EXISTE. Hasta el 2026-11-06 las cinco pantallas del Cuadro pasaban `user.rolName` al
 * chip, y ese campo guarda el NOMBRE de la persona: se leía «Perfil: De La Guerra Portugal Lider
 * Franklin». Ahora el chip dice el rol bajo el que trabaja la pantalla.
 */

import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useRolesDeSesion } from "./useRolesDeSesion.ts";
import { UserContext } from "../context/UserContext.tsx";
import { ROLES_DE_CARGA, type RolDepartamental } from "../config/env.ts";
import type { User } from "../interfaces/User.ts";

const conRoles = (rolCodes: RolDepartamental[]) => {
  const user: User = {
    userid: 1,
    usuFullName: "De La Guerra Portugal Lider Franklin",
    usuEmail: "prueba",
    rolCodes,
    permisos: [],
    rolName: "De La Guerra Portugal Lider Franklin",
    token: "",
    actividades: [],
  };
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <UserContext.Provider
      value={{ user, establecerSesion: vi.fn(), estado: "conSesion", cerrarSesion: vi.fn() }}
    >
      {children}
    </UserContext.Provider>
  );
  return renderHook(() => useRolesDeSesion(), { wrapper: envoltorio }).result.current;
};

describe("el rol que dice el chip «Perfil: …»", () => {
  it("es el primero de los roles de la pantalla que la persona tiene, no su nombre", () => {
    const roles = conRoles(["DIRECTOR", "DMIP_INSPECCIONES", "DMIP_OPERATIVOS"]);

    // ROLES_DE_CARGA va en el orden del servidor: Operativos antes que Inspecciones.
    expect(roles.rolDePantalla(ROLES_DE_CARGA)).toBe("DMIP Operativos");
    expect(roles.rolDePantalla(["DIRECTOR"])).toBe("Dirección");
  });

  it("si no tiene ninguno de la pantalla, es el principal de la sesión", () => {
    const roles = conRoles(["DAF", "ADMINISTRADOR_DAF"]);

    expect(roles.rolDePantalla(ROLES_DE_CARGA)).toBe("DAF");
    expect(roles.principal).toBe("DAF");
  });
});
