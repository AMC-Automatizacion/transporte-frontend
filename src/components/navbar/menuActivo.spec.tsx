/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Navegación
 * Archivo: menuActivo.spec.tsx
 * Responsabilidad: Fijar que el ítem activo del menú lateral se anuncia con `aria-current="page"`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-16
 *
 * El aspecto del activo (fondo `--menu-activo`, barra y peso) vive en las hojas de estilo y se
 * comprueba mirando. Aquí se fija lo que un lector de pantalla necesita: que la opción de la ruta
 * actual, sea de primer nivel o de un grupo, diga que es la página actual, y que ninguna otra lo diga.
 * Lo pone `NavLink` solo; si alguien lo cambia por un `Link` o le pasa `aria-current` propio, cae.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { Content } from "./MenuDropdownParts.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { User } from "../../interfaces/User.ts";
import { permisosDeRoles } from "../../pruebas/permisos.ts";

const usuario: User = {
  userid: 0,
  usuFullName: "Persona de prueba",
  usuEmail: "prueba",
  rolCodes: ["DIRECTOR"],
  permisos: permisosDeRoles(["DIRECTOR"]),
  rolName: "Persona de prueba",
  token: "",
  actividades: [],
};

/** El menú cuelga de `/home`, como en `MainLayout`: sus rutas son relativas a ese tramo. */
const pintarEn = (ruta: string) =>
  render(
    <UserContext.Provider
      value={{ user: usuario, establecerSesion: vi.fn(), estado: "conSesion", cerrarSesion: vi.fn() }}
    >
      <MemoryRouter initialEntries={[ruta]}>
        <Routes>
          <Route path="/home" element={<Content onNavigate={vi.fn()} />}>
            <Route path="*" element={null} />
          </Route>
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>,
  );

const marcadosComoActuales = () =>
  screen.getAllByRole("link").filter((enlace) => enlace.getAttribute("aria-current") === "page");

describe("el ítem activo del menú lateral", () => {
  it("una opción de primer nivel lleva aria-current=page y ninguna otra", () => {
    pintarEn("/home/reportes");

    const reportes = screen.getByRole("link", { name: "Reportes" });
    expect(reportes).toHaveAttribute("aria-current", "page");
    expect(marcadosComoActuales()).toEqual([reportes]);
  });

  it("una opción dentro de un grupo lleva aria-current=page y ninguna otra", () => {
    pintarEn("/home/cuadro/jornada");

    const jornada = screen.getByRole("link", { name: "Jornada del Día" });
    expect(jornada).toHaveAttribute("aria-current", "page");
    expect(marcadosComoActuales()).toEqual([jornada]);
  });
});
