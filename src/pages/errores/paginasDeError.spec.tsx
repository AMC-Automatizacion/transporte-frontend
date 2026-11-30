/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: paginasDeError.spec.tsx
 * Responsabilidad: Verificar las tres decisiones de las páginas de error: una ruta desconocida bajo
 *                  `/home` dice 404 (y fuera de `/home` sigue volviendo al inicio), sin permiso se
 *                  dice 403 con «Sin permiso», y un error al dibujar muestra la 500 sin tirar el resto
 *                  y se recupera al reintentar o al cambiar de ruta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Link, MemoryRouter, Route, Routes, useLocation, useRoutes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import LimiteDeError from "../../components/common/LimiteDeError.tsx";
import RutaProtegida from "../../components/common/RutaProtegida.tsx";
import { routes } from "../../config/routes.tsx";

vi.mock("../../hooks/useUser.ts", () => ({
  useUser: () => ({ estado: "conSesion", user: { rolCodes: ["DAF"], permisos: [] } }),
}));

/** Las rutas comodín reales de `routes.tsx`: la de dentro de `/home` y la de fuera. */
const comodinDeHome = routes
  .find((ruta) => ruta.path === "/home")
  ?.children?.find((ruta) => ruta.path === "*");
const comodinDeFuera = routes.find((ruta) => ruta.path === "*");

const Ubicacion = () => <p data-testid="ubicacion">{useLocation().pathname}</p>;

const ConRutas = () =>
  useRoutes([
    {
      path: "/home",
      children: [{ index: true, element: <Ubicacion /> }, { ...comodinDeHome }],
    },
    { ...comodinDeFuera },
  ]);

describe("404 · ruta desconocida", () => {
  it("bajo /home muestra la página no encontrada, sin redirigir", () => {
    render(
      <MemoryRouter initialEntries={["/home/no-existe"]}>
        <ConRutas />
      </MemoryRouter>,
    );

    expect(screen.getByText("Página no encontrada")).toBeInTheDocument();
    expect(screen.getByText("Error 404")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/home");
    expect(screen.queryByTestId("ubicacion")).toBeNull();
  });

  it("fuera de /home sigue volviendo al inicio", () => {
    render(
      <MemoryRouter initialEntries={["/reportes/personal"]}>
        <ConRutas />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("ubicacion")).toHaveTextContent("/home");
    expect(screen.queryByText("Página no encontrada")).toBeNull();
  });
});

describe("403 · sin permiso", () => {
  it("RutaProtegida no monta la pantalla y muestra la página «Sin permiso»", () => {
    render(
      <MemoryRouter>
        <RutaProtegida permisosPermitidos={["matriz:ver"]}>
          <p>Matriz</p>
        </RutaProtegida>
      </MemoryRouter>,
    );

    expect(screen.queryByText("Matriz")).toBeNull();
    expect(screen.getByText("Sin permiso")).toBeInTheDocument();
    expect(screen.getByText("Error 403")).toBeInTheDocument();
    expect(
      screen.getByText(/Su rol no tiene acceso a esta pantalla/),
    ).toBeInTheDocument();
  });
});

describe("500 · error inesperado al dibujar", () => {
  afterEach(() => vi.restoreAllMocks());

  /** Falla mientras `fallar` sea verdadero. */
  const Fragil = ({ fallar }: { fallar: boolean }) => {
    if (fallar) throw new Error("fallo de prueba");
    return <p>Pantalla sana</p>;
  };

  it("muestra la página 500 en lugar de la pantalla y «Reintentar» la vuelve a dibujar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Prueba = () => {
      const [fallar, setFallar] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setFallar(false)}>
            Corregir
          </button>
          <LimiteDeError claveReinicio="/home/a">
            <Fragil fallar={fallar} />
          </LimiteDeError>
        </>
      );
    };
    render(
      <MemoryRouter>
        <Prueba />
      </MemoryRouter>,
    );

    expect(screen.getByText("Algo salió mal")).toBeInTheDocument();
    expect(screen.getByText("Error 500")).toBeInTheDocument();
    // Lo de fuera del límite sigue en pie.
    expect(screen.getByRole("button", { name: "Corregir" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Corregir" }));
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(screen.getByText("Pantalla sana")).toBeInTheDocument();
  });

  it("al cambiar de ruta el límite se limpia y dibuja la pantalla nueva", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Marco = () => {
      const { pathname } = useLocation();
      return (
        <>
          <Link to="/home/b">Ir a B</Link>
          <LimiteDeError claveReinicio={pathname}>
            <Routes>
              <Route path="/home/a" element={<Fragil fallar />} />
              <Route path="/home/b" element={<p>Pantalla B</p>} />
            </Routes>
          </LimiteDeError>
        </>
      );
    };
    render(
      <MemoryRouter initialEntries={["/home/a"]}>
        <Marco />
      </MemoryRouter>,
    );

    expect(screen.getByText("Algo salió mal")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Ir a B" }));

    expect(screen.getByText("Pantalla B")).toBeInTheDocument();
    expect(screen.queryByText("Algo salió mal")).toBeNull();
  });
});
