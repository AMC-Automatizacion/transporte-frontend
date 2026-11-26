/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Matriz de permisos
 * Archivo: accesoPorRol.spec.tsx
 * Responsabilidad: Fijar, pantalla por pantalla y rol por rol, qué ofrece el menú y qué abre la ruta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-13
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA MATRIZ DE PERMISOS APROBADA EL 2026-11-13, EN UNA TABLA.
 *
 *   · Registro y Mis operativos: los roles que llenan.
 *   · Jornada del Día: los que llenan, el Aprobador (solo su departamento) y la Dirección (lectura).
 *   · Matriz Consolidada, Órdenes de servicio y Reportes: solo la Dirección.
 *   · Administración: solo los roles de administración.
 *
 * Cada celda comprueba las dos puertas del navegador: que el menú ofrezca (o no) la entrada, y que
 * la ruta monte la pantalla o diga «Sin permiso». El 403 del servidor lo fijan las pruebas del
 * backend (`matriz.controller.spec.ts` y las guardas de órdenes y reportes). Los permisos salen de
 * `pruebas/permisos.ts`, el espejo de la semilla del servidor.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import RutaProtegida from "./RutaProtegida.tsx";
import { Content } from "../navbar/MenuDropdownParts.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import { pantallas, ROLES_REQUERIDOS, type Ruta } from "../../config/routes.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { User } from "../../interfaces/User.ts";
import { permisosDeRoles } from "../../pruebas/permisos.ts";

const usuario = (rol: RolDepartamental): User => ({
  userid: 0,
  usuFullName: "Persona de prueba",
  usuEmail: "prueba",
  rolCodes: [rol],
  permisos: permisosDeRoles([rol]),
  rolName: "Persona de prueba",
  token: "",
  actividades: [],
});

const conSesion = (rol: RolDepartamental, contenido: React.ReactNode) =>
  render(
    <UserContext.Provider
      value={{
        user: usuario(rol),
        establecerSesion: vi.fn(),
        estado: "conSesion",
        cerrarSesion: vi.fn(),
      }}
    >
      <MemoryRouter>{contenido}</MemoryRouter>
    </UserContext.Provider>,
  );

/** ¿La ruta monta la pantalla para ese rol? Con los mismos permisos y roles que `routes.tsx`. */
const abreLaRuta = (rol: RolDepartamental, ruta: Ruta): boolean => {
  const pantalla = pantallas.find((una) => una.path === ruta);
  const { unmount } = conSesion(
    rol,
    <RutaProtegida
      permisosPermitidos={[...(pantalla?.permisos ?? [])]}
      rolesRequeridos={ROLES_REQUERIDOS[ruta]}
    >
      <p>Pantalla montada</p>
    </RutaProtegida>,
  );
  const abre = screen.queryByText("Pantalla montada") !== null;
  if (!abre) expect(screen.getByText("Sin permiso")).toBeInTheDocument();
  unmount();
  return abre;
};

/** ¿El menú ofrece esa entrada? */
const enElMenu = (rol: RolDepartamental, etiqueta: string): boolean => {
  const { container, unmount } = conSesion(rol, <Content onNavigate={vi.fn()} />);
  const ofrece = within(container).queryByText(etiqueta) !== null;
  unmount();
  return ofrece;
};

const APROBADOR: RolDepartamental = "APROBADOR_DMIP_OPERATIVOS";
const DIRECCION: RolDepartamental = "DIRECTOR";
const LLENA: RolDepartamental = "DMIP_OPERATIVOS";
const ADMINISTRACION: RolDepartamental = "ADMINISTRADOR_DMIP";

/** [pantalla, entrada del menú, ruta, roles que la abren]. */
const MATRIZ: [string, string, Ruta, RolDepartamental[]][] = [
  ["Registro de operativo", "Registro de operativo", "cuadro/registro", [LLENA]],
  ["Mis operativos", "Mis operativos", "cuadro/mis-operativos", [LLENA]],
  ["Jornada del Día", "Jornada del Día", "cuadro/jornada", [LLENA, APROBADOR, DIRECCION]],
  ["Matriz Consolidada", "Matriz Consolidada", "cuadro/matriz", [DIRECCION]],
  ["Órdenes de servicio", "Órdenes de servicio", "cuadro/ordenes", [DIRECCION]],
  ["Reportes", "Reportes", "reportes", [DIRECCION]],
  ["Administración (Cuentas)", "Administración", "administracion/usuarios", [ADMINISTRACION]],
];

const ROLES = [APROBADOR, DIRECCION, LLENA, ADMINISTRACION];

describe("matriz de permisos · pantalla × rol (2026-11-13)", () => {
  describe.each(MATRIZ)("%s", (_pantalla, etiqueta, ruta, permitidos) => {
    it.each(ROLES)("%s: menú y ruta coinciden con la matriz aprobada", (rol) => {
      const debe = permitidos.includes(rol);

      expect(enElMenu(rol, etiqueta)).toBe(debe);
      expect(abreLaRuta(rol, ruta)).toBe(debe);
    });
  });

  it("el Aprobador solo ve la Jornada del Día en el menú del cuadro", () => {
    conSesion(APROBADOR, <Content onNavigate={vi.fn()} />);

    expect(screen.getByText("Jornada del Día")).toBeInTheDocument();
    for (const ajena of ["Matriz Consolidada", "Órdenes de servicio", "Reportes", "Registro de operativo"]) {
      expect(screen.queryByText(ajena)).toBeNull();
    }
  });
});
