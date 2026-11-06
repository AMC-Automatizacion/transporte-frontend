/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Barra de navegación
 * Archivo: navbar.spec.tsx
 * Responsabilidad: Fijar que la barra muestra quién está en la sesión y con qué rol, que ese bloque
 *                  abre el panel de perfil y que el interruptor de tema cambia el tema de verdad.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-06
 *
 * POR QUÉ EXISTE. El 2026-11-06 el interruptor se comentó al alinear el aspecto con Ejecución y
 * el panel quedó con «Acerca de», «Versión» y «Cerrar sesión» bajo una línea vacía. Se restauró
 * por decisión del negocio; esta prueba evita que vuelva a desaparecer sin que nadie lo note.
 *
 * EL CATÁLOGO DE ROLES SE CACHEA EN EL MÓDULO (`useCatalogoRoles`): la prueba que lo llena va al
 * final, para que las anteriores vean el respaldo de `NOMBRE_DIRECCION`.
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Navbar from "./Navbar.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import { ThemeProvider } from "../../providers/ThemeProvider.tsx";
import { CatalogoRolesService } from "../../services/catalogoRoles.service.ts";
import type { User } from "../../interfaces/User.ts";

const usuario: User = {
  userid: 14,
  usuFullName: "Persona de Prueba",
  usuEmail: "prueba",
  rolCodes: ["DMIP_OPERATIVOS", "DIRECTOR"],
  permisos: [],
  rolName: "Persona de Prueba",
  token: "",
  actividades: [],
};

const pintar = (sesion: User = usuario) =>
  render(
    <UserContext.Provider
      value={{ user: sesion, establecerSesion: vi.fn(), estado: "conSesion", cerrarSesion: vi.fn() }}
    >
      <ThemeProvider>
        <MemoryRouter>
          <Navbar isSidebarOpen={false} onToggleSidebar={vi.fn()} />
        </MemoryRouter>
      </ThemeProvider>
    </UserContext.Provider>,
  );

const botonPerfil = () => screen.getByRole("button", { name: /^Perfil de / });

describe("la barra superior y el panel de perfil", () => {
  beforeEach(() => {
    // Sin nada guardado, el proveedor consultaría `matchMedia`, que jsdom no trae.
    window.localStorage.setItem("sigoc-theme", "light");
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("la barra muestra el nombre y el rol principal, y el resto en el title", () => {
    pintar();
    const boton = botonPerfil();

    expect(within(boton).getByText("Persona de Prueba")).toHaveAttribute("title", "Persona de Prueba");
    const rol = within(boton).getByText("DMIP Operativos");
    expect(rol).toHaveAttribute("title", "DMIP Operativos · Dirección");
    // Orden: el texto va antes que el avatar con las iniciales.
    expect(boton.textContent).toBe("Persona de PruebaDMIP OperativosPD");
  });

  it("sin roles:ver no consulta el catálogo y nombra con el respaldo local", () => {
    const consultar = vi.spyOn(CatalogoRolesService, "consultar");
    pintar();

    expect(consultar).not.toHaveBeenCalled();
    expect(within(botonPerfil()).queryByText("DMIP_OPERATIVOS")).not.toBeInTheDocument();
  });

  it("al pulsar el bloque se abre el panel con usuario, rol, tema y opciones", async () => {
    pintar();
    const boton = botonPerfil();
    expect(boton).toHaveAttribute("aria-haspopup", "menu");
    expect(boton).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(within(boton).getByText("Persona de Prueba"));

    expect(boton).toHaveAttribute("aria-expanded", "true");
    // El panel va en un portal sobre `document.body`.
    const panel = document.body.querySelector<HTMLElement>(".app-profile-panel");
    if (!panel) throw new Error("El panel de perfil no se abrió");
    expect(within(panel).getByText("Usuario")).toBeInTheDocument();
    expect(within(panel).getByText("Persona de Prueba")).toBeInTheDocument();
    expect(within(panel).getByText("DMIP Operativos · Dirección")).toBeInTheDocument();
    expect(within(panel).getByText("Tema")).toBeInTheDocument();
    expect(within(panel).getByText("Claro")).toBeInTheDocument();
    for (const opcion of ["Acerca de", "Versión", "Cerrar sesión"]) {
      expect(within(panel).getByRole("button", { name: opcion })).toBeInTheDocument();
    }
  });

  it("el interruptor cambia data-theme en <html> y se recuerda al recargar", async () => {
    const { unmount } = pintar();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    await userEvent.click(botonPerfil());
    const aOscuro = screen.getByRole("button", { name: "Cambiar a tema oscuro" });
    expect(aOscuro).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(aOscuro);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem("sigoc-theme")).toBe("dark");

    // «Recargar»: se desmonta todo y se vuelve a montar con lo guardado.
    unmount();
    document.documentElement.removeAttribute("data-theme");
    pintar();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    await userEvent.click(botonPerfil());
    const aClaro = screen.getByRole("button", { name: "Cambiar a tema claro" });
    expect(aClaro).toHaveAttribute("aria-pressed", "true");
    expect(
      within(aClaro.closest(".app-profile-panel-theme") as HTMLElement).getByText("Oscuro"),
    ).toBeInTheDocument();
  });

  it("con roles:ver nombra el rol con el catálogo del servidor", async () => {
    vi.spyOn(CatalogoRolesService, "consultar").mockResolvedValue([
      { codigo: "ADMINISTRADOR", nombre: "Administrador", asignable: false },
      { codigo: "DIRECTOR", nombre: "Director", asignable: true },
    ]);
    pintar({ ...usuario, rolCodes: ["ADMINISTRADOR", "DIRECTOR"], permisos: ["roles:ver"] });

    expect(await within(botonPerfil()).findByText("Administrador")).toHaveAttribute(
      "title",
      "Administrador · Director",
    );
  });
});
