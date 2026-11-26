/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: reportesAcceso.spec.tsx
 * Responsabilidad: Fijar quién entra a Reportes (por ahora solo la Dirección) en el menú, en la ruta
 *                  y en la campana del centro de descargas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * Decisión del negocio (2026-11-09): la reportería es SOLO de la Dirección. Los permisos se derivan
 * de los roles con el espejo de la semilla del servidor (`pruebas/permisos.ts`), así que si alguien
 * vuelve a sembrarlos a otro rol, cae aquí. Que ruta y menú declaren lo mismo lo fija
 * `config/rolesDeAdministracion.spec.ts`.
 *
 * GENERADOR (2026-11-10): una sola ruta (`/home/reportes`) y una sola entrada de menú, que abren con
 * cualquiera de los cuatro permisos. Las rutas de las cuatro pestañas viejas redirigen con su tipo.
 *
 * POR ROL, ADEMÁS DEL PERMISO (2026-11-10): hace falta DIRECTOR (`config/reportes.ts`, espejo del
 * servidor). Un permiso de reportes concedido a otro rol desde «Permisos por rol» no abre nada.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import RutaProtegida from "../common/RutaProtegida.tsx";
import Navbar from "../navbar/Navbar.tsx";
import { Content } from "../navbar/MenuDropdownParts.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import { ROLES_REQUERIDOS, pantallas, routes } from "../../config/routes.tsx";
import { CENTRO_VACIO, CentroDescargasContext } from "../../context/CentroDescargasContext.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { User } from "../../interfaces/User.ts";
import { permisosDeRoles } from "../../pruebas/permisos.ts";
import { ThemeProvider } from "../../providers/ThemeProvider.tsx";
import { CampanaService } from "../../services/campana.service.ts";

vi.mock("../../services/campana.service.ts", () => ({
  CampanaService: {
    listar: vi.fn().mockResolvedValue({ atencion: [], hoy: [], anteriores: { total: 0, sinLeer: 0, items: [] }, masEnVerTodas: 0, sinLeer: 0 }),
    marcarLeida: vi.fn(),
    marcarLeidas: vi.fn(),
    todas: vi.fn(),
  },
}));

const PANEL_VACIO = { atencion: [], hoy: [], anteriores: { total: 0, sinLeer: 0, items: [] }, masEnVerTodas: 0, sinLeer: 0 };

const usuario = (rolCodes: RolDepartamental[], permisosExtra: string[] = []): User => ({
  userid: 1,
  usuFullName: "Persona de prueba",
  usuEmail: "prueba",
  rolCodes,
  permisos: [...permisosDeRoles(rolCodes), ...permisosExtra],
  rolName: "Persona de prueba",
  token: "",
  actividades: [],
});

const conSesion = (user: User, contenido: ReactNode) => (
  <UserContext.Provider
    value={{ user, establecerSesion: vi.fn(), estado: "conSesion", cerrarSesion: vi.fn() }}
  >
    {contenido}
  </UserContext.Provider>
);

const menu = (roles: RolDepartamental[], permisosExtra: string[] = []) =>
  render(
    conSesion(
      usuario(roles, permisosExtra),
      <MemoryRouter>
        <Content onNavigate={vi.fn()} />
      </MemoryRouter>,
    ),
  );

const PANTALLA = pantallas.find((p) => p.path === "reportes");

/** Abre la ruta de Reportes con su guarda real, la de `routes.tsx` (permisos y roles). */
const abrir = (roles: RolDepartamental[], permisosExtra: string[] = []) => {
  if (!PANTALLA) throw new Error("No existe la ruta reportes");
  return render(
    conSesion(
      usuario(roles, permisosExtra),
      <MemoryRouter initialEntries={["/home/reportes"]}>
        <Routes>
          <Route path="/home" element={<p>Inicio</p>} />
          <Route
            path="/home/reportes"
            element={
              <RutaProtegida
                permisosPermitidos={[...PANTALLA.permisos]}
                rolesRequeridos={ROLES_REQUERIDOS.reportes}
              >
                <p>Pantalla de reportes</p>
              </RutaProtegida>
            }
          />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

const UrlActual = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="URL actual">{`${pathname}${search}`}</output>;
};

describe("Reportes · por ahora solo la Dirección", () => {
  it("una sola ruta, que abre con cualquiera de los cuatro permisos", () => {
    expect(pantallas.filter((p) => p.path.startsWith("reportes"))).toHaveLength(1);
    expect([...(PANTALLA?.permisos ?? [])]).toEqual([
      "reportes:operativos",
      "reportes:personal",
      "reportes:transporte",
      "reportes:zonas",
    ]);
  });

  it("la Dirección ve «Reportes» en el menú como UNA entrada, sin subentradas", () => {
    menu(["DIRECTOR"]);
    expect(screen.getByText("Reportes")).toBeInTheDocument();
    for (const viejo of ["Personal y carga", "Zonas"]) {
      expect(screen.queryByText(viejo)).toBeNull();
    }
  });

  it.each<RolDepartamental[]>([
    ["DMIP_INSPECCIONES"],
    ["DAF"],
    ["DMIP_OPERATIVOS"],
    ["DMIT_INSTRUCTOR"],
  ])("%s sin DIRECTOR no ve «Reportes» en el menú", (rol) => {
    menu([rol]);
    expect(screen.queryByText("Reportes")).toBeNull();
  });

  it("con DIRECTOR y un rol departamental ve «Reportes»", () => {
    menu(["DIRECTOR", "DMIP_INSPECCIONES"]);
    expect(screen.getByText("Reportes")).toBeInTheDocument();
  });

  it("si «Permisos por rol» le concede un reporte a otro rol, sin DIRECTOR la entrada NO aparece", () => {
    menu(["DMIP_INSPECCIONES"], ["reportes:zonas"]);
    expect(screen.queryByText("Reportes")).toBeNull();
  });

  it("ruta y menú exigen el rol DIRECTOR además del permiso", () => {
    expect(ROLES_REQUERIDOS.reportes).toEqual(["DIRECTOR"]);
    const { unmount } = abrir(["DAF"], ["reportes:operativos"]);
    expect(screen.queryByText("Pantalla de reportes")).toBeNull();
    unmount();
  });

  it("la ruta rechaza a DMIP_INSPECCIONES y a la DAF, y abre para la Dirección", () => {
    for (const rol of ["DMIP_INSPECCIONES", "DAF"] as const) {
      const { unmount } = abrir([rol]);
      expect(screen.queryByText("Pantalla de reportes")).toBeNull();
      expect(screen.getByText("Sin permiso")).toBeInTheDocument();
      unmount();
    }
    abrir(["DIRECTOR"]);
    expect(screen.getByText("Pantalla de reportes")).toBeInTheDocument();
  });

  it.each(["operativos", "personal", "transporte", "zonas"])(
    "la ruta vieja /home/reportes/%s lleva al generador con su tipo",
    (tipo) => {
      const hijas = routes.find((r) => r.path === "/home")?.children ?? [];
      const redireccion = hijas.find((r) => r.path === `reportes/${tipo}`);
      render(
        <MemoryRouter initialEntries={[`/home/reportes/${tipo}`]}>
          <Routes>
            <Route path={`/home/reportes/${tipo}`} element={redireccion?.element} />
            <Route path="/home/reportes" element={<UrlActual />} />
          </Routes>
        </MemoryRouter>,
      );
      expect(screen.getByLabelText("URL actual")).toHaveTextContent(`/home/reportes?tipo=${tipo}`);
    },
  );
});

describe("la campana del centro de descargas", () => {
  beforeEach(() => {
    // Sin tema guardado, el proveedor consultaría `matchMedia`, que jsdom no trae.
    window.localStorage.setItem("sigoc-theme", "light");
  });

  const barra = (habilitado: boolean, noVistos = 0) =>
    render(
      conSesion(
        usuario(["DIRECTOR"]),
        <ThemeProvider>
          <CentroDescargasContext.Provider
            value={{
              habilitado,
              centro: { ...CENTRO_VACIO, noVistos },
              cargando: false,
              error: null,
              refrescar: vi.fn(),
            }}
          >
            <MemoryRouter initialEntries={["/home"]}>
              <Routes>
                <Route
                  path="*"
                  element={
                    <>
                      <Navbar isSidebarOpen={false} onToggleSidebar={vi.fn()} />
                      <UrlActual />
                    </>
                  }
                />
              </Routes>
            </MemoryRouter>
          </CentroDescargasContext.Provider>
        </ThemeProvider>,
      ),
    );

  /*
    UNA SOLA CAMPANA (2026-11-13). Quien tiene reportes ya no pierde los avisos de la aprobación:
    la campana suma los reportes listos y los avisos, y «Reportes listos» es su primera línea.
  */
  it("con reportes listos sin ver, los cuenta y su línea lleva al centro filtrado en «Listos»", async () => {
    vi.mocked(CampanaService.listar).mockResolvedValue(PANEL_VACIO);
    barra(true, 2);
    const campana = await screen.findByRole("button", { name: "Notificaciones: 2 sin leer" });
    expect(campana).toHaveTextContent("2");
    await userEvent.click(campana);
    await userEvent.click(screen.getByRole("button", { name: /Reportes listos: 2 sin ver/ }));
    expect(screen.getByLabelText("URL actual")).toHaveTextContent("/home/reportes?centro=LISTO");
  });

  it("la Dirección que además llena ve la devolución de su jornada en la campana", async () => {
    // Desde el 2026-11-19 `GET /campana` trae el panel y el número sale de `sinLeer`.
    // Desde el 2026-11-23 la devolución sin resolver va en «Requiere su atención».
    vi.mocked(CampanaService.listar).mockResolvedValue({
      ...PANEL_VACIO,
      atencion: [
        {
          id: 6,
          texto: "Navarrete devolvió la jornada",
          enlace: "/cuadro/jornada",
          leida: false,
          leidaEn: null,
          motivoCierre: null,
          creadaEn: "2026-11-13T20:28:39.025Z",
          tipo: "DEVUELTO",
          detalle: "DMIP · Unidad de Operativos · jornada 14/11 · «3 observaciones»",
          requiereAccion: true,
          fechaJornada: "2026-11-14",
          departamento: "DMIP_OPERATIVOS",
          departamentoCorto: "Operativos",
          eventos: 1,
          anteriores: [],
        },
      ],
      sinLeer: 1,
    });
    barra(true, 0);

    const campana = await screen.findByRole("button", { name: "Notificaciones: 1 sin leer" });
    // El número va DENTRO de la campana y anclado a ella: sin `relative` caía en la esquina de la barra.
    expect(campana).toHaveClass("relative");
    expect(campana).toHaveTextContent("1");
    await userEvent.click(campana);
    await userEvent.click(screen.getByRole("button", { name: /Navarrete devolvió la jornada/ }));
    expect(screen.getByLabelText("URL actual")).toHaveTextContent("/home/cuadro/jornada");
  });

  it("sin nada por ver, no muestra número", async () => {
    vi.mocked(CampanaService.listar).mockResolvedValue(PANEL_VACIO);
    barra(true, 0);
    expect(await screen.findByRole("button", { name: "Notificaciones" })).not.toHaveTextContent(/\d/);
  });

  it("para quien no tiene reportes, la campana no ofrece la línea de reportes", async () => {
    vi.mocked(CampanaService.listar).mockResolvedValue(PANEL_VACIO);
    barra(false);
    await userEvent.click(await screen.findByRole("button", { name: "Notificaciones" }));
    expect(screen.queryByRole("button", { name: /Reportes listos|Centro de descargas/ })).toBeNull();
  });
});
