/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de formularios
 * Archivo: formulariosPantalla.spec.tsx
 * Responsabilidad: Verificar «Formularios del cuadro» tras su rediseño: tabla, filtro, cajón por
 *                  secciones, repetidos, áreas de solo lectura y baja / reactivación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 *
 * Se monta la página entera con el servicio simulado y un enrutador en memoria, para comprobar
 * también adónde llevan «Cambiar en Catálogos del cuadro →» e «Ir a Catálogos».
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AdminFormulariosPage from "../../pages/AdminFormulariosPage.tsx";
import type { ColorPaleta, FormularioAdmin } from "../../interfaces/Formulario.ts";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { FormulariosAdminService } from "../../services/formulariosAdmin.service.ts";

vi.mock("../../services/formulariosAdmin.service.ts", () => ({
  FormulariosAdminService: {
    listar: vi.fn(),
    obtenerPaleta: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    darDeBaja: vi.fn(),
  },
}));

/*
  El recurso de áreas (2026-12-01, plan `PLAN-formularios-areas.md`): el mismo que usa «Catálogos del
  cuadro». La lectura dice las fichas activas por área; el guardado devuelve lo que quedó.
*/
vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { obtenerAreas: vi.fn(), reemplazarAreas: vi.fn() },
}));

const servicio = vi.mocked(FormulariosAdminService);
const areasServicio = vi.mocked(CatalogoCuadroService);

const PERSONAS_POR_AREA = { GENERAL: 10, TECNICO: 17, INSTRUCCION: 4, OPERATIVOS: 6 };

const PALETA: ColorPaleta[] = [
  { nombre: "Verde azulado", fondo: "#A2C4C9", acento: "#000000" },
  { nombre: "Azul", fondo: "#B4C6E7", acento: "#000000" },
  { nombre: "Amarillo", fondo: "#FFF2CC", acento: "#000000" },
];

const formulario = (parcial: Partial<FormularioAdmin>): FormularioAdmin => ({
  id: 1,
  numero: 1,
  codigo: "FIJOS",
  nombre: "OPERATIVOS DE CONTROL FIJOS",
  colorFondo: "#A2C4C9",
  colorAcento: "#000000",
  colorNombre: "Verde azulado",
  rolDueno: "DMIP_OPERATIVOS",
  politicaVehiculo: "NO_APLICA",
  condicionanteNoct: false,
  esPatrulla: false,
  capturaLibrePunto: false,
  capturaLibreTipo: true,
  puntoManual: true,
  filtraPersonalPorRol: true,
  tipoControlMultiple: true,
  variosPorPersona: false,
  cantidadPorPersona: false,
  orden: 1,
  activo: true,
  areas: ["OPERATIVOS"],
  prefijo: "OCF",
  prefijoMostrado: "OCF",
  prefijos: [{ prefijo: "OCF", area: null, predeterminado: false, adicional: false }],
  tipoTransportePorDefecto: "PROPIOS_MEDIOS",
  ...parcial,
});

const FIJOS = formulario({});
const LIMPIA = formulario({
  id: 3,
  numero: 3,
  codigo: "LIMPIA",
  nombre: "OPERATIVOS DE CONTROL LIMPIAPARABRISAS",
  colorFondo: "#B4C6E7",
  colorNombre: "Azul",
  tipoControlMultiple: false,
  prefijo: "OCL",
  prefijoMostrado: "OCL",
  prefijos: [{ prefijo: "OCL", area: null, predeterminado: false, adicional: false }],
});
const REACN = formulario({
  id: 6,
  numero: 6,
  codigo: "REACN",
  nombre: "PATRULLA ECU NOCTURNA",
  colorFondo: "#F4CCCC",
  colorNombre: "Rojo claro",
  esPatrulla: true,
  condicionanteNoct: true,
  variosPorPersona: true,
  tipoControlMultiple: false,
  areas: ["GENERAL", "TECNICO", "INSTRUCCION"],
  prefijo: "IGNECU",
  prefijoMostrado: "IGNECU",
  prefijos: [
    { prefijo: "IGNECU", area: null, predeterminado: true, adicional: false },
    { prefijo: "INECU", area: "INSTRUCCION", predeterminado: false, adicional: false },
  ],
});
const VIEJO = formulario({
  id: 2,
  numero: 2,
  codigo: "VIEJO",
  nombre: "FORMULARIO RETIRADO",
  colorFondo: "#FFF2CC",
  colorNombre: "Amarillo",
  activo: false,
  areas: [],
  prefijo: "OCV",
  prefijoMostrado: "OCV",
  prefijos: [{ prefijo: "OCV", area: null, predeterminado: false, adicional: false }],
});

/** Dos vigentes SIN áreas (2026-12-01): al registrar no ofrecen personal, y la pantalla lo avisa. */
const CACMQ = formulario({
  id: 11,
  numero: 11,
  codigo: "CACMQ",
  nombre: "PATRULLA CACMQ-PLANPEC",
  areas: [],
  prefijo: "OCCAC",
  prefijoMostrado: "OCCAC",
  prefijos: [{ prefijo: "OCCAC", area: null, predeterminado: false, adicional: false }],
});
const EMGIRS = formulario({
  id: 12,
  numero: 12,
  codigo: "EMGIRS",
  nombre: "PATRULLA EMGIRS",
  areas: [],
  prefijo: "OCE",
  prefijoMostrado: "OCE",
  prefijos: [{ prefijo: "OCE", area: null, predeterminado: false, adicional: false }],
});

/** Muestra la ruta a la que se llegó, para comprobar los enlaces a Catálogos. */
const Destino = () => {
  const ubicacion = useLocation();
  return <p data-testid="destino">{`${ubicacion.pathname}${ubicacion.search}`}</p>;
};

const abrirPantalla = async () => {
  render(
    <MemoryRouter initialEntries={["/home/administracion/formularios-cuadro"]}>
      <Routes>
        <Route
          path="/home/administracion/formularios-cuadro"
          element={<AdminFormulariosPage />}
        />
        <Route
          path="/home/administracion/catalogos-cuadro"
          element={<Destino />}
        />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("table", { name: "Formularios del cuadro" });
};

const filaDe = (texto: RegExp) => {
  const tabla = screen.getByRole("table", { name: "Formularios del cuadro" });
  const fila = within(tabla).getByText(texto).closest("tr");
  if (!fila) throw new Error(`Sin fila para ${String(texto)}`);
  return fila;
};

beforeEach(() => {
  servicio.listar.mockResolvedValue([FIJOS, VIEJO, LIMPIA, REACN]);
  servicio.obtenerPaleta.mockResolvedValue(PALETA);
  // La lectura del recurso de áreas: las del formulario pedido y las fichas activas por área.
  areasServicio.obtenerAreas.mockImplementation((codigo) => {
    const uno = [FIJOS, VIEJO, LIMPIA, REACN, CACMQ, EMGIRS].find((formulario) => formulario.codigo === codigo);
    return Promise.resolve({
      codigo,
      numero: uno?.numero,
      nombre: uno?.nombre ?? codigo,
      areas: (uno?.areas ?? []).map((area) => ({ area, esCompartida: false })),
      personasPorArea: PERSONAS_POR_AREA,
    });
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("tabla y filtro", () => {
  it("arranca en Vigentes, sin contador, y «Todos» muestra el inactivo", async () => {
    await abrirPantalla();

    expect(screen.getByRole("button", { name: "Vigentes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("FORMULARIO RETIRADO")).toBeNull();
    // Plantilla visual (2026-10-24): sin «N formularios · X vigentes de Y»; el total, en el pie.
    expect(screen.queryByText(/vigentes de/)).toBeNull();
    expect(screen.getByText(/Mostrando/).textContent).toContain("de 3");

    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(within(filaDe(/FORMULARIO RETIRADO/)).getByText("Inactivo")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Inactivos" }));
    expect(screen.queryByText("OPERATIVOS DE CONTROL FIJOS")).toBeNull();
  });

  it("busca por número, código o nombre", async () => {
    await abrirPantalla();
    await userEvent.type(screen.getByRole("searchbox"), "limpia");
    expect(screen.getByText("OPERATIVOS DE CONTROL LIMPIAPARABRISAS")).toBeInTheDocument();
    expect(screen.queryByText("OPERATIVOS DE CONTROL FIJOS")).toBeNull();
  });

  it("Comportamiento dice el transporte y las reglas; las áreas van en chips con «+N» y «Cambiar»", async () => {
    await abrirPantalla();

    // Comportamiento (2026-12-01): «Transporte: …» y, debajo, las reglas activas. Ya no hay columna aparte.
    const nocturna = filaDe(/PATRULLA ECU NOCTURNA/);
    expect(within(nocturna).getByText(/^Transporte: /)).toBeInTheDocument();
    expect(within(nocturna).getByText("Patrulla · Nocturno · Uno por persona")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Transporte por defecto" })).toBeNull();

    // Áreas: como mucho dos chips primarios y «+N» con el resto en el title.
    const chips = nocturna.querySelector("[data-areas-formulario]") as HTMLElement;
    expect(within(chips).getByText("Inspector General - DMIP")).toHaveClass("badge");
    expect(within(chips).getByText("Inspector Técnico - DMIP")).toBeInTheDocument();
    expect(within(chips).queryByText("Personal de Instrucción", { selector: ".badge" })).toBeNull();
    expect(within(chips).getByText("+1").closest("[title]")).toHaveAttribute("title", "Personal de Instrucción");
    expect(within(nocturna).getByRole("button", { name: "Cambiar las áreas de 6. PATRULLA ECU NOCTURNA" })).toBeInTheDocument();

    const fijos = filaDe(/OPERATIVOS DE CONTROL FIJOS/);
    expect(within(fijos).getByText("Varios tipos")).toBeInTheDocument();
    expect(within(fijos).getByText("Unidad de Operativos")).toBeInTheDocument();
    expect(within(fijos).getByText("FIJOS · prefijo OCF")).toBeInTheDocument();
    expect(within(fijos).getByText("Vigente")).toBeInTheDocument();
    // DS (2026-11-26): el estado es `StatusBadge` (verde, con su icono).
    expect(within(fijos).getByText("Vigente").closest(".badge")).toHaveClass("badge-success");
  });

  it("DataPanel «Formularios» con el alta y el buscador en la cabecera, y la nota al pie", async () => {
    await abrirPantalla();
    const panel = screen.getByRole("region", { name: "Formularios" });
    const cabecera = panel.querySelector(".app-section-header") as HTMLElement;
    expect(cabecera).not.toBeNull();
    expect(within(cabecera).getByText("Formularios")).toBeInTheDocument();
    expect(within(cabecera).getByRole("button", { name: "+ Nuevo formulario" })).toBeInTheDocument();
    expect(panel.querySelector("[data-nota-panel]")).toHaveTextContent(/no se eliminan: se desactivan/);
    expect(within(cabecera).getByRole("searchbox", { name: "Buscar por número, código o nombre" })).toBeInTheDocument();
  });

  it("un formulario sin áreas lleva el botón «⚠ Sin áreas · elegir»", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(
      within(filaDe(/FORMULARIO RETIRADO/)).getByRole("button", { name: /^Sin áreas · elegir las áreas de 2\. FORMULARIO RETIRADO/ }),
    ).toHaveTextContent("⚠ Sin áreas · elegir");
  });
});

/*
  ÁREAS DE PERSONAL ADMITIDAS EN ESTA PANTALLA (2026-12-01, plan `PLAN-formularios-areas.md`). El mismo
  selector y el mismo recurso que «Catálogos del cuadro».
*/
describe("áreas de personal admitidas", () => {
  it("la columna muestra las áreas en orden alfabético y «Cambiar» en la zona derecha de cada fila", async () => {
    // Guardadas desordenadas: Operativos, General, Instrucción.
    servicio.listar.mockResolvedValue([
      FIJOS,
      formulario({ id: 9, numero: 9, codigo: "MIXTO", nombre: "FORMULARIO MIXTO", areas: ["OPERATIVOS", "GENERAL", "INSTRUCCION"] }),
      CACMQ,
    ]);
    await abrirPantalla();

    const celda = document.querySelector('[data-areas-formulario="MIXTO"]') as HTMLElement;
    const chips = within(celda.querySelector('[data-zona="chips"]') as HTMLElement);
    expect(chips.getAllByText(/DMIP|Instrucción|Operativos/).map((chip) => chip.textContent)).toEqual([
      "Inspector General - DMIP",
      "Personal de Instrucción",
      ": Unidad de Operativos",
    ]);
    expect(celda.querySelector("[data-resto-areas]")).toHaveAttribute("title", "Unidad de Operativos");

    // «Cambiar» siempre en la segunda zona de la misma grilla; sin áreas, no hay «Cambiar».
    for (const codigo of ["FIJOS", "MIXTO"]) {
      const una = document.querySelector(`[data-areas-formulario="${codigo}"]`) as HTMLElement;
      expect(una).toHaveClass("ds-celda-areas");
      expect(una.children).toHaveLength(2);
      expect(una.children[1]).toHaveAttribute("data-zona", "accion");
      expect(within(una.children[1] as HTMLElement).getByRole("button", { name: /^Cambiar las áreas de/ })).toBeInTheDocument();
    }
    const sinAreas = document.querySelector('[data-sin-areas="CACMQ"]')!.closest(".ds-celda-areas") as HTMLElement;
    expect(sinAreas.querySelector('[data-zona="accion"]')).toBeNull();
  });

  const conSinAreas = () => servicio.listar.mockResolvedValue([FIJOS, VIEJO, LIMPIA, REACN, CACMQ, EMGIRS]);
  const aviso = () => document.querySelector("[data-aviso-sin-areas]");

  it("sin formularios vigentes sin áreas no hay aviso (el inactivo no cuenta)", async () => {
    await abrirPantalla();
    expect(aviso()).toBeNull();
  });

  it("el aviso nombra los vigentes sin áreas y «Ver solo esos» los filtra", async () => {
    conSinAreas();
    await abrirPantalla();

    expect(aviso()).toHaveTextContent(
      "2 formularios sin áreas de personal (11. PATRULLA CACMQ-PLANPEC, 12. PATRULLA EMGIRS): al registrar no ofrecen personal",
    );
    const tabla = screen.getByRole("table", { name: "Formularios del cuadro" });
    expect(within(tabla).getAllByRole("row")).toHaveLength(6);

    await userEvent.click(screen.getByRole("button", { name: "Ver solo esos" }));
    expect(screen.getByRole("checkbox", { name: "Solo sin áreas" })).toBeChecked();
    expect(within(tabla).getAllByRole("row")).toHaveLength(3);
    expect(within(tabla).getByText("PATRULLA EMGIRS")).toBeInTheDocument();
    expect(within(tabla).queryByText("OPERATIVOS DE CONTROL FIJOS")).toBeNull();
  });

  it("con 12 formularios, el aviso cuenta los de la página 2 desde la página 1, y «Ver solo esos» vuelve a la 1", async () => {
    // Diez vigentes con áreas (1–10) y los dos sin áreas (11 y 12) en la página 2.
    const conAreas = Array.from({ length: 10 }, (_, i) =>
      formulario({ id: 100 + i, numero: i + 1, orden: i + 1, codigo: `F${i + 1}`, nombre: `FORMULARIO ${i + 1}` }),
    );
    servicio.listar.mockResolvedValue([...conAreas, CACMQ, EMGIRS]);
    await abrirPantalla();

    const tabla = screen.getByRole("table", { name: "Formularios del cuadro" });
    expect(screen.getByText(/Mostrando/)).toHaveTextContent("Mostrando 1–10 de 12");
    expect(within(tabla).queryByText("PATRULLA EMGIRS")).toBeNull();
    expect(aviso()).toHaveTextContent(
      "2 formularios sin áreas de personal (11. PATRULLA CACMQ-PLANPEC, 12. PATRULLA EMGIRS)",
    );

    await userEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(within(tabla).getByText("PATRULLA EMGIRS")).toBeInTheDocument();
    expect(aviso()).toHaveTextContent("2 formularios sin áreas de personal");

    await userEvent.click(screen.getByRole("button", { name: "Ver solo esos" }));
    expect(screen.getByRole("checkbox", { name: "Solo sin áreas" })).toBeChecked();
    expect(screen.getByText(/Mostrando/)).toHaveTextContent("Mostrando 1–2 de 2");
    expect(within(tabla).getAllByRole("row")).toHaveLength(3);
  });

  it("«Solo sin áreas» filtra y «Limpiar filtros» lo quita", async () => {
    conSinAreas();
    await abrirPantalla();
    const tabla = screen.getByRole("table", { name: "Formularios del cuadro" });

    await userEvent.click(screen.getByRole("checkbox", { name: "Solo sin áreas" }));
    expect(within(tabla).getAllByRole("row")).toHaveLength(3);

    // Con «Todos» entra también el inactivo sin áreas.
    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(within(tabla).getAllByRole("row")).toHaveLength(4);

    await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(screen.getByRole("checkbox", { name: "Solo sin áreas" })).not.toBeChecked();
    expect(within(tabla).getAllByRole("row")).toHaveLength(6);
  });

  it("«Sin áreas · elegir» abre el selector; al guardar aparecen los chips, baja el aviso y sale el toast", async () => {
    conSinAreas();
    areasServicio.reemplazarAreas.mockResolvedValue({
      codigo: "EMGIRS",
      numero: 12,
      nombre: "PATRULLA EMGIRS",
      areas: [
        { area: "GENERAL", esCompartida: false },
        { area: "TECNICO", esCompartida: false },
      ],
      personasPorArea: PERSONAS_POR_AREA,
    });
    await abrirPantalla();

    await userEvent.click(within(filaDe(/PATRULLA EMGIRS/)).getByRole("button", { name: /^Sin áreas · elegir/ }));
    const selector = await screen.findByRole("dialog", { name: "Áreas de personal admitidas" });
    expect(selector).toHaveTextContent(/Formulario 12 · PATRULLA EMGIRS/i);
    expect(areasServicio.obtenerAreas).toHaveBeenCalledWith("EMGIRS");
    expect(await within(selector).findByText("17 personas activas")).toBeInTheDocument();

    // Sin ninguna, no se guarda; con dos, el resumen las cuenta.
    const guardar = within(selector).getByRole("button", { name: "Guardar" });
    expect(selector.querySelector("[data-resumen-areas]")).toHaveTextContent("Elija al menos un área");
    expect(guardar).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(within(selector).getByRole("checkbox", { name: /Inspector General - DMIP/ }));
    await userEvent.click(within(selector).getByRole("checkbox", { name: /Inspector Técnico - DMIP/ }));
    expect(selector.querySelector("[data-resumen-areas]")).toHaveTextContent("2 áreas · 27 personas · 2 cambios");

    await userEvent.click(guardar);
    await waitFor(() => expect(areasServicio.reemplazarAreas).toHaveBeenCalledWith("EMGIRS", ["GENERAL", "TECNICO"]));

    const fila = await waitFor(() => {
      const una = filaDe(/PATRULLA EMGIRS/);
      expect(una.querySelector("[data-areas-formulario]")).not.toBeNull();
      return una;
    });
    expect(within(fila).getByText("Inspector General - DMIP")).toBeInTheDocument();
    expect(within(fila).queryByRole("button", { name: /^Sin áreas · elegir/ })).toBeNull();
    expect(screen.getByText("Áreas guardadas para el formulario 12")).toBeInTheDocument();
    expect(aviso()).toHaveTextContent("1 formulario sin áreas de personal (11. PATRULLA CACMQ-PLANPEC)");
    expect(screen.queryByRole("dialog", { name: "Áreas de personal admitidas" })).toBeNull();
  });

  it("«Cambiar» abre el selector con lo que dice el recurso: lo guardado en Catálogos se ve aquí", async () => {
    // En Catálogos del cuadro alguien sumó «Inspector General»: el recurso ya lo trae.
    areasServicio.obtenerAreas.mockResolvedValue({
      codigo: "FIJOS",
      numero: 1,
      nombre: "OPERATIVOS DE CONTROL FIJOS",
      areas: [
        { area: "OPERATIVOS", esCompartida: false },
        { area: "GENERAL", esCompartida: false },
      ],
      personasPorArea: PERSONAS_POR_AREA,
    });
    await abrirPantalla();

    await userEvent.click(screen.getByRole("button", { name: "Cambiar las áreas de 1. OPERATIVOS DE CONTROL FIJOS" }));
    const selector = await screen.findByRole("dialog", { name: "Áreas de personal admitidas" });

    await waitFor(() => expect(within(selector).getByRole("checkbox", { name: /Inspector General - DMIP/ })).toBeChecked());
    expect(within(selector).getByRole("checkbox", { name: /Unidad de Operativos/ })).toBeChecked();
    expect(selector.querySelector("[data-resumen-areas]")).toHaveTextContent("2 áreas · 16 personas · sin cambios");
    expect(within(selector).getByRole("button", { name: "Guardar" })).toHaveAttribute("aria-disabled", "true");

    // «Ver en Catálogos del cuadro ›» lleva a Catálogos con este formulario y sus áreas abiertas.
    await userEvent.click(within(selector).getByRole("button", { name: "Ver en Catálogos del cuadro ›" }));
    expect(screen.getByTestId("destino")).toHaveTextContent(
      "/home/administracion/catalogos-cuadro?formulario=FIJOS&areas=abierto",
    );
  });
});

describe("desactivar y reactivar", () => {
  it("desactivar pide confirmación con el texto acordado", async () => {
    servicio.darDeBaja.mockResolvedValue({ usosHistoricos: 0, mensaje: "ok" });
    await abrirPantalla();

    // Estándar de botones: «Desactivar» va a la vista en la fila, sin «⋮».
    expect(screen.queryByTitle(/Más acciones de/)).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Desactivar 3. OPERATIVOS DE CONTROL LIMPIAPARABRISAS" }),
    );

    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent("¿Desactivar 3. OPERATIVOS DE CONTROL LIMPIAPARABRISAS?");
    expect(dialogo).toHaveTextContent(
      "Dejará de aparecer en el registro de operativos. Los cuadros anteriores se siguen leyendo y puede reactivarlo después.",
    );
    expect(servicio.darDeBaja).not.toHaveBeenCalled();

    await userEvent.click(within(dialogo).getByRole("button", { name: "Sí, desactivar" }));
    expect(servicio.darDeBaja).toHaveBeenCalledWith("LIMPIA");
    expect(await screen.findByText("3. OPERATIVOS DE CONTROL LIMPIAPARABRISAS desactivado")).toBeInTheDocument();
  });

  it("reactivar no pide confirmación", async () => {
    servicio.actualizar.mockResolvedValue({ ...VIEJO, activo: true });
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Inactivos" }));

    await userEvent.click(screen.getByRole("button", { name: "Reactivar 2. FORMULARIO RETIRADO" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(servicio.actualizar).toHaveBeenCalledWith("VIEJO", { activo: true });
  });
});

describe("cajón de edición", () => {
  it("número y código quedan fijos; «Guardar cambios» se apaga sin cambios y solo envía lo cambiado", async () => {
    servicio.actualizar.mockResolvedValue({ ...FIJOS, nombre: "OPERATIVOS FIJOS" });
    await abrirPantalla();

    await userEvent.click(screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });

    // Fijos pero LEGIBLES: solo lectura (no `disabled`), texto pleno sobre gris suave.
    const numero = within(cajon).getByLabelText(/^Número/);
    const codigo = within(cajon).getByLabelText(/^Código/);
    for (const campo of [numero, codigo]) {
      expect(campo).not.toBeDisabled();
      expect(campo).toHaveAttribute("readonly");
      expect(campo).toHaveAttribute("aria-readonly", "true");
      expect(campo).toHaveClass("bg-base-200", "text-app-strong");
    }
    expect(numero).toHaveValue("1");
    expect(codigo).toHaveValue("FIJOS");
    await userEvent.type(codigo, "X");
    expect(codigo).toHaveValue("FIJOS");
    expect(within(cajon).getByText("Sin cambios pendientes")).toBeInTheDocument();
    const guardar = within(cajon).getByRole("button", { name: "Guardar cambios" });
    expect(guardar).toHaveAttribute("aria-disabled", "true");
    expect(guardar).toHaveAttribute("title", "Sin cambios");

    const nombre = within(cajon).getByLabelText(/^Nombre del formulario/);
    await userEvent.clear(nombre);
    await userEvent.type(nombre, "operativos fijos");
    expect(nombre).toHaveValue("OPERATIVOS FIJOS");
    expect(within(cajon).getByText("Cambios sin guardar")).toBeInTheDocument();
    expect(guardar).not.toHaveAttribute("aria-disabled");

    await userEvent.click(guardar);
    expect(servicio.actualizar).toHaveBeenCalledWith("FIJOS", { nombre: "OPERATIVOS FIJOS" });
  });

  it("las áreas se eligen en el cajón y se guardan por su recurso, sin tocar el formulario", async () => {
    areasServicio.reemplazarAreas.mockResolvedValue({
      codigo: "FIJOS",
      nombre: "OPERATIVOS DE CONTROL FIJOS",
      areas: [
        { area: "OPERATIVOS", esCompartida: false },
        { area: "GENERAL", esCompartida: false },
      ],
    });
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });

    const areas = within(cajon).getByRole("group", { name: "Áreas de personal admitidas" });
    expect(within(areas).getByText("En el registro de este formulario solo se ofrece personal de las áreas marcadas.")).toBeInTheDocument();
    expect(within(areas).getByRole("checkbox", { name: /Unidad de Operativos/ })).toBeChecked();
    expect(await within(areas).findByText("10 personas activas")).toBeInTheDocument();
    expect(within(cajon).getByText("Sin cambios pendientes")).toBeInTheDocument();

    await userEvent.click(within(areas).getByRole("checkbox", { name: /Inspector General - DMIP/ }));
    expect(areas.querySelector("[data-resumen-areas]")).toHaveTextContent("2 áreas · 16 personas · 1 cambio");
    expect(within(cajon).getByText("Cambios sin guardar")).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(areasServicio.reemplazarAreas).toHaveBeenCalledWith("FIJOS", ["OPERATIVOS", "GENERAL"]),
    );
    // Solo cambiaron las áreas: el formulario no se reescribe.
    expect(servicio.actualizar).not.toHaveBeenCalled();
  });

  it("al editar, código y prefijo dicen «Fijo: no se puede cambiar»", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });

    expect(within(cajon).getAllByText("Fijo: no se puede cambiar")).toHaveLength(2);
    expect(within(cajon).getByLabelText(/^Código/)).toHaveAttribute("readonly");
  });

  it("un formulario sin áreas no se guarda hasta elegir al menos una", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Inactivos" }));
    await userEvent.click(screen.getByRole("button", { name: "Editar 2. FORMULARIO RETIRADO" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    const areas = within(cajon).getByRole("group", { name: "Áreas de personal admitidas" });

    expect(areas.querySelector("[data-resumen-areas]")).toHaveTextContent("Elija al menos un área");

    // Cualquier otro cambio no se guarda mientras falten las áreas.
    await userEvent.type(within(cajon).getByLabelText(/^Nombre corto/), "Retirado");
    expect(within(cajon).getByText("1 campo por completar")).toBeInTheDocument();
    await userEvent.click(within(cajon).getByRole("button", { name: "Guardar cambios" }));
    expect(servicio.actualizar).not.toHaveBeenCalled();
    expect(within(areas).getByRole("alert")).toHaveTextContent("Elija al menos un área");

    await userEvent.click(within(areas).getByRole("checkbox", { name: /Unidad de Operativos/ }));
    expect(within(cajon).getByText("Cambios sin guardar")).toBeInTheDocument();
  });

  it("los prefijos por área se ven en solo lectura", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Editar 6. PATRULLA ECU NOCTURNA" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    expect(within(cajon).getByText(/Además: INECU \(Personal de Instrucción\)/)).toBeInTheDocument();
  });

  it("«Un operativo por persona» apagado apaga y bloquea la cantidad por persona", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Editar 6. PATRULLA ECU NOCTURNA" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });

    const cantidad = within(cajon).getByRole("switch", { name: /Ofrece fijar cantidad/ });
    expect(cantidad).toBeEnabled();
    await userEvent.click(within(cajon).getByRole("switch", { name: /^Un operativo por persona/ }));
    expect(cantidad).toBeDisabled();
    expect(cantidad).not.toBeChecked();
  });

  it("toda la fila del interruptor alterna: un clic en la descripción cambia el estado", async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" }));
    const cajon = await screen.findByRole("dialog", { name: "Editar formulario" });

    const patrulla = within(cajon).getByRole("switch", { name: /Es patrulla/ });
    expect(patrulla).toHaveClass("ds-toggle");
    expect(patrulla).not.toBeChecked();
    const fila = patrulla.closest("label");
    expect(fila).toHaveClass("ds-check-fila");

    await userEvent.click(within(fila as HTMLElement).getByText(/Aplica el descanso tras patrullar/));
    expect(patrulla).toBeChecked();
    expect(within(cajon).getByText("Cambios sin guardar")).toBeInTheDocument();
  });

  it("con cambios, cerrar pregunta «¿Descartar los cambios?»; sin cambios, el foco vuelve a «Editar»", async () => {
    await abrirPantalla();
    const editar = screen.getByRole("button", { name: "Editar 1. OPERATIVOS DE CONTROL FIJOS" });

    await userEvent.click(editar);
    let cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    await userEvent.click(within(cajon).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(editar).toHaveFocus();

    await userEvent.click(editar);
    cajon = await screen.findByRole("dialog", { name: "Editar formulario" });
    await userEvent.click(within(cajon).getByRole("switch", { name: /Es patrulla/ }));
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByText("¿Descartar cambios?")).toBeInTheDocument();
  });
});

describe("cajón de alta", () => {
  const abrirAlta = async () => {
    await abrirPantalla();
    await userEvent.click(screen.getByRole("button", { name: "+ Nuevo formulario" }));
    return screen.findByRole("dialog", { name: "Nuevo formulario" });
  };

  it("sugiere el número libre más bajo y lo dice en el subtítulo", async () => {
    const cajon = await abrirAlta();
    // 1, 2, 3 y 6 están ocupados (el inactivo también ocupa el suyo).
    expect(within(cajon).getByLabelText(/^Número/)).toHaveValue("4");
    expect(within(cajon).getByText("Se agregará como formulario N.º 4")).toBeInTheDocument();
  });

  it("tres tarjetas: Identificación, Áreas de personal admitidas y Comportamiento al registrar", async () => {
    const cajon = await abrirAlta();
    for (const titulo of ["Identificación", "Áreas de personal admitidas", "Comportamiento al registrar"]) {
      expect(within(cajon).getAllByText(titulo).length).toBeGreaterThan(0);
    }
    // Al crear, ninguna área marcada.
    const areas = within(cajon).getByRole("group", { name: "Áreas de personal admitidas" });
    for (const casilla of within(areas).getAllByRole("checkbox")) expect(casilla).not.toBeChecked();
  });

  it("número, código o prefijo repetidos se avisan en vivo y bloquean el guardado", async () => {
    const cajon = await abrirAlta();

    const numero = within(cajon).getByLabelText(/^Número/);
    await userEvent.clear(numero);
    await userEvent.type(numero, "3");
    await userEvent.type(within(cajon).getByLabelText(/^Código/), "limpia");
    await userEvent.type(within(cajon).getByLabelText(/^Prefijo/), "inecu");

    expect(within(cajon).getByText("Ya existe un formulario con el número 3.")).toBeInTheDocument();
    expect(within(cajon).getByText("Ya existe un formulario con el código LIMPIA.")).toBeInTheDocument();
    expect(
      within(cajon).getByText("El prefijo INECU ya lo usa otro formulario: los identificadores se confundirían."),
    ).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Crear formulario" }));
    expect(within(cajon).getByText(/campos por completar$/)).toBeInTheDocument();
    expect(servicio.crear).not.toHaveBeenCalled();
  });

  it("la cuadrícula muestra las 24 muestras de la paleta, con • en las ya usadas", async () => {
    const paleta24: ColorPaleta[] = Array.from({ length: 24 }, (_, i) => ({
      nombre: `Color ${i + 1}`,
      fondo: i === 0 ? "#A2C4C9" : `#${(0xc00000 + i * 0x0204).toString(16).toUpperCase()}`,
      acento: "#000000",
    }));
    servicio.obtenerPaleta.mockResolvedValue(paleta24);
    const cajon = await abrirAlta();

    const grupo = within(cajon).getByRole("group", { name: "Color en el cuadro" });
    expect(within(grupo).getAllByRole("button")).toHaveLength(24);
    expect(within(grupo).getByRole("button", { name: /^Color 1 \(ya lo usa 1\. FIJOS\)/ })).toHaveTextContent("•");
  });

  it("los errores de campo aparecen solo después de intentar guardar", async () => {
    const cajon = await abrirAlta();
    expect(within(cajon).getByText("6 campos por completar")).toBeInTheDocument();
    expect(within(cajon).queryByText("Indique el código.")).toBeNull();

    await userEvent.click(within(cajon).getByRole("button", { name: "Crear formulario" }));
    expect(within(cajon).getByText("6 campos por completar")).toBeInTheDocument();
    expect(within(cajon).getByText("Indique el código.")).toBeInTheDocument();
  });

  it("crear sin áreas no guarda y muestra «Elija al menos un área»", async () => {
    const cajon = await abrirAlta();
    await userEvent.type(within(cajon).getByLabelText(/^Código/), "nuevo");
    await userEvent.type(within(cajon).getByLabelText(/^Prefijo/), "ocn");
    await userEvent.type(within(cajon).getByLabelText(/^Nombre del formulario/), "operativo nuevo");
    await userEvent.click(within(cajon).getByRole("button", { name: "Amarillo" }));
    await userEvent.selectOptions(within(cajon).getByLabelText(/^Departamento dueño/), "DMIP_OPERATIVOS");
    expect(within(cajon).getByText("1 campo por completar")).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Crear formulario" }));

    expect(servicio.crear).not.toHaveBeenCalled();
    const areas = within(cajon).getByRole("group", { name: "Áreas de personal admitidas" });
    expect(within(areas).getByRole("alert")).toHaveTextContent("Elija al menos un área");

    // Con un área, queda listo.
    await userEvent.click(within(areas).getByRole("checkbox", { name: /Unidad de Operativos/ }));
    expect(within(cajon).getByText("Listo para guardar")).toBeInTheDocument();
  });

  it("un color repetido solo avisa: el alta se crea con sus áreas y el aviso lleva a Catálogos", async () => {
    const NUEVO = formulario({
      id: 11,
      numero: 4,
      codigo: "NUEVO",
      nombre: "OPERATIVO NUEVO",
      colorFondo: "#B4C6E7",
      colorNombre: "Azul",
      areas: ["OPERATIVOS"],
      prefijo: "OCN",
      prefijoMostrado: "OCN",
      prefijos: [{ prefijo: "OCN", area: null, predeterminado: false, adicional: false }],
    });
    servicio.crear.mockResolvedValue(NUEVO);
    const cajon = await abrirAlta();

    await userEvent.type(within(cajon).getByLabelText(/^Código/), "nuevo");
    expect(within(cajon).getByText(/Escriba el prefijo para ver el ejemplo\./)).toBeInTheDocument();
    expect(within(cajon).queryByText(/Los operativos se numerarán/)).toBeNull();
    await userEvent.type(within(cajon).getByLabelText(/^Prefijo/), "ocn");
    expect(within(cajon).getByText(/Los operativos se numerarán OCN-001-\d{2}-[A-Z]{3}-\d{4}/)).toBeInTheDocument();
    await userEvent.type(within(cajon).getByLabelText(/^Nombre del formulario/), "operativo nuevo");
    await userEvent.click(within(cajon).getByRole("button", { name: /^Azul \(ya lo usa 3\. LIMPIA\)/ }));
    expect(within(cajon).getByText("Este color ya lo usa 3. LIMPIA: conviene uno distinto.")).toBeInTheDocument();
    await userEvent.selectOptions(within(cajon).getByLabelText(/^Departamento dueño/), "DMIP_OPERATIVOS");
    await userEvent.click(
      within(within(cajon).getByRole("group", { name: "Áreas de personal admitidas" })).getByRole("checkbox", {
        name: /Unidad de Operativos/,
      }),
    );

    servicio.listar.mockResolvedValue([FIJOS, VIEJO, LIMPIA, REACN, NUEVO]);
    await userEvent.click(within(cajon).getByRole("button", { name: "Crear formulario" }));

    expect(servicio.crear).toHaveBeenCalledTimes(1);
    const cuerpo = servicio.crear.mock.calls[0][0];
    expect(cuerpo).toMatchObject({ numero: 4, codigo: "NUEVO", prefijo: "OCN", nombre: "OPERATIVO NUEVO" });
    expect(cuerpo.areas).toEqual(["OPERATIVOS"]);

    // Queda en la tabla con su área, resaltado, y el aviso lleva a Catálogos.
    const fila = await waitFor(() => filaDe(/OPERATIVO NUEVO/));
    expect(within(fila).getByText("Unidad de Operativos")).toBeInTheDocument();
    expect(fila).toHaveClass("bg-exito-fondo");
    expect(screen.getByText("4. OPERATIVO NUEVO creado")).toBeInTheDocument();
    expect(screen.getByText("Configure sus catálogos.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Ir a Catálogos" }));
    expect(screen.getByTestId("destino")).toHaveTextContent(
      "/home/administracion/catalogos-cuadro?formulario=NUEVO&areas=abierto",
    );
  });
});
