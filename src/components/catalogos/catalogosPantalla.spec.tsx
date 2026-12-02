/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro (P-08)
 * Archivo: catalogosPantalla.spec.tsx
 * Responsabilidad: Verificar la pantalla entera en dos niveles: nivel, formulario y pestaña en la
 *                  URL, zonales y puntos en lista + detalle, eliminación solo sin uso, el popover de
 *                  áreas, el cajón «Agregar zonales» y el de alta y edición.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-02
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * MONTA LA PÁGINA, NO LOS COMPONENTES SUELTOS. Rediseño del 2026-10-12.
 *
 * Quién elige de qué lista salen las zonales, qué zonales están abiertas, qué se envía al guardar
 * y cuándo se pregunta antes de cambiar de formulario lo decide la PÁGINA. Una batería de
 * componentes con las propiedades ya dadas pasaría en verde con la página equivocada (fue lo que
 * ocurrió en septiembre con la lista de zonales), así que aquí se monta entera, con el servicio y
 * los dos hooks simulados.
 *
 * AJUSTES DEL 2026-10-13: el interruptor «Solo zonales con puntos» (encendido por omisión) y su
 * resumen, el chevron ▸/▾, DMQ con Editar y ⋮ como cualquier zonal y el ámbar solo cuando todos
 * los puntos están inactivos.
 *
 * CADA FORMULARIO CON SU CONFIGURACIÓN PROPIA (2026-10-13). Los simulacros responden SEGÚN EL
 * CÓDIGO DEL FORMULARIO: así se prueba que lo del 1 no aparece en el 2, que cada escritura viaja
 * por la ruta del formulario elegido y que al cambiar de formulario se recarga todo. La lista de
 * zonales es la de administración DEL FORMULARIO (`listarZonalesAdmin(codigo)`), que incluye las
 * que todavía no tienen ningún punto.
 *
 * DOS NIVELES (2026-12-01, plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md`, D1–D3 = A):
 * se retiraron con su interfaz los casos del acordeón, del interruptor «Solo zonales con puntos», del
 * selector de la cabecera y de las cuatro pestañas juntas.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AdminCatalogosCuadroPage from "../../pages/AdminCatalogosCuadroPage.tsx";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { useCatalogosFormulario } from "../../hooks/useCatalogosFormulario.ts";
import { useFormulariosPermitidos } from "../../hooks/useFormulariosPermitidos.ts";
import { ZonasCiudadService } from "../../services/zonasCiudad.service.ts";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import { toast } from "../../utils/mensaje.ts";
import type {
  Formulario,
  Institucion,
  PuntoEncuentro,
  TipoControl,
  Zonal,
  ZonalAdmin,
} from "../../interfaces/Formulario.ts";

vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: {
    listarZonalesAdmin: vi.fn(),
    zonasDisponibles: vi.fn(),
    agregarZonales: vi.fn(),
    actualizarZonal: vi.fn(),
    desactivarZonal: vi.fn(),
    eliminarZonal: vi.fn(),
    crearPunto: vi.fn(),
    actualizarPunto: vi.fn(),
    desactivarPunto: vi.fn(),
    eliminarPunto: vi.fn(),
    crearTipoControl: vi.fn(),
    actualizarTipoControl: vi.fn(),
    desactivarTipoControl: vi.fn(),
    eliminarTipoControl: vi.fn(),
    crearInstitucion: vi.fn(),
    actualizarInstitucion: vi.fn(),
    desactivarInstitucion: vi.fn(),
    eliminarInstitucion: vi.fn(),
    reemplazarAreas: vi.fn(),
    // El recurso de áreas (2026-12-01): sin lectura, la página usa las áreas que ya trae el formulario.
    obtenerAreas: vi.fn(() => Promise.reject(new Error("sin lectura"))),
    obtenerCatalogosAdmin: vi.fn(),
  },
}));
vi.mock("../../services/zonasCiudad.service.ts", () => ({
  ZonasCiudadService: {
    listar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    desactivar: vi.fn(),
    reactivar: vi.fn(),
    eliminar: vi.fn(),
  },
}));
vi.mock("../../hooks/useCatalogosFormulario.ts", () => ({
  useCatalogosFormulario: vi.fn(),
}));
vi.mock("../../hooks/useFormulariosPermitidos.ts", () => ({
  useFormulariosPermitidos: vi.fn(),
}));

const formulario = (numero: number, codigo: string, nombre: string): Formulario => ({
  id: numero,
  numero,
  codigo,
  nombre,
  colorFondo: "#a2c4c9",
  colorAcento: "#000000",
  colorNombre: "Verde azulado",
  rolDueno: "DMIP_OPERATIVOS",
  roles: [{ rol: "DMIP_OPERATIVOS", acceso: "ESCRITURA", cupo: null }],
  politicaVehiculo: "NO_APLICA",
  condicionanteNocturno: false,
  esPatrulla: false,
  capturaLibrePunto: false,
  capturaLibreTipo: false,
  orden: numero,
  areas: [{ area: "OPERATIVOS", esCompartida: false }],
  acceso: "LECTURA",
});

const FIJOS = formulario(1, "FIJOS", "Operativos de control fijos");
const PMO = formulario(2, "PMO", "Control de Punto de Mando Operativo");
const LIMPIA = formulario(3, "LIMPIA", "Operativos de control limpiaparabrisas");

const zonal = (parcial: Partial<ZonalAdmin> & { id: number; nombre: string }): ZonalAdmin => ({
  zonalFormularioId: parcial.id + 100,
  codigo: parcial.nombre.toUpperCase(),
  sector: null,
  esDmq: false,
  activo: true,
  orden: parcial.id,
  usos: 0,
  puntos: 0,
  puntosActivos: 0,
  puedeEliminar: true,
  motivoNoEliminar: null,
  ...parcial,
});

const CALDERON = zonal({
  id: 1,
  nombre: "Zonal Calderón",
  sector: "NORTE",
  usos: 17,
  puntos: 2,
  puntosActivos: 1,
  puedeEliminar: false,
  motivoNoEliminar: "Ya se usó en cuadros: solo puede desactivarse.",
});
const QUITUMBE = zonal({ id: 2, nombre: "Zonal Quitumbe", puntos: 1, puntosActivos: 1 });
// Tuvo un punto en este formulario y está desactivado: el único caso del aviso ámbar.
const ELOY = zonal({ id: 4, nombre: "Zonal Eloy Alfaro", puntos: 1, puntosActivos: 0 });
// Sin ningún punto en este formulario: la oculta el interruptor por omisión.
const TUMBACO = zonal({ id: 3, nombre: "Zonal Tumbaco" });
const DMQ = zonal({
  id: 11,
  nombre: "DMQ",
  esDmq: true,
  puntos: 1,
  puntosActivos: 1,
  puedeEliminar: false,
  motivoNoEliminar: "Tiene puntos: elimínelos o desactive la zonal.",
});

const PUNTOS: PuntoEncuentro[] = [
  { id: 101, formularioId: 1, nombre: "Parque Central", zonalId: 1, activo: true, puedeEliminar: true, motivoNoEliminar: null },
  { id: 102, formularioId: 1, nombre: "Mercado Norte", zonalId: 1, activo: false, puedeEliminar: true, motivoNoEliminar: null },
  {
    id: 201,
    formularioId: 1,
    nombre: "Estación Quitumbe",
    zonalId: 2,
    activo: true,
    puedeEliminar: false,
    motivoNoEliminar: "Ya se usó en cuadros: solo puede desactivarse.",
  },
  { id: 401, formularioId: 1, nombre: "Recreo", zonalId: 4, activo: false, puedeEliminar: true, motivoNoEliminar: null },
  { id: 1101, formularioId: 1, nombre: "Plaza Grande", zonalId: 11, activo: true, puedeEliminar: true, motivoNoEliminar: null },
];

const TIPOS: TipoControl[] = [
  {
    id: 1,
    formularioId: 1,
    nombre: "CONTROL ESPACIO PÚBLICO",
    activo: true,
    usos: 10,
    puedeEliminar: false,
    motivoNoEliminar: "Ya se usó en cuadros: solo puede desactivarse.",
  },
  { id: 2, formularioId: 1, nombre: "CONTROL LIBADORES", activo: true, usos: 0, puedeEliminar: true, motivoNoEliminar: null },
];

const INSTITUCIONES: Institucion[] = [
  {
    id: 30,
    formularioId: 1,
    sigla: "AMC",
    nombre: "Agencia Metropolitana de Control",
    activo: true,
    puedeEliminar: true,
    motivoNoEliminar: null,
  },
];

/** El formulario 2 tiene SU configuración: otra zonal, otro punto, otro tipo, otra institución. */
const PMO_ZONALES = [zonal({ id: 6, nombre: "Zonal La Mariscal", puntos: 1, puntosActivos: 1 })];
const PMO_PUNTOS: PuntoEncuentro[] = [
  { id: 601, formularioId: 2, nombre: "PMO NNUU y Shyris", zonalId: 6, activo: true, puedeEliminar: true, motivoNoEliminar: null },
];
const PMO_TIPOS: TipoControl[] = [
  { id: 70, formularioId: 2, nombre: "CONTROL PMO", activo: true, puedeEliminar: true, motivoNoEliminar: null },
];
const PMO_INSTITUCIONES: Institucion[] = [
  { id: 80, formularioId: 2, sigla: "SS", nombre: "Secretaría de Seguridad", activo: true, puedeEliminar: true, motivoNoEliminar: null },
];

/** Zonas activas del maestro que el formulario 1 aún no tiene. */
const ZONAS_LIBRES: Zonal[] = [
  { id: 5, codigo: "LA_DELICIA", nombre: "Zonal La Delicia", sector: "NORTE" },
  { id: 6, codigo: "LA_MARISCAL", nombre: "Zonal La Mariscal", sector: "CENTRO" },
];

const conflicto = (mensaje: string) => ({
  status: 409,
  originalError: {
    response: { data: { statusCode: 409, codigo: "CATALOGO_DUPLICADO", mensaje } },
  },
});

/** Una zona del maestro, activa en el formulario 2. */
const ZONA_CALDERON: ZonaCiudad = {
  id: 1,
  codigo: "CALDERON",
  nombre: "Zonal Calderón",
  sector: "NORTE",
  orden: 1,
  esDmq: false,
  activo: true,
  uso: { operativos: 3, formularios: 1, puntos: 2, personal: 0, flota: 0 },
  formulariosActivos: [2],
  paresSinTiempo: 0,
  puedeDesactivar: false,
  motivoNoDesactivar: "La usa el formulario 2.",
  puedeEliminar: false,
  motivoNoEliminar: "Ya se usó.",
};

/** Sin dirección propia, la pantalla abre en «Por formulario», en Puntos de encuentro. */
const abrirPantalla = (
  extras: { zonales?: ZonalAdmin[]; zonasLibres?: Zonal[]; direccion?: string } = {},
) => {
  if (extras.direccion !== undefined) {
    window.history.replaceState(null, "", `/home/administracion/catalogos-cuadro${extras.direccion}`);
  } else {
    window.history.replaceState(null, "", "/home/administracion/catalogos-cuadro");
  }
  vi.mocked(ZonasCiudadService.listar).mockResolvedValue([ZONA_CALDERON]);
  vi.mocked(useFormulariosPermitidos).mockReturnValue({
    formularios: [FIJOS, PMO, LIMPIA],
    propios: [FIJOS, PMO, LIMPIA],
    cargando: false,
    error: null,
    recargar: vi.fn(),
    buscarPorCodigo: vi.fn(),
  } as unknown as ReturnType<typeof useFormulariosPermitidos>);

  const recargar = vi.fn();
  vi.mocked(useCatalogosFormulario).mockImplementation(
    (codigo) =>
      ({
        catalogos: {
          zonales: [],
          puntos: codigo === "PMO" ? PMO_PUNTOS : codigo === "FIJOS" ? PUNTOS : [],
          tiposControl: codigo === "PMO" ? PMO_TIPOS : codigo === "FIJOS" ? TIPOS : [],
          instituciones:
            codigo === "PMO" ? PMO_INSTITUCIONES : codigo === "FIJOS" ? INSTITUCIONES : [],
          capturaLibrePunto: false,
          capturaLibreTipo: false,
          personasPorArea: { OPERATIVOS: 27, GENERAL: 4, TECNICO: 3, INSTRUCCION: 12 },
        },
        cargando: false,
        error: null,
        recargar,
        puntos: [],
        cargandoPuntos: false,
        errorPuntos: null,
        cargarPuntosDeZonal: vi.fn(),
        limpiarPuntos: vi.fn(),
      }) as unknown as ReturnType<typeof useCatalogosFormulario>,
  );

  vi.mocked(CatalogoCuadroService.listarZonalesAdmin).mockImplementation((codigo) =>
    Promise.resolve(
      codigo === "PMO"
        ? PMO_ZONALES
        : codigo === "FIJOS"
          ? (extras.zonales ?? [CALDERON, QUITUMBE, ELOY, TUMBACO, DMQ])
          : [],
    ),
  );
  vi.mocked(CatalogoCuadroService.obtenerCatalogosAdmin).mockImplementation((codigo) =>
    Promise.resolve({
      zonales: [],
      puntos: [],
      tiposControl: codigo === "FIJOS" ? TIPOS : [],
      instituciones: codigo === "FIJOS" ? INSTITUCIONES : [],
      capturaLibrePunto: false,
      capturaLibreTipo: false,
    } as unknown as Awaited<ReturnType<typeof CatalogoCuadroService.obtenerCatalogosAdmin>>),
  );
  vi.mocked(CatalogoCuadroService.zonasDisponibles).mockImplementation((codigo) =>
    Promise.resolve(codigo === "FIJOS" ? (extras.zonasLibres ?? ZONAS_LIBRES) : []),
  );

  return { ...render(<AdminCatalogosCuadroPage />), recargar };
};

/** El formulario se elige en la lista de la izquierda. */
const elegirFormulario = async (nombre: RegExp) => {
  const lista = screen.getByRole("navigation", { name: "Formularios" });
  await userEvent.click(within(lista).getByRole("button", { name: nombre }));
};

/** Una zonal de la lista de la izquierda (Puntos de encuentro). */
const zonalEnLista = (nombre: string) => {
  const lista = screen.getByRole("list", { name: "Zonales del formulario" });
  return within(lista).getByRole("button", { name: new RegExp(`^${nombre}`) });
};

/** Espera a que lleguen las zonales del formulario. */
const esperarZonales = () => waitFor(() => zonalEnLista("Zonal Calderón"));

const detalle = () => document.querySelector("[data-detalle-zonal]") as HTMLElement;

afterEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("dos niveles y la dirección (2026-12-01)", () => {
  it("sin parámetros abre «Por formulario» en Puntos del primero; cambiar nivel, formulario y pestaña escribe la URL", async () => {
    abrirPantalla();
    await esperarZonales();
    expect(screen.getByRole("button", { name: "Por formulario" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Operativos de control fijos/ })).toHaveAttribute("aria-current", "true");

    await elegirFormulario(/Control de punto de mando/i);
    await waitFor(() => expect(window.location.search).toContain("formulario=PMO"));
    expect(window.location.search).toContain("nivel=formulario");

    await userEvent.click(screen.getByRole("tab", { name: /Tipos de control/ }));
    expect(window.location.search).toContain("tab=tipos");

    await userEvent.click(screen.getByRole("button", { name: "Zonas de la ciudad · común a todos" }));
    expect(window.location.search).toContain("nivel=zonas");
    expect(await screen.findByRole("table", { name: "Zonas de la ciudad" })).toBeInTheDocument();
  });

  it("abrir con ?nivel=formulario&formulario=PMO&tab=instituciones respeta los tres", async () => {
    abrirPantalla({ direccion: "?nivel=formulario&formulario=PMO&tab=instituciones" });
    expect(await screen.findByText("Secretaría de Seguridad")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Instituciones/ })).toHaveAttribute("aria-selected", "true");
  });

  it("el viejo ?tab=zonas abre Zonas de la ciudad, con su etiqueta y el uso en dos líneas", async () => {
    abrirPantalla({ direccion: "?tab=zonas" });
    const tabla = await screen.findByRole("table", { name: "Zonas de la ciudad" });
    expect(screen.getByText("Lista maestra · común a todos los formularios")).toBeInTheDocument();
    const uso = await within(tabla).findByText("1 formulario");
    expect(uso.closest("[data-uso-zona]")).toHaveTextContent("1 formulario2 puntos de encuentro");
  });

  it("cada formulario de la lista dice su resumen (D1)", async () => {
    abrirPantalla();
    const fijos = screen.getByRole("button", { name: /Operativos de control fijos/ });
    await waitFor(() => expect(fijos).toHaveTextContent("5 zonales · 2 tipos · 1 institución"));
  });

  it("con áreas sin guardar, pregunta antes de cambiar de formulario", async () => {
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(screen.getByRole("button", { name: "Cambiar" }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Inspector General/ }));

    await elegirFormulario(/Control de punto de mando/i);
    expect(await screen.findByText("¿Cambiar de formulario?")).toBeInTheDocument();
  });
});

describe("Puntos de encuentro en lista + detalle (2026-12-01)", () => {
  it("cada zonal dice activos/total; con 0 activos, contador warning con su title", async () => {
    abrirPantalla();
    await esperarZonales();
    // El filtro «Activos» lista solo las zonales activas: todas lo son aquí.
    const calderon = zonalEnLista("Zonal Calderón");
    expect(calderon.querySelector("[data-contador-zonal]")).toHaveTextContent("1/2");
    const eloy = zonalEnLista("Zonal Eloy Alfaro").querySelector("[data-contador-zonal]") as HTMLElement;
    expect(eloy).toHaveTextContent("0/1");
    expect(eloy).toHaveAttribute("data-sin-activos");
    expect(eloy).toHaveAttribute("title", "Sin puntos activos: no aparece en el registro");
    expect(calderon.querySelector("[data-contador-zonal]")).not.toHaveAttribute("data-sin-activos");
  });

  it("la zonal elegida muestra su cabecera, sus puntos y, con 0 activos, el aviso con «Agregar punto»", async () => {
    abrirPantalla();
    await esperarZonales();
    // Por omisión, la primera.
    expect(detalle()).toHaveTextContent("Zonal Calderón");
    expect(detalle()).toHaveTextContent("1 de 2 puntos activos");
    expect(within(detalle()).getByText("Parque Central")).toBeInTheDocument();
    expect(detalle().querySelector("[data-alerta-sin-puntos]")).toBeNull();

    await userEvent.click(zonalEnLista("Zonal Eloy Alfaro"));
    expect(detalle()).toHaveTextContent("Zonal Eloy Alfaro");
    expect(detalle().querySelector("[data-alerta-sin-puntos]")).toHaveTextContent(
      "Esta zonal no tiene puntos activos: no aparece en el registro de este formulario.",
    );
    expect(within(detalle()).getByRole("button", { name: "Agregar punto" })).toBeInTheDocument();
  });

  it("la barra dice cuántas zonales tiene el formulario y ofrece «+ Agregar zonales»", async () => {
    abrirPantalla();
    await esperarZonales();
    const barra = document.querySelector("[data-zonales-formulario]") as HTMLElement;
    expect(barra).toHaveTextContent("Zonales del formulario: 5");
    expect(within(barra).getByRole("button", { name: "+ Agregar zonales" })).toBeInTheDocument();
  });

  it("«+ Punto en esta zonal» la preselecciona y crea el punto en este formulario", async () => {
    vi.mocked(CatalogoCuadroService.crearPunto).mockResolvedValue({
      id: 300,
      formularioId: 1,
      nombre: "Plaza Nueva",
      zonalId: 2,
    });
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(zonalEnLista("Zonal Quitumbe"));
    await userEvent.click(within(detalle()).getByRole("button", { name: "+ Punto en esta zonal" }));

    const cajon = await screen.findByRole("dialog", { name: "Nuevo punto de encuentro" });
    expect(within(cajon).getByLabelText(/^Zonal/)).toHaveValue("2");
    await userEvent.type(within(cajon).getByLabelText(/Nombre del punto/), "Plaza Nueva");
    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(CatalogoCuadroService.crearPunto).toHaveBeenCalledWith("FIJOS", { nombre: "Plaza Nueva", zonalId: 2 }),
    );
  });

  it("«Quitar zonal» con uso la desactiva (D3): lo dice y llama a desactivar", async () => {
    vi.mocked(CatalogoCuadroService.desactivarZonal).mockResolvedValue({ mensaje: "Zonal desactivada." } as never);
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(within(detalle()).getByRole("button", { name: "Quitar zonal del formulario" }));

    expect(await screen.findByText("¿Quitar Zonal Calderón del formulario?")).toBeInTheDocument();
    expect(screen.getByText(/Ya se usó en operativos, así que se desactiva/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sí, quitar" }));
    await waitFor(() => expect(CatalogoCuadroService.desactivarZonal).toHaveBeenCalledWith("FIJOS", 1));
    expect(CatalogoCuadroService.eliminarZonal).not.toHaveBeenCalled();
  });

  it("«Quitar zonal» sin uso la elimina (D3)", async () => {
    vi.mocked(CatalogoCuadroService.eliminarZonal).mockResolvedValue({ mensaje: "Zonal quitada." } as never);
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    await userEvent.click(zonalEnLista("Zonal Tumbaco"));
    await userEvent.click(within(detalle()).getByRole("button", { name: "Quitar zonal del formulario" }));

    expect(await screen.findByText("¿Quitar Zonal Tumbaco del formulario?")).toBeInTheDocument();
    expect(screen.getByText(/Nunca se usó en un cuadro, así que se quita del formulario/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sí, quitar" }));
    await waitFor(() => expect(CatalogoCuadroService.eliminarZonal).toHaveBeenCalledWith("FIJOS", 3));
  });
});

describe("Uso y eliminar solo sin uso (2026-12-01)", () => {
  it("el tipo usado tiene «Eliminar» apagado con «usado en N operativos»; el no usado confirma y borra", async () => {
    vi.mocked(CatalogoCuadroService.eliminarTipoControl).mockResolvedValue({ mensaje: "Eliminado." } as never);
    abrirPantalla({ direccion: "?tab=tipos" });
    const tabla = await screen.findByRole("table", { name: "Tipos de control" });

    const usado = within(tabla).getByText("CONTROL ESPACIO PÚBLICO").closest("tr") as HTMLElement;
    expect(within(usado).getByText("10 operativos")).toBeInTheDocument();
    const eliminarUsado = within(usado).getByRole("button", { name: "Eliminar CONTROL ESPACIO PÚBLICO" });
    expect(eliminarUsado).toHaveAttribute("aria-disabled", "true");
    expect(eliminarUsado).toHaveAccessibleDescription("No se puede eliminar: usado en 10 operativos.");

    const libre = within(tabla).getByText("CONTROL LIBADORES").closest("tr") as HTMLElement;
    expect(within(libre).getByText("Sin uso")).toBeInTheDocument();
    await userEvent.click(within(libre).getByRole("button", { name: "Eliminar CONTROL LIBADORES" }));
    expect(await screen.findByText("¿Eliminar «CONTROL LIBADORES»?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));
    await waitFor(() => expect(CatalogoCuadroService.eliminarTipoControl).toHaveBeenCalledWith("FIJOS", 2));
  });

  it("las acciones van en una fila: editar, «Desactivar» con su tooltip y eliminar", async () => {
    abrirPantalla({ direccion: "?tab=tipos" });
    const tabla = await screen.findByRole("table", { name: "Tipos de control" });
    const fila = within(tabla).getByText("CONTROL LIBADORES").closest("tr") as HTMLElement;
    const acciones = fila.querySelector("[data-acciones-catalogo]") as HTMLElement;
    expect(within(acciones).getAllByRole("button").map((boton) => boton.getAttribute("aria-label") ?? boton.textContent)).toEqual([
      "Editar CONTROL LIBADORES",
      "Desactivar CONTROL LIBADORES",
      "Eliminar CONTROL LIBADORES",
    ]);
    expect(within(acciones).getByRole("button", { name: "Desactivar CONTROL LIBADORES" })).toHaveAccessibleDescription(
      "Deja de ofrecerse en el registro",
    );
  });

  it("se conserva la nota al pie de eliminar", async () => {
    abrirPantalla();
    await esperarZonales();
    expect(
      screen.getByText(/Solo se puede eliminar lo que nunca se usó en un cuadro\. Lo usado se desactiva/),
    ).toBeInTheDocument();
  });
});

describe("popover de áreas (2026-12-01)", () => {
  it("cada área dice sus personas activas; no guarda sin cambios ni sin ninguna, y guarda el conjunto", async () => {
    vi.mocked(CatalogoCuadroService.reemplazarAreas).mockResolvedValue(undefined as never);
    abrirPantalla();
    await esperarZonales();
    const configurando = document.querySelector("[data-configurando]") as HTMLElement;
    expect(within(configurando).getByText("Unidad de Operativos")).toBeInTheDocument();

    await userEvent.click(within(configurando).getByRole("button", { name: "Cambiar" }));
    const popover = await screen.findByRole("dialog", { name: "Áreas de personal admitidas" });
    expect(popover).toHaveTextContent("Formulario 1");
    expect(within(popover).getByRole("checkbox", { name: /Unidad de Operativos/ }).closest("label")).toHaveTextContent(
      "27 personas activas",
    );
    const guardar = within(popover).getByRole("button", { name: "Guardar" });
    expect(guardar).toHaveAttribute("aria-disabled", "true");
    expect(popover.querySelector("[data-resumen-areas]")).toHaveTextContent("sin cambios");

    await userEvent.click(within(popover).getByRole("checkbox", { name: /Unidad de Operativos/ }));
    expect(popover.querySelector("[data-resumen-areas]")).toHaveTextContent("Elija al menos un área");
    expect(guardar).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(within(popover).getByRole("checkbox", { name: /Inspector General/ }));
    expect(popover.querySelector("[data-resumen-areas]")).toHaveTextContent("1 área · 4 personas · 2 cambios");
    await userEvent.click(guardar);
    await waitFor(() => expect(CatalogoCuadroService.reemplazarAreas).toHaveBeenCalledWith("FIJOS", ["GENERAL"]));
  });
});

/*
  UN SOLO ORIGEN DE VERDAD (2026-12-01, plan `PLAN-formularios-areas.md`). Las áreas se leen y se
  guardan por el mismo recurso que usa «Formularios del cuadro»: lo cambiado allí se ve aquí.
*/
describe("áreas del formulario, del mismo recurso que Formularios del cuadro", () => {
  const asignar = vi.fn();
  beforeEach(() => {
    asignar.mockClear();
    vi.stubGlobal("location", { ...window.location, assign: asignar });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("muestra las áreas que dice el recurso, no las que traía la lista de formularios", async () => {
    // En «Formularios del cuadro» alguien dejó el 1 con Inspector General y Técnico.
    vi.mocked(CatalogoCuadroService.obtenerAreas).mockResolvedValueOnce({
      codigo: "FIJOS",
      numero: 1,
      nombre: "OPERATIVOS DE CONTROL FIJOS",
      areas: [
        { area: "GENERAL", esCompartida: false },
        { area: "TECNICO", esCompartida: false },
      ],
      personasPorArea: { GENERAL: 10, TECNICO: 17, INSTRUCCION: 4, OPERATIVOS: 6 },
    });
    abrirPantalla();
    await esperarZonales();
    const configurando = document.querySelector("[data-configurando]") as HTMLElement;

    expect(CatalogoCuadroService.obtenerAreas).toHaveBeenCalledWith("FIJOS");
    await waitFor(() => expect(within(configurando).getByText("Inspector Técnico - DMIP")).toBeInTheDocument());
    expect(within(configurando).getByText("Inspector General - DMIP")).toBeInTheDocument();
    expect(within(configurando).queryByText("Unidad de Operativos")).toBeNull();

    await userEvent.click(within(configurando).getByRole("button", { name: "Cambiar" }));
    const popover = await screen.findByRole("dialog", { name: "Áreas de personal admitidas" });
    expect(within(popover).getByRole("checkbox", { name: /Inspector Técnico/ })).toBeChecked();
    expect(popover.querySelector("[data-resumen-areas]")).toHaveTextContent("2 áreas · 27 personas · sin cambios");
  });

  it("«Ver en Formularios ›» lleva a Formularios del cuadro", async () => {
    abrirPantalla();
    await esperarZonales();
    const configurando = document.querySelector("[data-configurando]") as HTMLElement;
    await userEvent.click(within(configurando).getByRole("button", { name: "Cambiar" }));
    const popover = await screen.findByRole("dialog", { name: "Áreas de personal admitidas" });

    await userEvent.click(within(popover).getByRole("button", { name: "Ver en Formularios ›" }));
    expect(asignar).toHaveBeenCalledWith("/home/administracion/formularios-cuadro");
  });
});

describe("cajón «Agregar zonales» (2026-12-01)", () => {
  it("lista solo las zonas que el formulario no tiene; «Agregar N» cuenta la selección", async () => {
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(screen.getByRole("button", { name: "+ Agregar zonales" }));

    const cajon = await screen.findByRole("dialog", { name: "Agregar zonales" });
    expect(within(cajon).getByText("Catálogos · formulario 1")).toBeInTheDocument();
    const disponibles = within(cajon).getByRole("list", { name: "Zonas por agregar" });
    expect(within(disponibles).getAllByRole("checkbox").map((casilla) => casilla.closest("label")?.textContent)).toEqual([
      expect.stringContaining("Zonal La Delicia"),
      expect.stringContaining("Zonal La Mariscal"),
    ]);
    expect(within(cajon).getByText("YA EN EL FORMULARIO · 5")).toBeInTheDocument();

    await userEvent.click(within(disponibles).getByRole("checkbox", { name: /Zonal La Delicia/ }));
    expect(within(cajon).getByRole("button", { name: "Agregar 1" })).toBeInTheDocument();
    expect(cajon).toHaveTextContent("1 zona seleccionada");
    await userEvent.click(within(cajon).getByRole("button", { name: "Marcar todas" }));
    expect(within(cajon).getByRole("button", { name: "Agregar 2" })).toBeInTheDocument();
  });

  it("sin zonas que agregar, lo dice", async () => {
    abrirPantalla({ zonasLibres: [] });
    await esperarZonales();
    await userEvent.click(screen.getByRole("button", { name: "+ Agregar zonales" }));
    const cajon = await screen.findByRole("dialog", { name: "Agregar zonales" });
    expect(within(cajon).getByText("Todas las zonas activas ya están en este formulario")).toBeInTheDocument();
  });

  it("después de agregar, la zonal nueva queda elegida con el aviso de 0 puntos", async () => {
    const exito = vi.spyOn(toast, "exito");
    const DELICIA = zonal({ id: 5, nombre: "Zonal La Delicia", sector: "NORTE" });
    vi.mocked(CatalogoCuadroService.agregarZonales).mockResolvedValue([DELICIA]);
    abrirPantalla();
    await esperarZonales();
    // Tras agregar, el servidor ya la lista.
    vi.mocked(CatalogoCuadroService.listarZonalesAdmin).mockResolvedValue([CALDERON, QUITUMBE, ELOY, TUMBACO, DMQ, DELICIA]);
    await userEvent.click(screen.getByRole("button", { name: "+ Agregar zonales" }));
    const cajon = await screen.findByRole("dialog", { name: "Agregar zonales" });
    await userEvent.click(within(cajon).getByRole("checkbox", { name: /Zonal La Delicia/ }));
    await userEvent.click(within(cajon).getByRole("button", { name: "Agregar 1" }));

    await waitFor(() => expect(CatalogoCuadroService.agregarZonales).toHaveBeenCalledWith("FIJOS", [5]));
    await waitFor(() => expect(detalle()).toHaveTextContent("Zonal La Delicia"));
    expect(detalle().querySelector("[data-alerta-sin-puntos]")).not.toBeNull();
    expect(exito).toHaveBeenCalledWith("1 zonal agregada: agregue al menos un punto para que aparezca en el registro.");
    exito.mockRestore();
  });
});

describe("cajón de alta y edición (se conserva)", () => {
  it("el 409 del servidor se muestra en el cajón sin perder lo escrito", async () => {
    vi.mocked(CatalogoCuadroService.crearInstitucion).mockRejectedValue(
      conflicto("Ya existe la sigla CBQ en este formulario."),
    );
    abrirPantalla({ direccion: "?tab=instituciones" });
    await screen.findByText("Agencia Metropolitana de Control");
    await userEvent.click(screen.getByRole("button", { name: "+ Nueva institución" }));

    const cajon = await screen.findByRole("dialog", { name: "Nueva institución participante" });
    await userEvent.type(within(cajon).getByLabelText(/^Sigla/), "CBQ");
    await userEvent.type(within(cajon).getByLabelText(/Denominación/), "Cuerpo de Bomberos de Quito");
    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar" }));

    expect(await within(cajon).findByText("Ya existe la sigla CBQ en este formulario.")).toBeInTheDocument();
    expect(within(cajon).getByLabelText(/^Sigla/)).toHaveValue("CBQ");
  });

  it("crear en el formulario 2 usa su ruta", async () => {
    vi.mocked(CatalogoCuadroService.crearTipoControl).mockResolvedValue({ id: 99, formularioId: 2, nombre: "NUEVO" });
    abrirPantalla({ direccion: "?formulario=PMO&tab=tipos" });
    await screen.findByText("CONTROL PMO");
    await userEvent.click(screen.getByRole("button", { name: "+ Nuevo tipo de control" }));
    const cajon = await screen.findByRole("dialog", { name: /Nuevo tipo de control/ });
    await userEvent.type(within(cajon).getByLabelText(/Nombre/), "NUEVO");
    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(CatalogoCuadroService.crearTipoControl).toHaveBeenCalledWith("PMO", { nombre: "NUEVO" }));
  });
});

describe("ajustes v2 (2026-12-01, PLAN-catalogos-ajustes-v2.md)", () => {
  it("entrar sin parámetros completa la URL con el nivel, el primer formulario y Puntos", async () => {
    abrirPantalla();
    await esperarZonales();
    await waitFor(() => expect(window.location.search).toBe("?nivel=formulario&tab=puntos&formulario=FIJOS"));
  });

  it("«Limpiar filtros» no está por omisión y aparece con una búsqueda o con otro estado", async () => {
    abrirPantalla({ direccion: "?tab=tipos" });
    await screen.findByRole("table", { name: "Tipos de control" });
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Inactivos" }));
    const limpiar = screen.getByRole("button", { name: "Limpiar filtros" });
    await userEvent.click(limpiar);
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();

    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar tipo de control" }), "libad");
    expect(screen.getByRole("button", { name: "Limpiar filtros" })).toBeInTheDocument();
  });

  it("una zonal con 0 puntos activos (Eugenio Espejo) muestra el aviso con «Agregar punto»", async () => {
    const ESPEJO = zonal({ id: 7, nombre: "Zonal Eugenio Espejo", sector: "NORTE", puntos: 7, puntosActivos: 0 });
    abrirPantalla({ zonales: [CALDERON, ESPEJO] });
    await esperarZonales();
    await userEvent.click(zonalEnLista("Zonal Eugenio Espejo"));

    expect(detalle().querySelector("[data-alerta-sin-puntos]")).toHaveTextContent(
      "Esta zonal no tiene puntos activos: no aparece en el registro de este formulario.",
    );
    expect(within(detalle()).getByRole("button", { name: "Agregar punto" })).toBeInTheDocument();
  });

  it("el popover de áreas se cierra con Escape y con un clic afuera", async () => {
    abrirPantalla();
    await esperarZonales();
    const configurando = document.querySelector("[data-configurando]") as HTMLElement;

    await userEvent.click(within(configurando).getByRole("button", { name: "Cambiar" }));
    expect(await screen.findByRole("dialog", { name: "Áreas de personal admitidas" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Áreas de personal admitidas" })).toBeNull());

    await userEvent.click(within(configurando).getByRole("button", { name: "Cambiar" }));
    expect(await screen.findByRole("dialog", { name: "Áreas de personal admitidas" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("heading", { name: "Catálogos del cuadro" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Áreas de personal admitidas" })).toBeNull());
  });

  it("el cajón «Nuevo punto de encuentro» no repite el título en su tarjeta", async () => {
    abrirPantalla();
    await esperarZonales();
    await userEvent.click(screen.getByRole("button", { name: "+ Nuevo punto" }));
    const cajon = await screen.findByRole("dialog", { name: "Nuevo punto de encuentro" });
    expect(within(cajon).queryByText("Punto de encuentro", { exact: true })).toBeNull();
    expect(within(cajon).getByLabelText(/Nombre del punto/)).toBeInTheDocument();
  });
});
