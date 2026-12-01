/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: reportes.spec.tsx
 * Responsabilidad: Fijar el generador (filtros, validación del periodo, columnas, plantillas, formato
 *                  y modo), el centro de descargas, su sondeo y el ErrorBoundary.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * GENERADOR (2026-11-10): reemplaza las pruebas de la pantalla de gráficos. El servidor está
 * simulado (`ReportesService`); lo que se fija es lo que la pantalla pide y lo que muestra.
 */

import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import MensajeHost from "../common/MensajeHost.tsx";
import { UserContext } from "../../context/UserContext.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type {
  CentroDescargas,
  ConfiguracionReportes,
  EjecucionReporte,
  PlantillaReporte,
} from "../../interfaces/Reportes.ts";
import type { User } from "../../interfaces/User.ts";
import ReportesPage from "../../pages/ReportesPage.tsx";
import { permisosDeRoles } from "../../pruebas/permisos.ts";
import { CentroDescargasProvider } from "../../providers/CentroDescargasProvider.tsx";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { ReportesService } from "../../services/reportes.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import { leerMensajes, reiniciarMensajes } from "../../utils/mensaje.ts";
import {
  INTERVALO_SONDEO_MS,
  diasDelPeriodo,
  motivoDelPeriodo,
  moverColumna,
  periodoDeAtajo,
  recienTerminados,
  textoCaducidad,
} from "../../utils/reportes.util.ts";

// `ejecucionRepetida` (reconoce el 409 `REPORTE_YA_LISTO`) es la de verdad.
vi.mock("../../services/reportes.service.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/reportes.service.ts")>()),
  ReportesService: {
    configuracion: vi.fn(),
    estimar: vi.fn(),
    exportar: vi.fn(),
    encolar: vi.fn(),
    centro: vi.fn(),
    descargar: vi.fn(),
    reintentar: vi.fn(),
    cancelar: vi.fn(),
    quitar: vi.fn(),
    quitarCaducados: vi.fn(),
    marcarVistas: vi.fn(),
    plantillas: vi.fn(),
    crearPlantilla: vi.fn(),
    quitarPlantilla: vi.fn(),
  },
}));
vi.mock("../../utils/banner.util.ts", () => ({ descargarArchivo: vi.fn() }));
vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { listarZonales: vi.fn() },
}));

const servicio = vi.mocked(ReportesService);

const ALCANCE = {
  todaLaAmc: true,
  texto: "toda la AMC",
  formularios: [
    { id: 1, numero: 1, codigo: "FIJOS", nombre: "FIJOS", departamento: "DMIP_OPERATIVOS" as const },
    { id: 5, numero: 5, codigo: "REACD", nombre: "REACD", departamento: "DMIP_INSPECCIONES" as const },
  ],
};

const col = (clave: string, titulo: string, porDefecto = false) => ({ clave, titulo, porDefecto });

const CONFIGURACION: ConfiguracionReportes = {
  rangoMaxDias: 92,
  descargaDirectaMaxDias: 31,
  caducidadDias: 7,
  enCursoMax: 3,
  tipos: [
    {
      tipo: "operativos",
      alcance: ALCANCE,
      columnas: [
        col("identificador", "Identificador", true),
        col("fecha", "Fecha", true),
        col("formulario", "Formulario", true),
        col("horario", "Horario"),
        col("estado", "Estado del transporte", true),
      ],
    },
    {
      tipo: "personal",
      alcance: ALCANCE,
      columnas: [col("persona", "Persona", true), col("cargo", "Cargo", true), col("horas", "Horas")],
    },
    { tipo: "transporte", alcance: ALCANCE, columnas: [col("placa", "Placa", true)] },
    { tipo: "zonas", alcance: ALCANCE, columnas: [col("zonal", "Zonal", true)] },
  ],
};

const ejecucion = (parcial: Partial<EjecucionReporte>): EjecucionReporte => ({
  id: "e1",
  titulo: "Operativos · Todas las zonas",
  plantillaId: null,
  tipo: "operativos",
  formato: "xlsx",
  columnas: ["identificador", "fecha"],
  periodo: { desde: "2026-10-01", hasta: "2026-10-31" },
  filtros: { departamento: null, formularioId: null, zonaId: null },
  alcance: "toda la AMC",
  estado: "LISTO",
  progreso: 100,
  motivoFallo: null,
  filas: 120,
  tamanoBytes: 421_888,
  solicitadoEn: new Date().toISOString(),
  terminadoEn: new Date().toISOString(),
  caducaEn: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  visto: true,
  nombreArchivo: "reporte-operativos-2026-10-01-al-2026-10-31.xlsx",
  ...parcial,
});

const centroDe = (ejecuciones: EjecucionReporte[], noVistos = 0): CentroDescargas => ({
  ejecuciones,
  conteo: {
    EN_COLA: ejecuciones.filter((e) => e.estado === "EN_COLA").length,
    GENERANDO: ejecuciones.filter((e) => e.estado === "GENERANDO").length,
    LISTO: ejecuciones.filter((e) => e.estado === "LISTO").length,
    FALLIDO: ejecuciones.filter((e) => e.estado === "FALLIDO").length,
    CADUCADO: ejecuciones.filter((e) => e.estado === "CADUCADO").length,
  },
  noVistos,
});

const PLANTILLA: PlantillaReporte = {
  id: 9,
  nombre: "Carga semanal del personal",
  tipo: "personal",
  periodo: "semana",
  columnas: ["horas", "persona"],
  formato: "pdf",
  filtros: { departamento: null, formularioId: null, zonaId: 7 },
};

const usuario = (rolCodes: RolDepartamental[]): User => ({
  userid: 1,
  usuFullName: "Dirección",
  usuEmail: "prueba",
  rolCodes,
  permisos: permisosDeRoles(rolCodes),
  rolName: "Dirección",
  token: "",
  actividades: [],
});

const UrlActual = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="URL actual">{`${pathname}${search}`}</output>;
};

const PERIODO_NOVIEMBRE = "desde=2026-11-01&hasta=2026-11-30";

const montar = (ruta = `/home/reportes?tipo=operativos&${PERIODO_NOVIEMBRE}`) => {
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <UserContext.Provider
      value={{
        user: usuario(["DIRECTOR"]),
        establecerSesion: vi.fn(),
        estado: "conSesion",
        cerrarSesion: vi.fn(),
      }}
    >
      {children}
    </UserContext.Provider>
  );
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <CentroDescargasProvider>
        <Routes>
          <Route
            path="/home/reportes"
            element={
              <>
                <ReportesPage />
                <UrlActual />
              </>
            }
          />
        </Routes>
        <MensajeHost />
      </CentroDescargasProvider>
    </MemoryRouter>,
    { wrapper: envoltorio },
  );
};

const url = () => screen.getByLabelText("URL actual").textContent ?? "";
const botonGenerar = () => screen.getByRole("button", { name: /^(Descargar (PDF|XLSX|CSV)|Generar en segundo plano)$/ });
const elegidas = () =>
  within(screen.getByRole("region", { name: "Columnas del reporte" }))
    .getAllByRole("listitem")
    .filter((li) => li.closest("ol"))
    .map((li) => li.querySelector("span[title]")?.textContent ?? "");

beforeEach(() => {
  reiniciarMensajes();
  for (const fn of Object.values(servicio)) fn.mockReset();
  servicio.configuracion.mockResolvedValue(CONFIGURACION);
  servicio.estimar.mockResolvedValue({ filas: 1240, bytes: 88_000, dias: 30 });
  servicio.centro.mockResolvedValue(centroDe([]));
  servicio.plantillas.mockResolvedValue([PLANTILLA]);
  servicio.marcarVistas.mockResolvedValue(undefined);
  vi.mocked(CatalogoCuadroService.listarZonales).mockResolvedValue([
    { id: 7, codigo: "Z7", nombre: "Zonal Calderón" },
  ]);
  vi.mocked(descargarArchivo).mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Reportes · generador", () => {
  it("arma los tres paneles con el tipo, el alcance y las columnas por defecto", async () => {
    montar();
    expect(await screen.findByText("Alcance: toda la AMC")).toBeInTheDocument();
    const tipo = screen.getByRole("group", { name: "Tipo de reporte" });
    expect(within(tipo).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Operativos",
      "Personal",
      "Transporte",
      "Zonas",
    ]);
    expect(within(tipo).getByRole("button", { name: "Operativos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(document.querySelector("[data-contador-columnas]")).toHaveTextContent("4 de 5 columnas");
    expect(elegidas()).toEqual(["Identificador", "Fecha", "Formulario", "Estado del transporte"]);
    expect(await screen.findByText("Estimado: ~1.240 filas · 86 KB")).toBeInTheDocument();
  });

  it("muestra el resumen de filtros y «Limpiar filtros» los quita", async () => {
    montar(`/home/reportes?tipo=operativos&${PERIODO_NOVIEMBRE}&departamento=DMIP_INSPECCIONES&zona=7`);
    const resumen = await screen.findByText(/Operativos · 01\/11\/2026 – 30\/11\/2026/);
    expect(resumen).toHaveTextContent("DMIP · Inspecciones · Zonal Calderón · Todos los formularios");
    // El primero es el del generador; el del centro de descargas va más abajo (barra única, 2026-11-27).
    await userEvent.click(screen.getAllByRole("button", { name: "Limpiar filtros" })[0]);
    expect(url()).not.toContain("departamento");
    expect(url()).not.toContain("zona=");
  });

  it("«Hasta» antes de «Desde»: borde rojo, mensaje y botón bloqueado con el motivo", async () => {
    montar(`/home/reportes?tipo=operativos&desde=2026-11-10&hasta=2026-11-01`);
    await screen.findByText("Alcance: toda la AMC");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "La fecha «Hasta» debe ser igual o posterior a «Desde».",
    );
    expect(screen.getByLabelText("Desde")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Desde")).toHaveClass("input-error");
    expect(screen.getByText("Rango inválido")).toBeInTheDocument();
    const boton = botonGenerar();
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAccessibleDescription("La fecha «Hasta» es anterior a «Desde».");
    await userEvent.click(boton);
    expect(servicio.exportar).not.toHaveBeenCalled();
    expect(servicio.estimar).not.toHaveBeenCalled();
  });

  it("más de 92 días se rechaza con el texto de la referencia", async () => {
    montar(`/home/reportes?tipo=operativos&desde=2026-08-01&hasta=2026-11-01`);
    await screen.findByText("Alcance: toda la AMC");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "El período tiene 93 días: el máximo es 92. Acorte el rango o divídalo en dos reportes.",
    );
    expect(screen.getByText("93 días de 92")).toBeInTheDocument();
    expect(botonGenerar()).toHaveAccessibleDescription("El período supera los 92 días.");
  });

  it("con más de 31 días solo se ofrece «Generar en segundo plano»", async () => {
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("button", { name: "Últimos 90 días" }));
    expect(url()).toContain(`desde=${periodoDeAtajo("ultimos90").desde}`);
    const ahora = screen.getByRole("radio", { name: /Descargar ahora/ });
    expect(ahora).toBeDisabled();
    expect(ahora).not.toBeChecked();
    expect(screen.getByText("Más de 31 días: se generará en segundo plano.")).toBeInTheDocument();
    expect(botonGenerar()).toHaveTextContent("Generar en segundo plano");
    // El motivo va en el tooltip común: también se lee con el teclado (2026-11-10).
    expect(ahora.closest("label")).toHaveAccessibleDescription(/Solo para periodos de hasta 31 días/);
    await userEvent.click(ahora);
    expect(ahora).not.toBeChecked();
  });

  it("las disponibles son chips «+ Nombre» y quitar una elegida no es rojo", async () => {
    montar();
    await screen.findByText("Alcance: toda la AMC");
    const chip = screen.getByRole("button", { name: "Agregar Horario" });
    expect(chip).toHaveTextContent("Horario");
    const quitar = screen.getByRole("button", { name: "Quitar Fecha" });
    expect(quitar.className).not.toMatch(/error|peligro/);
    await userEvent.click(chip);
    expect(elegidas()).toContain("Horario");
  });

  it("las columnas: agregar, subir, bajar, quitar (mínimo 1) y restaurar; el orden viaja al archivo", async () => {
    montar(`/home/reportes?tipo=personal&${PERIODO_NOVIEMBRE}`);
    await screen.findByText("Alcance: toda la AMC");
    expect(elegidas()).toEqual(["Persona", "Cargo"]);

    await userEvent.click(screen.getByRole("button", { name: "Agregar Horas" }));
    expect(screen.getByText("Todas las columnas están incluidas.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Subir Horas" }));
    expect(elegidas()).toEqual(["Persona", "Horas", "Cargo"]);
    expect(screen.getByRole("button", { name: "Subir Persona" })).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(screen.getByRole("button", { name: "Quitar Cargo" }));
    await userEvent.click(screen.getByRole("button", { name: "Quitar Persona" }));
    expect(elegidas()).toEqual(["Horas"]);
    const ultima = screen.getByRole("button", { name: "Quitar Horas" });
    expect(ultima).toHaveAttribute("aria-disabled", "true");
    expect(ultima).toHaveAccessibleDescription("El reporte necesita al menos una columna.");

    servicio.exportar.mockResolvedValue({ archivo: new Blob(["x"]), nombre: "r.xlsx" });
    await userEvent.click(botonGenerar());
    await waitFor(() =>
      expect(servicio.exportar).toHaveBeenCalledWith(
        "personal",
        "xlsx",
        expect.objectContaining({ desde: "2026-11-01", hasta: "2026-11-30" }),
        ["horas"],
        {},
      ),
    );

    await userEvent.click(screen.getByRole("button", { name: "Restaurar" }));
    expect(elegidas()).toEqual(["Persona", "Cargo"]);
  });

  it("«Descargar ahora» en CSV descarga el archivo, avisa y refresca el centro", async () => {
    servicio.exportar.mockResolvedValue({ archivo: new Blob(["x"]), nombre: "reporte.csv" });
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("radio", { name: /CSV/ }));
    await userEvent.click(screen.getByRole("button", { name: "Descargar CSV" }));
    await waitFor(() => expect(descargarArchivo).toHaveBeenCalledWith(expect.any(Blob), "reporte.csv"));
    expect(servicio.exportar).toHaveBeenCalledWith(
      "operativos",
      "csv",
      expect.anything(),
      ["identificador", "fecha", "formulario", "estado"],
      {},
    );
    expect(leerMensajes().toasts.map((t) => t.titulo)).toContain("Descargado: Operativos (CSV)");
    expect(servicio.centro.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("«Generar en segundo plano» encola y avisa", async () => {
    servicio.encolar.mockResolvedValue(ejecucion({ estado: "EN_COLA" }));
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("radio", { name: /Generar en segundo plano/ }));
    await userEvent.click(screen.getByRole("button", { name: "Generar en segundo plano" }));
    await waitFor(() =>
      expect(servicio.encolar).toHaveBeenCalledWith({
        tipo: "operativos",
        formato: "xlsx",
        filtros: expect.objectContaining({ desde: "2026-11-01" }),
        columnas: ["identificador", "fecha", "formulario", "estado"],
      }),
    );
    expect(leerMensajes().toasts).toContainEqual(
      expect.objectContaining({
        titulo: "En cola",
        texto: "Le avisaremos en la campana cuando esté listo.",
      }),
    );
  });

  it("cambiar de tipo deja la URL con el tipo y vuelven las columnas por defecto", async () => {
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("button", { name: "Quitar Fecha" }));
    await userEvent.click(screen.getByRole("button", { name: "Personal" }));
    expect(url()).toContain("tipo=personal");
    expect(elegidas()).toEqual(["Persona", "Cargo"]);
    await userEvent.click(screen.getByRole("button", { name: "Operativos" }));
    expect(elegidas()).toEqual(["Identificador", "Fecha", "Formulario", "Estado del transporte"]);
  });
});

describe("Reportes · aviso de duplicado", () => {
  const REPETIDA = {
    id: "listo-1",
    titulo: "Operativos · Todas las zonas",
    formato: "xlsx" as const,
    solicitadoEn: new Date().toISOString(),
    caducaEn: new Date(Date.now() + 6 * 86_400_000).toISOString(),
  };
  const yaListo = () => ({
    originalError: {
      response: {
        data: {
          statusCode: 409,
          codigo: "REPORTE_YA_LISTO",
          mensaje: "Ya tiene este reporte listo.",
          detalles: { ejecucion: REPETIDA },
        },
      },
    },
  });

  it("si ya lo tiene listo avisa con Descargar, Generar de nuevo y Cerrar", async () => {
    servicio.exportar.mockRejectedValueOnce(yaListo());
    servicio.descargar.mockResolvedValue({ archivo: new Blob(["x"]), nombre: "r.xlsx" });
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(botonGenerar());
    expect(await screen.findByText("Ya tiene este reporte listo")).toBeInTheDocument();
    // No es un error: no sale el modal de fallo.
    expect(leerMensajes().cola).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Descargar" }));
    await waitFor(() => expect(servicio.descargar).toHaveBeenCalledWith("listo-1", "reporte.xlsx"));
    await waitFor(() => expect(descargarArchivo).toHaveBeenCalledWith(expect.any(Blob), "r.xlsx"));
    expect(screen.queryByText("Ya tiene este reporte listo")).toBeNull();
  });

  it("«Generar de nuevo» repite el pedido con repetir; cambiar la configuración oculta el aviso", async () => {
    servicio.exportar
      .mockRejectedValueOnce(yaListo())
      .mockResolvedValue({ archivo: new Blob(["x"]), nombre: "r.xlsx" });
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(botonGenerar());
    await userEvent.click(await screen.findByRole("button", { name: "Generar de nuevo" }));
    await waitFor(() =>
      expect(servicio.exportar).toHaveBeenLastCalledWith(
        "operativos",
        "xlsx",
        expect.anything(),
        expect.any(Array),
        { repetir: true },
      ),
    );

    servicio.exportar.mockRejectedValueOnce(yaListo());
    await userEvent.click(botonGenerar());
    expect(await screen.findByText("Ya tiene este reporte listo")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /CSV/ }));
    expect(screen.queryByText("Ya tiene este reporte listo")).toBeNull();
  });

  it("«Cerrar» lo oculta", async () => {
    servicio.encolar.mockRejectedValueOnce(yaListo());
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("radio", { name: /Generar en segundo plano/ }));
    await userEvent.click(botonGenerar());
    await userEvent.click(await screen.findByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText("Ya tiene este reporte listo")).toBeNull();
  });
});

describe("Reportes · plantillas", () => {
  it("con una plantilla elegida, el pedido lleva su plantillaId", async () => {
    servicio.exportar.mockResolvedValue({ archivo: new Blob(["x"]), nombre: "r.pdf" });
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.selectOptions(screen.getByLabelText("Plantilla"), "Carga semanal del personal");
    await userEvent.click(botonGenerar());
    await waitFor(() =>
      expect(servicio.exportar).toHaveBeenCalledWith(
        "personal",
        "pdf",
        expect.anything(),
        ["horas", "persona"],
        { plantillaId: 9 },
      ),
    );
  });

  it("elegir una plantilla aplica tipo, periodo relativo, filtros, columnas y formato", async () => {
    montar();
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.selectOptions(screen.getByLabelText("Plantilla"), "Carga semanal del personal");
    const semana = periodoDeAtajo("semana");
    expect(url()).toContain("tipo=personal");
    expect(url()).toContain(`desde=${semana.desde}`);
    expect(url()).toContain("zona=7");
    expect(elegidas()).toEqual(["Horas", "Persona"]);
    expect(screen.getByRole("radio", { name: /PDF/ })).toBeChecked();
    expect(leerMensajes().toasts.map((t) => t.titulo)).toContain(
      "Plantilla «Carga semanal del personal» aplicada",
    );
  });

  it("«Guardar como plantilla» exige nombre y guarda tipo, periodo, columnas, filtros y formato", async () => {
    servicio.crearPlantilla.mockResolvedValue({ ...PLANTILLA, id: 10, nombre: "Mi plantilla" });
    montar(`/home/reportes?tipo=operativos&${PERIODO_NOVIEMBRE}&zona=7`);
    await screen.findByText("Alcance: toda la AMC");
    await userEvent.click(screen.getByRole("button", { name: "Guardar como plantilla" }));
    const modal = await screen.findByRole("alertdialog", { name: "Guardar como plantilla" });
    expect(within(modal).getByText(/período «Este mes» · 4 columnas/)).toBeInTheDocument();

    await userEvent.click(within(modal).getByRole("button", { name: "Guardar plantilla" }));
    expect(within(modal).getByText("Escriba un nombre para la plantilla.")).toBeInTheDocument();
    expect(servicio.crearPlantilla).not.toHaveBeenCalled();

    await userEvent.type(within(modal).getByLabelText(/Nombre de la plantilla/), "Mi plantilla");
    await userEvent.click(within(modal).getByRole("button", { name: "Guardar plantilla" }));
    await waitFor(() =>
      expect(servicio.crearPlantilla).toHaveBeenCalledWith({
        nombre: "Mi plantilla",
        tipo: "operativos",
        periodo: "mes",
        columnas: ["identificador", "fecha", "formulario", "estado"],
        formato: "xlsx",
        filtros: { departamento: undefined, formularioId: undefined, zonaId: 7 },
      }),
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByLabelText("Plantilla")).toHaveValue("10");
  });
});

describe("Reportes · centro de descargas", () => {
  const VARIOS = [
    ejecucion({ id: "a", estado: "GENERANDO", progreso: 64, filas: null, tamanoBytes: null, caducaEn: null }),
    ejecucion({ id: "b", tipo: "transporte", formato: "pdf" }),
    ejecucion({ id: "c", estado: "EN_COLA", progreso: 0, filas: null, tamanoBytes: null, caducaEn: null }),
    ejecucion({
      id: "d",
      tipo: "zonas",
      estado: "FALLIDO",
      motivoFallo: "No se pudo generar el reporte. Puede reintentar.",
      filas: null,
      tamanoBytes: null,
      caducaEn: null,
    }),
    ejecucion({ id: "e", estado: "CADUCADO", caducaEn: "2026-11-08T12:00:00.000Z" }),
  ];

  const tabla = () => screen.getByRole("table", { name: "Centro de descargas" });
  const fila = (id: string) => within(tabla()).getAllByRole("row").slice(1)["abcde".indexOf(id)];

  it("cada estado con su etiqueta (icono y texto), el progreso, el motivo y sus acciones", async () => {
    servicio.centro.mockResolvedValue(centroDe(VARIOS));
    montar();
    await screen.findByRole("table", { name: "Centro de descargas" });

    expect(within(fila("a")).getByText("Generando")).toBeInTheDocument();
    expect(within(fila("a")).getByRole("progressbar", { name: /Progreso de/ })).toHaveAttribute("value", "64");
    expect(within(fila("a")).getByText("64 %")).toBeInTheDocument();
    expect(within(fila("a")).getByRole("button", { name: /^Cancelar / })).toBeInTheDocument();

    expect(within(fila("b")).getByText("Listo")).toBeInTheDocument();
    expect(within(fila("b")).getByText("412 KB")).toBeInTheDocument();
    expect(within(fila("b")).getByText("Vence en 7 días")).toBeInTheDocument();
    expect(within(fila("b")).getByRole("button", { name: /^Descargar / })).toBeInTheDocument();

    expect(within(fila("c")).getByText("En cola")).toBeInTheDocument();
    expect(within(fila("d")).getByText("Fallido")).toBeInTheDocument();
    expect(within(fila("d")).getByText("No se pudo generar el reporte. Puede reintentar.")).toBeInTheDocument();
    expect(within(fila("d")).getByRole("button", { name: /^Reintentar / })).toBeInTheDocument();
    expect(within(fila("e")).getByText("Caducado")).toBeInTheDocument();
    expect(within(fila("e")).getByText("Caducó el 08/11")).toBeInTheDocument();
    expect(within(fila("e")).getByRole("button", { name: /^Volver a generar / })).toBeInTheDocument();
    // Cada etiqueta lleva su icono además del texto (regla 6).
    expect(within(fila("e")).getByText("Caducado").closest(".badge")?.querySelector("[data-icono-estado]")).not.toBeNull();
  });

  it("columnas, nombre sin periodo, «Caduca» bajo «Solicitado» y acciones con tooltip", async () => {
    servicio.centro.mockResolvedValue(
      centroDe([ejecucion({ id: "b", titulo: "Semanal norte", plantillaId: 9 })]),
    );
    montar();
    await screen.findByRole("table", { name: "Centro de descargas" });
    expect(
      within(tabla())
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Reporte", "Formato", "Estado", "Periodo", "Tamaño", "Solicitado", "Acciones"]);
    const celdas = within(fila("a")).getAllByRole("cell");
    expect(celdas[0]).toHaveTextContent(/^Semanal norte/);
    expect(celdas[0]).not.toHaveTextContent("01/10");
    expect(celdas[5].querySelector("[data-caduca]")).toHaveTextContent("Vence en 7 días");
    const descargar = within(fila("a")).getByRole("button", { name: "Descargar Semanal norte" });
    expect(descargar).toHaveAccessibleDescription("Descargar");
  });

  it("los filtros por estado llevan su conteo y la vista vacía lo dice", async () => {
    servicio.centro.mockResolvedValue(centroDe([VARIOS[1]]));
    montar();
    const filtro = await screen.findByRole("group", { name: "Filtrar por estado" });
    expect(within(filtro).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Todos (1)",
      "En proceso (0)",
      "Listos (1)",
      "Fallidos (0)",
      "Caducados (0)",
    ]);
    await userEvent.click(within(filtro).getByRole("button", { name: "Fallidos (0)" }));
    expect(screen.getByText("Nada en esta vista")).toBeInTheDocument();
    expect(url()).toContain("centro=FALLIDO");
    expect(screen.getByRole("button", { name: "Quitar caducados" })).toHaveAttribute("aria-disabled", "true");
  });

  it("sin reportes, la pantalla vacía explica qué hacer", async () => {
    montar();
    expect(await screen.findByText("Todavía no ha generado reportes")).toBeInTheDocument();
  });

  it("las acciones llaman al servidor y refrescan la lista", async () => {
    servicio.centro.mockResolvedValue(centroDe(VARIOS));
    servicio.descargar.mockResolvedValue({ archivo: new Blob(["x"]), nombre: "t.pdf" });
    servicio.reintentar.mockResolvedValue(VARIOS[3]);
    servicio.cancelar.mockResolvedValue(VARIOS[0]);
    servicio.quitar.mockResolvedValue(undefined);
    servicio.quitarCaducados.mockResolvedValue(1);
    montar();
    await screen.findByRole("table", { name: "Centro de descargas" });

    await userEvent.click(within(fila("b")).getByRole("button", { name: /^Descargar / }));
    await waitFor(() => expect(descargarArchivo).toHaveBeenCalledWith(expect.any(Blob), "t.pdf"));
    await userEvent.click(within(fila("d")).getByRole("button", { name: /^Reintentar / }));
    await waitFor(() => expect(servicio.reintentar).toHaveBeenCalledWith("d"));
    await userEvent.click(within(fila("e")).getByRole("button", { name: /^Volver a generar / }));
    await waitFor(() => expect(servicio.reintentar).toHaveBeenCalledWith("e"));
    await userEvent.click(within(fila("a")).getByRole("button", { name: /^Cancelar / }));
    await waitFor(() => expect(servicio.cancelar).toHaveBeenCalledWith("a"));
    await userEvent.click(within(fila("c")).getByRole("button", { name: /^Quitar de la lista / }));
    await waitFor(() => expect(servicio.quitar).toHaveBeenCalledWith("c"));
    await userEvent.click(screen.getByRole("button", { name: "Quitar caducados" }));
    await waitFor(() => expect(servicio.quitarCaducados).toHaveBeenCalled());
    expect(servicio.centro.mock.calls.length).toBeGreaterThanOrEqual(7);
  });

  it("desde la campana (?centro=LISTO) filtra en «Listos» y marca los vistos", async () => {
    servicio.centro.mockResolvedValue(centroDe([ejecucion({ visto: false })], 1));
    montar(`/home/reportes?tipo=operativos&${PERIODO_NOVIEMBRE}&centro=LISTO`);
    const filtro = await screen.findByRole("group", { name: "Filtrar por estado" });
    expect(within(filtro).getByRole("button", { name: "Listos (1)" })).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(servicio.marcarVistas).toHaveBeenCalled());
  });

  it("sondea cada 10 s mientras hay algo en proceso, avisa al terminar y luego se detiene", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    servicio.centro
      .mockResolvedValueOnce(centroDe([ejecucion({ id: "a", estado: "GENERANDO", progreso: 30 })]))
      .mockResolvedValue(centroDe([ejecucion({ id: "a", estado: "LISTO", visto: false })], 1));
    montar();
    await screen.findByText("Generando");
    expect(servicio.centro).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVALO_SONDEO_MS);
    });
    await screen.findByText("Listo");
    expect(servicio.centro).toHaveBeenCalledTimes(2);
    const aviso = leerMensajes().toasts.find(
      (t) => t.titulo === "Su reporte en segundo plano está listo para descargar",
    );
    expect(aviso?.accion?.texto).toBe("Ver");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVALO_SONDEO_MS * 3);
    });
    // Sin nada en proceso no vuelve a consultar.
    expect(servicio.centro).toHaveBeenCalledTimes(2);
  });
});

describe("Reportes · ErrorBoundary", () => {
  it("si el generador falla al pintarse, se ve el aviso con [Reintentar] y el centro sigue", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    servicio.configuracion.mockResolvedValue({
      ...CONFIGURACION,
      // Respuesta incompleta: el alcance sin su lista de formularios.
      tipos: [
        {
          tipo: "operativos",
          alcance: { ...ALCANCE, formularios: undefined as never },
          columnas: CONFIGURACION.tipos[0].columnas,
        },
      ],
    });
    montar();
    expect(await screen.findByText("No se pudo mostrar el generador de reportes")).toBeInTheDocument();
    expect(screen.getByText("Todavía no ha generado reportes")).toBeInTheDocument();
    servicio.configuracion.mockResolvedValue(CONFIGURACION);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Alcance: toda la AMC")).toBeInTheDocument();
  });
});

describe("Reportes · reglas puras", () => {
  it("el periodo: días inclusivos y los textos de la validación", () => {
    expect(diasDelPeriodo("2026-11-01", "2026-11-30")).toBe(30);
    expect(motivoDelPeriodo("2026-11-01", "2026-11-30", 92)).toBeNull();
    expect(motivoDelPeriodo("2026-11-02", "2026-11-01", 92)).toBe(
      "La fecha «Hasta» debe ser igual o posterior a «Desde».",
    );
    expect(periodoDeAtajo("ultimos90", "2026-11-10")).toEqual({ desde: "2026-08-13", hasta: "2026-11-10" });
    expect(periodoDeAtajo("semana", "2026-11-12")).toEqual({ desde: "2026-11-09", hasta: "2026-11-15" });
  });

  it("mover una columna fuera de rango no cambia nada", () => {
    expect(moverColumna(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(moverColumna(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
  });

  it("solo avisa de los que pasaron de en proceso a terminados", () => {
    const antes = [ejecucion({ id: "a", estado: "GENERANDO" }), ejecucion({ id: "b", estado: "LISTO" })];
    const ahora = [ejecucion({ id: "a", estado: "FALLIDO", motivoFallo: "x" }), ejecucion({ id: "b" })];
    expect(recienTerminados(antes, ahora).map((e) => e.id)).toEqual(["a"]);
  });

  it("la caducidad se dice en días", () => {
    const ahora = new Date("2026-11-10T15:00:00.000Z");
    expect(textoCaducidad(ejecucion({ caducaEn: "2026-11-17T15:00:00.000Z" }), ahora)).toBe("Vence en 7 días");
    expect(textoCaducidad(ejecucion({ caducaEn: "2026-11-10T20:00:00.000Z" }), ahora)).toBe("Vence hoy");
    expect(textoCaducidad(ejecucion({ estado: "EN_COLA", caducaEn: null }), ahora)).toBe("—");
  });
});
