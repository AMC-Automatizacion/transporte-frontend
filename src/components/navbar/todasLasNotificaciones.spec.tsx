/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: todasLasNotificaciones.spec.tsx
 * Responsabilidad: Fijar el cajón «Todas las notificaciones»: filas con su estado, paginación, error
 *   de carga, cierre con Escape, y que «Ver todas →» de la campana lo abre.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * CICLO DE VIDA (2026-11-19, plan `transporte-backend/docs/PLAN-notificaciones-ciclo-de-vida.md` §6).
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan §3 A0 y A9): el subtítulo con el nombre
 * de la sesión y, desde la barra real, que el panel de la campana no lleva la clase `menu` de daisyUI.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/campana.service.ts", () => ({
  CampanaService: { listar: vi.fn(), todas: vi.fn(), marcarLeidas: vi.fn() },
}));

import Navbar from "./Navbar.tsx";
import TodasLasNotificaciones from "./TodasLasNotificaciones.tsx";
import { CENTRO_VACIO, CentroDescargasContext } from "../../context/CentroDescargasContext.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { AvisoCampana, PaginaCampana } from "../../interfaces/Aprobacion.ts";
import { ThemeProvider } from "../../providers/ThemeProvider.tsx";
import { CampanaService } from "../../services/campana.service.ts";

/** 20/11/2026 12:00 en Quito. */
const AHORA = new Date("2026-11-20T17:00:00.000Z");

const aviso = (datos: Partial<AvisoCampana> & Pick<AvisoCampana, "id" | "texto">): AvisoCampana => ({
  enlace: null,
  leida: true,
  leidaEn: "2026-11-20T16:00:00.000Z",
  motivoCierre: "LEIDA",
  creadaEn: "2026-11-20T16:00:00.000Z",
  tipo: "ENVIO",
  detalle: null,
  anteriores: [],
  ...datos,
});

const PAGINA_1: PaginaCampana = {
  items: [
    aviso({
      id: 1,
      texto: "Instrucción reenvió la jornada",
      detalle: "DMIT · Instrucción · jornada 20/11",
      leida: false,
      leidaEn: null,
      motivoCierre: null,
      creadaEn: "2026-11-20T16:46:00.000Z",
    }),
    aviso({ id: 2, texto: "Salazar aprobó la jornada", tipo: "APROBADO" }),
    aviso({ id: 3, texto: "Salazar devolvió la jornada", tipo: "DEVUELTO", motivoCierre: "RESUELTA" }),
    aviso({
      id: 4,
      texto: "Instrucción envió la jornada",
      motivoCierre: "OBSOLETA",
      creadaEn: "2026-11-10T15:00:00.000Z",
    }),
  ],
  total: 60,
  pagina: 1,
  paginas: 2,
};

const PAGINA_2: PaginaCampana = {
  items: [aviso({ id: 51, texto: "Salazar reabrió la jornada", tipo: "REABIERTO" })],
  total: 60,
  pagina: 2,
  paginas: 2,
};

const montar = (nombreUsuario?: string) => {
  const onCerrar = vi.fn();
  render(
    <TodasLasNotificaciones abierto onCerrar={onCerrar} nombreUsuario={nombreUsuario} ahora={AHORA} />,
  );
  return { onCerrar };
};

describe("TodasLasNotificaciones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("título, subtítulo y una fila por aviso con su estado", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);
    montar();

    const dialogo = screen.getByRole("dialog", { name: "Todas las notificaciones" });
    expect(within(dialogo).getByText("Se conservan 90 días")).toBeInTheDocument();
    expect(screen.getByText("Cargando las notificaciones…")).toBeInTheDocument();

    const tabla = await screen.findByRole("table", { name: "Todas las notificaciones" });
    expect(CampanaService.todas).toHaveBeenCalledWith(1);

    const estado = (id: number) =>
      tabla.querySelector(`[data-fila-aviso="${id}"] td:last-child`)?.textContent;
    expect(estado(1)).toBe("Sin leer");
    expect(estado(2)).toBe("Leída");
    expect(estado(3)).toBe("Resuelta");
    expect(estado(4)).toBe("Obsoleta");

    const fila1 = tabla.querySelector<HTMLElement>('[data-fila-aviso="1"]');
    expect(fila1).not.toBeNull();
    expect(within(fila1 as HTMLElement).getByText("Instrucción reenvió la jornada")).toBeInTheDocument();
    expect(within(fila1 as HTMLElement).getByText("DMIT · Instrucción · jornada 20/11")).toBeInTheDocument();
    expect(within(fila1 as HTMLElement).getByText("hace 14 min")).toBeInTheDocument();
    expect(within(fila1 as HTMLElement).queryByText("fuera del panel")).toBeNull();

    // Con más de 7 días, «fuera del panel» bajo la fecha.
    const fila4 = tabla.querySelector<HTMLElement>('[data-fila-aviso="4"]');
    expect(within(fila4 as HTMLElement).getByText("fuera del panel")).toBeInTheDocument();

    expect(screen.getByText("60 notificaciones · página 1 de 2")).toBeInTheDocument();
  });

  it("con el nombre de la sesión, el subtítulo dice de quién son", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);
    montar("Navarrete Jungal Franklin Fernando");
    const dialogo = screen.getByRole("dialog", { name: "Todas las notificaciones" });
    expect(
      within(dialogo).getByText("Navarrete Jungal Franklin Fernando · se conservan 90 días"),
    ).toBeInTheDocument();
    await screen.findByRole("table");
  });

  it("el icono de cada fila es el círculo de 30 px", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);
    montar();
    const tabla = await screen.findByRole("table");
    expect(tabla.querySelector('[data-fila-aviso="1"] [data-tipo-aviso]')).toHaveClass("size-7.5");
  });

  it("«Siguiente» pide la página 2; en la primera, «Anterior» va apagado", async () => {
    vi.mocked(CampanaService.todas).mockImplementation(async (pagina) =>
      pagina === 2 ? PAGINA_2 : PAGINA_1,
    );
    montar();
    await screen.findByRole("table");

    expect(screen.getByRole("button", { name: "Anterior" })).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(CampanaService.todas).toHaveBeenLastCalledWith(2);
    expect(await screen.findByText("Salazar reabrió la jornada")).toBeInTheDocument();
    expect(screen.getByText("60 notificaciones · página 2 de 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(CampanaService.todas).toHaveBeenLastCalledWith(1);
    expect(await screen.findByText("Salazar aprobó la jornada")).toBeInTheDocument();
  });

  it("si la carga falla, lo dice para el funcionario y no cierra", async () => {
    vi.mocked(CampanaService.todas).mockRejectedValue(new Error("Request failed with status code 500"));
    const { onCerrar } = montar();

    expect(
      await screen.findByText("No se pudieron cargar las notificaciones. Intente de nuevo."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/status code/)).toBeNull();
    expect(onCerrar).not.toHaveBeenCalled();
  });

  it("vacío: «No tiene notificaciones.»", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue({ items: [], total: 0, pagina: 1, paginas: 0 });
    montar();
    expect(await screen.findByText("No tiene notificaciones.")).toBeInTheDocument();
    expect(screen.getByText("0 notificaciones · página 1 de 1")).toBeInTheDocument();
  });

  it("Escape cierra", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);
    const { onCerrar } = montar();
    await screen.findByRole("table");

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(onCerrar).toHaveBeenCalled();
  });

  it("«Cerrar» del pie cierra", async () => {
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);
    const { onCerrar } = montar();
    await screen.findByRole("table");

    const pie = screen.getAllByRole("button", { name: "Cerrar" });
    fireEvent.click(pie[pie.length - 1]);
    expect(onCerrar).toHaveBeenCalled();
  });
});

describe("la campana abre «Todas las notificaciones»", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Sin tema guardado, el proveedor consultaría `matchMedia`, que jsdom no trae.
    window.localStorage.setItem("sigoc-theme", "light");
  });

  it("el número usa `sinLeer` del servidor y «Ver todas →» abre el cajón", async () => {
    vi.mocked(CampanaService.listar).mockResolvedValue({
      avisos: [PAGINA_1.items[0]],
      sinLeer: 3,
      masAntiguas: 2,
    });
    vi.mocked(CampanaService.todas).mockResolvedValue(PAGINA_1);

    render(
      <UserContext.Provider
        value={{
          user: {
            userid: 1,
            usuFullName: "Persona de prueba",
            usuEmail: "prueba",
            rolCodes: ["DMIT_INSTRUCTOR"],
            permisos: [],
            rolName: "Persona de prueba",
            token: "",
            actividades: [],
          },
          establecerSesion: vi.fn(),
          estado: "conSesion",
          cerrarSesion: vi.fn(),
        }}
      >
        <ThemeProvider>
          <CentroDescargasContext.Provider
            value={{
              habilitado: false,
              centro: CENTRO_VACIO,
              cargando: false,
              error: null,
              refrescar: vi.fn(),
            }}
          >
            <MemoryRouter initialEntries={["/home"]}>
              <Navbar isSidebarOpen={false} onToggleSidebar={vi.fn()} />
            </MemoryRouter>
          </CentroDescargasContext.Provider>
        </ThemeProvider>
      </UserContext.Provider>,
    );

    const campana = await screen.findByRole("button", { name: "Notificaciones: 3 sin leer" });
    await userEvent.click(campana);
    expect(screen.getByRole("button", { name: "Sin leer (3)" })).toBeInTheDocument();
    expect(screen.getByText("Últimos 7 días")).toBeInTheDocument();
    expect(screen.queryByText(/más antigua/)).toBeNull();

    // A0: el panel no lleva la clase `menu` de daisyUI (apilaba el encabezado y las pestañas).
    const panel = screen.getByRole("heading", { name: "Notificaciones" }).closest("ul");
    expect(panel).not.toHaveClass("menu");
    expect(panel).not.toHaveClass("p-2");
    expect(panel).toHaveClass("flex", "flex-col", "rounded-card");
    // Con teclado: el foco entra en la primera opción del panel.
    expect(screen.getByRole("button", { name: "Marcar todas como leídas" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Ver todas →" }));
    const dialogo = await screen.findByRole("dialog", { name: "Todas las notificaciones" });
    expect(within(dialogo).getByText("Persona de prueba · se conservan 90 días")).toBeInTheDocument();
    expect(CampanaService.todas).toHaveBeenCalledWith(1);
    // El panel se cerró al abrir el cajón.
    expect(screen.queryByRole("button", { name: "Ver todas →" })).toBeNull();
  });
});
