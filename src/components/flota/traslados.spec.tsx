/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Traslados entre zonales
 * Archivo: traslados.spec.tsx
 * Responsabilidad: Verificar la matriz de traslados: cuadrada y agrupada, guarda solo lo tocado, la
 *                  simetría, la validación 5–240, ▲, completar con el regreso, el contador, restablecer
 *                  con confirmación, la base Matriz, DMQ y el aviso de impacto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AdminTrasladosPage from "../../pages/AdminTrasladosPage.tsx";
import { TrasladosService, type MatrizTraslados } from "../../services/traslados.service.ts";

vi.mock("../../services/traslados.service.ts", () => ({
  TrasladosService: {
    obtener: vi.fn(),
    guardar: vi.fn(),
    verificarImpacto: vi.fn(),
    confirmarBase: vi.fn(),
  },
}));

const SIN_IMPACTO = {
  desde: "2026-10-20",
  hasta: "2026-12-18",
  afectadas: 0,
  nuevasNoLlega: [],
  resueltas: 0,
};

const matrizBase = (): MatrizTraslados => ({
  zonales: [
    { id: 1, nombre: "Zonal Calderón", sector: "NORTE", codigo: "CALDERON" },
    { id: 2, nombre: "Zonal Quitumbe", sector: "SUR", codigo: "QUITUMBE" },
    { id: 3, nombre: "Zonal Chocó Andino", sector: "NORTE", codigo: "CHOCO_ANDINO", fueraDelMaximo: true },
    { id: 11, nombre: "DMQ", sector: null, esTodoElDistrito: true, codigo: "DMQ" },
  ],
  pares: [
    { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 45 },
    { zonalOrigenId: 3, zonalDestinoId: 1, minutos: 90 },
  ],
  reglaGeneral: { mismaZona: 10, mismoSector: 20, otroSector: 40 },
});

let matriz: MatrizTraslados;

beforeEach(() => {
  vi.clearAllMocks();
  matriz = matrizBase();
  // Una copia en cada lectura: como el servidor, la relectura trae un objeto nuevo.
  vi.mocked(TrasladosService.obtener).mockImplementation(() => Promise.resolve(structuredClone(matriz)));
  vi.mocked(TrasladosService.guardar).mockResolvedValue({ guardados: 2 });
  vi.mocked(TrasladosService.verificarImpacto).mockResolvedValue(SIN_IMPACTO);
  vi.mocked(TrasladosService.confirmarBase).mockResolvedValue();
});

const pintar = async () => {
  render(
    <MemoryRouter>
      <AdminTrasladosPage />
    </MemoryRouter>,
  );
  await screen.findByText(/misma zonal 10 min · mismo sector 20 min · otro sector 40 min/);
};

const celda = (origen: string, destino: string) =>
  screen.getByRole("textbox", { name: `Minutos de ${origen} a ${destino}` });

/** Escribe en una celda y la confirma (sale con Tab). */
const escribir = async (usuario: ReturnType<typeof userEvent.setup>, origen: string, destino: string, texto: string) => {
  await usuario.clear(celda(origen, destino));
  if (texto) await usuario.type(celda(origen, destino), texto);
  await usuario.tab();
};

describe("Traslados entre zonales", () => {
  it("matriz cuadrada: las mismas zonales como fila y columna, sin DMQ y sin el prefijo «Zonal»", async () => {
    await pintar();

    const tabla = screen.getByRole("table");
    // Solo los encabezados de zonal (la fila de sectores es aparte, con colSpan).
    const columnas = [...tabla.querySelectorAll('th[scope="col"]')]
      .slice(1)
      .map((th) => th.textContent ?? "");
    const filas = within(tabla)
      .getAllByRole("rowheader")
      .map((th) => th.textContent ?? "");
    for (const nombre of ["Calderón", "Chocó Andino", "Quitumbe"]) {
      expect(columnas.some((texto) => texto.includes(nombre))).toBe(true);
      expect(filas.some((texto) => texto.includes(nombre))).toBe(true);
    }
    expect(columnas).toHaveLength(filas.length);
    expect(screen.queryByText(/Zonal Calderón/)).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /DMQ/ })).not.toBeInTheDocument();
    // Agrupada por sector: Norte (Calderón, Chocó Andino) antes que Sur (Quitumbe).
    expect(filas.findIndex((t) => t.includes("Quitumbe"))).toBeGreaterThan(
      filas.findIndex((t) => t.includes("Chocó Andino")),
    );
  });

  it("el sector va en su propia fila de encabezado, centrado sobre todas las columnas de su grupo", async () => {
    await pintar();

    const sectores = [...screen.getByRole("table").querySelectorAll('th[scope="colgroup"]')];
    expect(sectores.map((th) => [th.textContent, th.getAttribute("colspan")])).toEqual([
      ["Norte", "2"],
      ["Sur", "1"],
    ]);
    expect(sectores[0].className).toMatch(/text-center/);
  });

  it("los enlaces de la nota de DMQ y de la base no se subrayan; los puntos sin zonal llevan a Catálogos › Puntos", async () => {
    matriz.puntosSinZonal = [{ id: 7, nombre: "Todo el distrito", formulario: "FIJOS" }];
    await pintar();

    const enlace = screen.getByRole("link", { name: /1 punto de encuentro sin zonal/ });
    expect(enlace).toHaveAttribute("href", "/home/administracion/catalogos-cuadro?tab=puntos");
    expect(enlace.className).toMatch(/no-underline/);
  });

  it("propio con mapa de calor; regla general punteada; diagonal fija; tooltip con el regreso", async () => {
    await pintar();

    expect(celda("Calderón", "Quitumbe")).toHaveValue("45");
    expect(celda("Calderón", "Quitumbe").className).toMatch(/app-calor-2/);
    expect(celda("Quitumbe", "Calderón")).toHaveValue("");
    expect(celda("Quitumbe", "Calderón")).toHaveAttribute("placeholder", "40");
    expect(celda("Quitumbe", "Calderón").className).toMatch(/border-dashed/);
    expect(screen.getByRole("textbox", { name: "Minutos dentro de Calderón (fijo)" })).toBeDisabled();
    expect(celda("Calderón", "Quitumbe").closest("td")).toHaveAttribute(
      "title",
      "Calderón → Quitumbe · 45 min · propio · Regreso: 40 min (regla general)",
    );
  });

  it("«Aplicar también al regreso» está activo y copia en B→A; apagado, solo A→B; guarda solo lo tocado", async () => {
    const usuario = userEvent.setup();
    await pintar();

    expect(screen.getByRole("checkbox", { name: "Aplicar también al regreso (B→A)" })).toBeChecked();
    await escribir(usuario, "Calderón", "Quitumbe", "35");
    expect(celda("Quitumbe", "Calderón")).toHaveValue("35");
    expect(screen.getByRole("button", { name: "Guardar cambios (2)" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("checkbox", { name: "Aplicar también al regreso (B→A)" }));
    await escribir(usuario, "Calderón", "Chocó Andino", "80");
    expect(celda("Chocó Andino", "Calderón")).toHaveValue("90");

    await usuario.click(screen.getByRole("button", { name: "Guardar cambios (3)" }));
    await waitFor(() => expect(TrasladosService.guardar).toHaveBeenCalledTimes(1));
    expect(vi.mocked(TrasladosService.guardar).mock.calls[0][0]).toEqual(
      expect.arrayContaining([
        { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 35 },
        { zonalOrigenId: 2, zonalDestinoId: 1, minutos: 35 },
        { zonalOrigenId: 1, zonalDestinoId: 3, minutos: 80 },
      ]),
    );
  });

  it("fuera de 5–240 avisa y se descarta; vaciar la celda la devuelve a la regla general", async () => {
    const usuario = userEvent.setup();
    await pintar();

    await escribir(usuario, "Calderón", "Quitumbe", "3");
    expect(await screen.findByText("Ingrese entre 5 y 240 minutos")).toBeInTheDocument();
    expect(celda("Calderón", "Quitumbe")).toHaveValue("45");
    await escribir(usuario, "Calderón", "Quitumbe", "241");
    expect(celda("Calderón", "Quitumbe")).toHaveValue("45");
    expect(screen.getByRole("button", { name: "Sin cambios" })).toHaveAttribute("aria-disabled", "true");

    await escribir(usuario, "Calderón", "Quitumbe", "");
    expect(celda("Calderón", "Quitumbe")).toHaveValue("");
  });

  it("▲ cuando A→C supera en más de 20 min a A→B + B→C con tiempos propios", async () => {
    matriz.pares = [
      { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 20 },
      { zonalOrigenId: 2, zonalDestinoId: 3, minutos: 20 },
      { zonalOrigenId: 1, zonalDestinoId: 3, minutos: 70 },
    ];
    await pintar();

    const td = celda("Calderón", "Chocó Andino").closest("td") as HTMLElement;
    expect(within(td).getByLabelText("Hay una ruta más corta")).toBeInTheDocument();
    expect(td.getAttribute("title")).toContain("▲ Pasando por Quitumbe: 40 min");
    expect(
      within(celda("Calderón", "Quitumbe").closest("td") as HTMLElement).queryByLabelText("Hay una ruta más corta"),
    ).not.toBeInTheDocument();
  });

  it("punto violeta cuando ida y vuelta son distintas", async () => {
    matriz.pares = [
      { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 45 },
      { zonalOrigenId: 2, zonalDestinoId: 1, minutos: 50 },
    ];
    await pintar();

    expect(
      within(celda("Calderón", "Quitumbe").closest("td") as HTMLElement).getByLabelText("Ida y vuelta distintas"),
    ).toBeInTheDocument();
  });

  it("«Completar con el tiempo de regreso» solo llena los vacíos y queda sin guardar", async () => {
    const usuario = userEvent.setup();
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Completar con el tiempo de regreso" }));
    // Quitumbe→Calderón estaba vacío y toma 45; Calderón→Chocó Andino toma 90; lo propio no cambia.
    expect(celda("Quitumbe", "Calderón")).toHaveValue("45");
    expect(celda("Calderón", "Chocó Andino")).toHaveValue("90");
    expect(celda("Calderón", "Quitumbe")).toHaveValue("45");
    expect(celda("Chocó Andino", "Quitumbe")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Guardar cambios (2)" })).toBeInTheDocument();
    expect(TrasladosService.guardar).not.toHaveBeenCalled();
  });

  it("«Pares sin tiempo propio: N» resalta esas celdas", async () => {
    const usuario = userEvent.setup();
    await pintar();

    const chip = screen.getByRole("button", { name: /Pares sin tiempo propio: 4/ });
    await usuario.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(celda("Quitumbe", "Calderón").closest("td")?.className).toMatch(/bg-aviso-fondo/);
    expect(celda("Calderón", "Quitumbe").closest("td")?.className).not.toMatch(/bg-aviso-fondo/);
  });

  it("«Restablecer todo…» pide confirmar con cuántos tiempos propios se borran", async () => {
    const usuario = userEvent.setup();
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Restablecer todo…" }));
    const dialogo = await screen.findByRole("alertdialog", { name: /Volver todo a la regla general/ });
    expect(dialogo).toHaveTextContent("Se borrarán 2 tiempos propios");
    expect(celda("Calderón", "Quitumbe")).toHaveValue("45");

    await usuario.click(within(dialogo).getByRole("button", { name: "Restablecer" }));
    await waitFor(() => expect(celda("Calderón", "Quitumbe")).toHaveValue(""));
    expect(screen.getByRole("button", { name: "Guardar cambios (2)" })).toBeInTheDocument();
  });

  it("DMQ: la nota dice cómo se calcula y lista los puntos de encuentro sin zonal", async () => {
    matriz.puntosSinZonal = [{ id: 7, nombre: "Todo el distrito", formulario: "FIJOS" }];
    await pintar();

    expect(
      screen.getByText(/DMQ no tiene tiempos propios: se usa la zonal del punto de encuentro/),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 punto de encuentro sin zonal/)).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Puntos de encuentro sin zonal" })).getByText(/Todo el distrito/),
    ).toBeInTheDocument();
  });
});

describe("Traslados entre zonales · base Matriz (2026-11-24)", () => {
  const conBase = () => {
    matriz.zonales = [
      {
        id: 9,
        nombre: "Matriz",
        sector: "CENTRO",
        codigo: "MATRIZ",
        esBase: true,
        confirmada: false,
        direccion: "Alpallana y Francisco Flor, Quito",
      },
      { id: 6, nombre: "Zonal La Mariscal", sector: "CENTRO", codigo: "LA_MARISCAL" },
      ...matriz.zonales,
    ];
  };

  it("encabeza la matriz, con «confirmar zonal», su dirección y la propuesta precargada sin guardar", async () => {
    conBase();
    await pintar();

    const filas = screen.getAllByRole("rowheader").map((th) => th.textContent ?? "");
    expect(filas[0]).toContain("Matriz");
    expect(filas[0]).toContain("confirmar zonal");
    expect(filas[0]).toContain("Centro · Alpallana y Francisco Flor");
    await waitFor(() => expect(celda("Matriz", "La Mariscal")).toHaveValue("10"));
    expect(celda("La Mariscal", "Matriz")).toHaveValue("10");
    expect(celda("Matriz", "Chocó Andino")).toHaveValue("105");
    expect(screen.getByText(/se precargaron como propuesta tomando como base La Mariscal/)).toBeInTheDocument();
    expect(TrasladosService.guardar).not.toHaveBeenCalled();
  });

  it("al guardar la propuesta, la base queda sin pares en regla general", async () => {
    const usuario = userEvent.setup();
    conBase();
    vi.mocked(TrasladosService.guardar).mockImplementation((pares) => {
      matriz.pares = [
        ...matriz.pares,
        ...pares.flatMap((p) => (p.minutos === null ? [] : [p as { zonalOrigenId: number; zonalDestinoId: number; minutos: number }])),
      ];
      return Promise.resolve({ guardados: pares.length });
    });
    await pintar();

    // La propuesta llena los pares de la base: ninguno queda en la regla general.
    await screen.findByText(/se precargaron como propuesta/);
    expect(screen.queryByText(/Matriz \(base de salida\)/)).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: /^Guardar cambios/ }));
    await waitFor(() => expect(TrasladosService.guardar).toHaveBeenCalledTimes(1));
    expect(vi.mocked(TrasladosService.guardar).mock.calls[0][0]).toEqual(
      expect.arrayContaining([
        { zonalOrigenId: 9, zonalDestinoId: 6, minutos: 10 },
        { zonalOrigenId: 6, zonalDestinoId: 9, minutos: 10 },
      ]),
    );
    await waitFor(() =>
      expect(screen.queryByText(/se precargaron como propuesta/)).not.toBeInTheDocument(),
    );
    expect(screen.queryByText(/Matriz \(base de salida\)/)).not.toBeInTheDocument();
  });

  it("«Confirmar zonal» llama al servidor y relee", async () => {
    const usuario = userEvent.setup();
    conBase();
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Confirmar zonal" }));
    await waitFor(() => expect(TrasladosService.confirmarBase).toHaveBeenCalledTimes(1));
    expect(TrasladosService.obtener).toHaveBeenCalledTimes(2);
  });
});

describe("Traslados entre zonales · aviso de impacto antes de guardar (2026-10-20)", () => {
  const AFECTA = {
    desde: "2026-10-20",
    hasta: "2026-12-18",
    afectadas: 1,
    nuevasNoLlega: [
      {
        fecha: "2026-10-21",
        conductor: "Jose Luis Sosa",
        placa: "PMA-3370",
        desde: "OCPMO-001 (dejar)",
        hacia: "OCPMO-005 (completo)",
        fin: "08H30",
        inicio: "08H50",
        huecoMin: 20,
        antesMin: 15,
        despuesMin: 45,
        faltanMin: 25,
        mensaje: "No llega…",
      },
    ],
    resueltas: 0,
  };

  const subirUnPar = async () => {
    const usuario = userEvent.setup();
    await pintar();
    await usuario.click(screen.getByRole("checkbox", { name: "Aplicar también al regreso (B→A)" }));
    await escribir(usuario, "Calderón", "Quitumbe", "90");
    await usuario.click(screen.getByRole("button", { name: "Guardar cambios (1)" }));
    return usuario;
  };

  it("sin asignaciones afectadas guarda directo, después de verificar", async () => {
    await subirUnPar();

    await waitFor(() => expect(TrasladosService.guardar).toHaveBeenCalledTimes(1));
    expect(TrasladosService.verificarImpacto).toHaveBeenCalledWith([
      { zonalOrigenId: 1, zonalDestinoId: 2, minutos: 90 },
    ]);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("con asignaciones afectadas avisa ANTES de guardar, y solo «Guardar igual» guarda", async () => {
    vi.mocked(TrasladosService.verificarImpacto).mockResolvedValue(AFECTA);
    const usuario = await subirUnPar();

    const aviso = await screen.findByRole("alertdialog", { name: /Advertencia de impacto/ });
    expect(aviso).toHaveTextContent("afectará la viabilidad de 1 asignación existente");
    expect(aviso).toHaveTextContent("entre hoy (20/10) y el 21/10");
    expect(TrasladosService.guardar).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: "Guardar igual" }));
    await waitFor(() => expect(TrasladosService.guardar).toHaveBeenCalledTimes(1));
  });

  it("«Cancelar» no guarda y conserva lo escrito", async () => {
    vi.mocked(TrasladosService.verificarImpacto).mockResolvedValue(AFECTA);
    const usuario = await subirUnPar();

    await screen.findByRole("alertdialog", { name: /Advertencia de impacto/ });
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(TrasladosService.guardar).not.toHaveBeenCalled();
    expect(celda("Calderón", "Quitumbe")).toHaveValue("90");
  });

  it("si no se pudo verificar, no bloquea: lo dice y deja guardar igual", async () => {
    vi.mocked(TrasladosService.verificarImpacto).mockRejectedValue(new Error("sin red"));
    const usuario = await subirUnPar();

    await screen.findByRole("alertdialog", { name: /No se pudo verificar el impacto/ });
    await usuario.click(screen.getByRole("button", { name: "Guardar igual" }));
    await waitFor(() => expect(TrasladosService.guardar).toHaveBeenCalledTimes(1));
  });
});
