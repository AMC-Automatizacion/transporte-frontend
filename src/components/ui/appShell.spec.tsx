/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Design System de Ejecución · estructura
 * Archivo: appShell.spec.tsx
 * Responsabilidad: Fijar las decisiones de la barra superior: «Conectado» solo con sesión válida
 *                  (D9) y sin migas de pan aunque la pantalla tenga su cabecera (D10); y que el
 *                  armazón pinte el contenido con su «Saltar al contenido».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Reemplaza a `navbar/rutaActual.spec.tsx` (2026-11-10), que fijaba la ruta «Reportes / Generar
 * reporte» en la barra: D10 la retiró.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import HeaderPage from "./HeaderPage.tsx";
import Navbar from "../navbar/Navbar.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { EstadoSesion } from "../../context/UserContext.tsx";
import type { User } from "../../interfaces/User.ts";
import AppShell from "./AppShell.tsx";
import Topbar from "./Topbar.tsx";

const USUARIO: User = {
  userid: 1,
  usuFullName: "Persona de prueba",
  usuEmail: "prueba",
  rolCodes: ["DIRECTOR"],
  permisos: [],
  rolName: "Persona de prueba",
  token: "",
  actividades: [],
};

const conSesion = (estado: EstadoSesion, user: User | null) =>
  render(
    <UserContext.Provider value={{ user, establecerSesion: vi.fn(), estado, cerrarSesion: vi.fn() }}>
      <MemoryRouter>
        <Navbar isSidebarOpen={false} onToggleSidebar={vi.fn()} />
        <HeaderPage kicker="Reportes" titulo="Generar reporte" />
      </MemoryRouter>
    </UserContext.Provider>,
  );

describe("la barra superior", () => {
  it("con sesión dice «Conectado» y la marca, sin migas de pan aunque haya cabecera", () => {
    conSesion("conSesion", USUARIO);
    const barra = document.querySelector<HTMLElement>(".app-topbar");
    if (!barra) throw new Error("No está la barra superior");
    expect(barra).toHaveTextContent("SIGOC");
    expect(barra).toHaveTextContent("Conectado");
    expect(barra).not.toHaveTextContent("Generar reporte");
    expect(screen.queryByRole("navigation", { name: "Ruta actual" })).toBeNull();
  });

  it("sin sesión válida no dice «Conectado»", () => {
    render(<Topbar conectado={false} />);
    expect(screen.getByText("SIGOC")).toBeInTheDocument();
    expect(screen.queryByText("Conectado")).toBeNull();
  });
});

describe("AppShell", () => {
  it("pinta la barra, el contenido y el enlace para saltar al contenido", () => {
    render(
      <AppShell
        barraSuperior={<Topbar conectado />}
        menuFijo={<nav aria-label="Menú principal" />}
        menuFlotante={null}
        menuAbierto
        plegado={false}
        onCerrarMenu={vi.fn()}
        idMenuFlotante="menu-flotante"
      >
        <p>Contenido</p>
      </AppShell>,
    );
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toHaveAttribute("href", "#contenido-principal");
    expect(screen.getByRole("main")).toHaveTextContent("Contenido");
    expect(screen.getByRole("navigation", { name: "Menú principal" })).toBeInTheDocument();
  });
});
