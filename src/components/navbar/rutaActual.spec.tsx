/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Barra superior
 * Archivo: rutaActual.spec.tsx
 * Responsabilidad: Fijar que la barra superior muestra la ruta de la pantalla abierta
 *                  («Reportes / Generar reporte») y «SIGOC» cuando no hay ninguna.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 */

import { render, screen } from "@testing-library/react";
import { useState, type FC } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import EncabezadoPagina from "../common/EncabezadoPagina.tsx";
import Navbar from "./Navbar.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { User } from "../../interfaces/User.ts";
import { RutaActualProvider } from "../../providers/RutaActualProvider.tsx";
import { ThemeProvider } from "../../providers/ThemeProvider.tsx";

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

/** Una pantalla que se puede cerrar, para ver que la ruta se retira al salir. */
const Pantalla: FC = () => {
  const [abierta, setAbierta] = useState(true);
  return abierta ? (
    <>
      <EncabezadoPagina modulo="Reportes" titulo="Generar reporte" />
      <button type="button" onClick={() => setAbierta(false)}>
        Salir
      </button>
    </>
  ) : null;
};

const montar = (conPantalla: boolean) =>
  render(
    <UserContext.Provider
      value={{
        user: USUARIO,
        establecerSesion: vi.fn(),
        estado: "conSesion",
        cerrarSesion: vi.fn(),
      }}
    >
      <ThemeProvider>
        <MemoryRouter>
          <RutaActualProvider>
            <Navbar isSidebarOpen={false} onToggleSidebar={vi.fn()} />
            {conPantalla && <Pantalla />}
          </RutaActualProvider>
        </MemoryRouter>
      </ThemeProvider>
    </UserContext.Provider>,
  );

describe("la barra superior muestra la ruta actual", () => {
  beforeEach(() => {
    // Sin tema guardado, el proveedor consultaría `matchMedia`, que jsdom no trae.
    window.localStorage.setItem("sigoc-theme", "light");
  });

  it("con una pantalla abierta dice «Reportes / Generar reporte», y al salir vuelve a SIGOC", async () => {
    montar(true);
    const ruta = await screen.findByRole("navigation", { name: "Ruta actual" });
    expect(ruta).toHaveTextContent("Reportes/Generar reporte");
    expect(screen.queryByText("SIGOC")).toBeNull();
    screen.getByRole("button", { name: "Salir" }).click();
    expect(await screen.findByText("SIGOC")).toBeInTheDocument();
  });

  it("sin pantalla que la publique, «SIGOC»", () => {
    montar(false);
    expect(screen.getByText("SIGOC")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Ruta actual" })).toBeNull();
  });
});
