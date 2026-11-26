/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: rolesDeSesion.spec.ts
 * Responsabilidad: Fijar que la barra superior nombra al Aprobador con su departamento.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Desde el 2026-11-13 el departamento ES el rol (uno de los tres Aprobadores): el nombre ya lo trae.
 */

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useRolesDeSesion } from "./useRolesDeSesion.ts";

vi.mock("./useUser.ts", () => ({
  useUser: () => ({
    user: {
      rolCodes: ["APROBADOR_DMIP_OPERATIVOS", "APROBADOR_DMIT_INSTRUCCION"],
      apruebaDepartamentos: ["DMIP_OPERATIVOS", "DMIT_INSTRUCTOR"],
      permisos: [],
    },
  }),
}));
vi.mock("./useCatalogoRoles.ts", () => ({
  useCatalogoRoles: () => ({ nombreDe: (codigo: string) => codigo }),
}));

describe("useRolesDeSesion · el Aprobador", () => {
  it("se nombra «Aprobador · <departamento>», uno por cada rol", () => {
    const { result } = renderHook(() => useRolesDeSesion());

    expect(result.current.principal).toBe("Aprobador · DMIP · Unidad de Operativos");
    expect(result.current.todos).toEqual([
      "Aprobador · DMIP · Unidad de Operativos",
      "Aprobador · DMIT · Instrucción",
    ]);
  });
});
