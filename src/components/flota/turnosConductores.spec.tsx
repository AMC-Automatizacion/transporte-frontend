/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Turnos de conductores
 * Archivo: turnosConductores.spec.tsx
 * Responsabilidad: Verificar la matriz de turnos de conductores (la matriz común con su configuración):
 *                  popover del turno, rango con Mayús, ausencias, cambios sin publicar y deshacer, rachas sin
 *                  libre, cobertura, cajón con escalonado y lo propio de la DAF (copiar mes, propuesta, PDF y
 *                  mínimos). Prototipo de Turnos del 2026-11-24.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Como en `matrizCobertura.spec`, el servidor se dobla con un almacén en memoria: las escrituras lo
 * modifican y la relectura silenciosa devuelve lo mismo que se ve.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import TurnosConductoresPage from "../../pages/TurnosConductoresPage.tsx";
import { TurnosConductoresService } from "../../services/turnosConductores.service.ts";
import { aMatrizComun } from "../../services/turnosConductores.service.ts";
import { CatalogoCuadroService } from "../../services/catalogoCuadro.service.ts";
import { FlotaService } from "../../services/flota.service.ts";
import { toast } from "../../utils/mensaje.ts";
import type {
  CambioCelda,
  MatrizCobertura as Matriz,
  PersonaCobertura,
} from "../../interfaces/Cobertura.ts";

vi.mock("../../services/turnosConductores.service.ts", async (original) => ({
  ...(await original<typeof import("../../services/turnosConductores.service.ts")>()),
  TurnosConductoresService: {
    obtenerMatriz: vi.fn(),
    editarCelda: vi.fn(),
    aplicarLote: vi.fn(),
    proponerRotacion: vi.fn(),
    proponerMes: vi.fn(),
    publicar: vi.fn(),
    exportar: vi.fn(),
  },
}));

// La página pregunta `flota:ausencias` para abrir las ausencias desde el nombre (2026-11-26).
const permisos = vi.hoisted(() => ({ concedidos: new Set<string>(["flota:ausencias", "flota:administrar"]) }));
vi.mock("../../hooks/usePermiso.ts", () => ({
  usePermiso: (...requeridos: string[]) => requeridos.some((p) => permisos.concedidos.has(p)),
}));

vi.mock("../../services/flota.service.ts", () => ({
  FlotaService: {
    listarConductores: vi.fn(),
    ausenciasDeConductor: vi.fn().mockResolvedValue([]),
    registrarAusenciaConductor: vi.fn(),
    retirarAusenciaConductor: vi.fn(),
  },
}));

vi.mock("../../services/catalogoCuadro.service.ts", () => ({
  CatalogoCuadroService: { listarZonales: vi.fn().mockResolvedValue([]) },
}));

const DIAS = Array.from(
  { length: 7 },
  (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`,
);

/** Dos conductores del Norte; PÉREZ tiene vacaciones el 03. */
let almacen: PersonaCobertura[];
/** Lo que cada prueba puede cambiar del mes: sus días, su estado y los requeridos por día. */
let diasDelMes: string[];
let estadoDelMes: Matriz["estadoMes"];
let requeridos: Record<string, number>;

const nuevoAlmacen = (dias: string[] = DIAS): PersonaCobertura[] =>
  aMatrizComun({
    mes: "2026-11",
    dias,
    conductores: [
      {
        conductorId: 10,
        nombre: "PÉREZ JUAN",
        sector: "NORTE",
        jornada: "Lunes a Viernes 8 horas",
        celdas: dias.map((fecha, i) => ({
          fecha,
          estado: i === 2 ? "VACACIONES" : null,
          esAusencia: i === 2,
        })),
      },
      {
        conductorId: 11,
        nombre: "LOOR ANA",
        sector: "NORTE",
        jornada: "Lunes a Domingo 24/7",
        celdas: dias.map((fecha) => ({ fecha, estado: null, esAusencia: false })),
      },
    ],
    totales: [],
    estadoMes: "BORRADOR",
  }).personas;

const escribir = (cambio: CambioCelda): boolean => {
  const celda = almacen
    .find((p) => p.funcionarioId === cambio.funcionarioId)
    ?.celdas.find((c) => c.fecha === cambio.fecha);
  if (!celda || celda.esAusencia) return false;
  celda.estado = cambio.estado;
  return true;
};

const matrizDelAlmacen = (): Matriz => ({
  mes: "2026-11",
  dias: diasDelMes,
  personas: structuredClone(almacen),
  totales: [],
  estadoMes: estadoDelMes,
  avisosConfigurados: false,
  requeridos,
  maxDiasSinLibre: 6,
});

const celda = (nombre: string, dia: string): HTMLElement =>
  screen.getByRole("gridcell", {
    name: new RegExp(`^${nombre} · \\S+ ${dia} · `),
  });

const pintar = async (consulta = "") => {
  // La página lee la fecha de trabajo de la DAF de la URL (2026-10-06): necesita un enrutador.
  render(
    <MemoryRouter initialEntries={[`/?fecha=2026-11-05${consulta}`]}>
      <TurnosConductoresPage />
    </MemoryRouter>,
  );
  await screen.findByRole("grid");
};

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.clearAllMocks();
  // 2026-11-26: los días anteriores a hoy ya no se editan. Hoy es el 1 de noviembre, salvo donde una
  // prueba fija otra fecha.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 1, 8));
  permisos.concedidos = new Set(["flota:ausencias", "flota:administrar"]);
  almacen = nuevoAlmacen();
  diasDelMes = DIAS;
  estadoDelMes = "BORRADOR";
  requeridos = {};
  vi.mocked(TurnosConductoresService.obtenerMatriz).mockImplementation(() =>
    Promise.resolve(matrizDelAlmacen()),
  );
  vi.mocked(TurnosConductoresService.editarCelda).mockImplementation(
    (funcionarioId, fecha, estado) => {
      escribir({ funcionarioId, fecha, estado });
      return Promise.resolve();
    },
  );
  vi.mocked(TurnosConductoresService.aplicarLote).mockImplementation(
    (celdas) => {
      const omitidas = celdas
        .filter((c) => !escribir(c))
        .map((c) => ({ ...c, motivo: "ausencia registrada" }));
      return Promise.resolve({
        aplicadas: celdas.length - omitidas.length,
        omitidas,
      });
    },
  );
  vi.mocked(TurnosConductoresService.publicar).mockResolvedValue({
    estadoMes: "PUBLICADO",
    celdasVacias: 0,
  });
});

/** Abre el popover del día y elige un turno. */
const elegirTurno = async (
  usuario: ReturnType<typeof userEvent.setup>,
  nombre: string,
  dia: string,
  turno: string,
) => {
  await usuario.click(celda(nombre, dia));
  const popover = await screen.findByRole("dialog", { name: `Turno de ${nombre}` });
  await usuario.click(within(popover).getByRole("button", { name: turno }));
};

describe("Turnos de conductores", () => {
  it("lleva su título, la regla de oferta en la nota y agrupa por sector (sin «Cambiar zona»)", async () => {
    await pintar();

    expect(
      screen.getByRole("heading", { level: 1, name: "Turnos de conductores" }),
    ).toBeInTheDocument();
    const nota = screen.getByText(/La carga el jefe de la DAF antes de fin de mes\./);
    expect(nota.closest("[data-nota-panel]")).toHaveTextContent(
      "La asignación de transporte solo ofrece al conductor en un día con turno (D, N, E o A). Sin turno, libre o ausencia: no se ofrece. La carga el jefe de la DAF antes de fin de mes.",
    );
    expect(screen.getByRole("rowheader", { name: "Norte" })).toBeInTheDocument();
    expect(screen.queryByText(/Norte \(\d+\)/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cambiar zona/ })).not.toBeInTheDocument();
    expect(CatalogoCuadroService.listarZonales).not.toHaveBeenCalled();
  });

  it("plantilla: estado del mes y ‹ mes › en el encabezado; «Exportar ▾» y «Publicar» en la cabecera, sin la propuesta", async () => {
    await pintar();

    const encabezado = screen
      .getByRole("heading", { level: 1, name: "Turnos de conductores" })
      .closest("header") as HTMLElement;
    expect(within(encabezado).getByText("Transporte · DAF")).toBeInTheDocument();
    expect(within(encabezado).getByText("noviembre de 2026")).toBeInTheDocument();
    const chips = encabezado.querySelector("[data-chips-encabezado]") as HTMLElement;
    expect(within(chips).getByText("Borrador")).toBeInTheDocument();

    const cabeceraAzul = screen
      .getByRole("heading", { level: 2, name: "Turnos de noviembre" })
      .closest(".app-section-header") as HTMLElement;
    expect(within(cabeceraAzul).getByRole("button", { name: "Exportar ▾" })).toBeInTheDocument();
    // Sin cambios, «Publicar» se apaga con su motivo.
    expect(within(cabeceraAzul).getByRole("button", { name: "Publicado" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.queryByRole("button", { name: "Generar propuesta del mes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Exportar Excel" })).not.toBeInTheDocument();
  });

  it("leyenda: «Sin turno» y la regla de oferta; ya no dice «Vacío: sin restricción»", async () => {
    await pintar();

    for (const turno of ["ECU noche", "Libre", "Administrativo"]) {
      expect(screen.getByText(turno)).toBeInTheDocument();
    }
    expect(screen.queryByText("Vacío: sin restricción")).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Sin turno, libre o ausencia: no se ofrece\./).length,
    ).toBeGreaterThan(0);
    expect(celda("LOOR ANA", "01")).toHaveAttribute(
      "title",
      "Sin turno: no se ofrece en la asignación",
    );
  });

  it("bajo el nombre, «Turno base» y el «＋» dice «Asignar turnos solo a <nombre>»", async () => {
    almacen[1].celdas[0].estado = "NOCHE";
    almacen[1].celdas[1].estado = "NOCHE";
    almacen[1].celdas[2].estado = "DIA";
    await pintar();

    expect(screen.getByText("Turno base: Noche")).toBeInTheDocument();
    expect(screen.getByText("Turno base: sin turno")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Asignar turnos solo a LOOR ANA" })).toBeInTheDocument();
  });

  it("quien no tiene ningún turno lo dice un aviso de advertencia con «Asignar turnos a quienes faltan»", async () => {
    almacen[1].celdas[0].estado = "DIA";
    await pintar();

    const aviso = screen
      .getByText(/1 conductor no tiene ningún turno en noviembre/)
      .closest('[data-variante="advertencia"]') as HTMLElement;
    expect(within(aviso).getByRole("button", { name: "Asignar turnos a quienes faltan" })).toBeInTheDocument();
  });

  it("el clic abre el popover con D, N, E, L, A y «Sin turno», y escribe lo elegido", async () => {
    const usuario = userEvent.setup();
    await pintar();

    await usuario.click(celda("LOOR ANA", "01"));
    const popover = await screen.findByRole("dialog", { name: "Turno de LOOR ANA" });
    for (const nombre of ["Día", "Noche", "ECU noche", "Libre", "Administrativo", "Sin turno"]) {
      expect(within(popover).getByRole("button", { name: nombre })).toBeInTheDocument();
    }
    await usuario.click(within(popover).getByRole("button", { name: "ECU noche" }));
    await waitFor(() =>
      expect(TurnosConductoresService.editarCelda).toHaveBeenCalledWith(11, "2026-11-01", "ECU_NOCHE"),
    );
    expect(screen.queryByRole("dialog", { name: "Turno de LOOR ANA" })).not.toBeInTheDocument();

    await elegirTurno(usuario, "LOOR ANA", "01", "Sin turno");
    await waitFor(() =>
      expect(TurnosConductoresService.editarCelda).toHaveBeenLastCalledWith(11, "2026-11-01", null),
    );
  });

  it("Mayús + clic aplica el turno a un rango del mismo conductor y nunca toca la ausencia", async () => {
    const usuario = userEvent.setup();
    await pintar();

    await usuario.click(celda("PÉREZ JUAN", "01"));
    await usuario.keyboard("{Shift>}");
    await usuario.click(celda("PÉREZ JUAN", "05"));
    await usuario.keyboard("{/Shift}");
    const popover = await screen.findByRole("dialog", { name: "Turno de PÉREZ JUAN" });
    expect(within(popover).getByText(/del 1 al 5/)).toBeInTheDocument();

    await usuario.click(within(popover).getByRole("button", { name: "Noche" }));
    await waitFor(() => expect(TurnosConductoresService.aplicarLote).toHaveBeenCalledTimes(1));
    const lote = vi.mocked(TurnosConductoresService.aplicarLote).mock.calls[0][0];
    expect(lote.map((c) => c.fecha)).toEqual([
      "2026-11-01",
      "2026-11-02",
      "2026-11-04",
      "2026-11-05",
    ]);
    expect(lote.every((c) => c.estado === "NOCHE")).toBe(true);
  });

  it("las ausencias no son editables: rayadas, bloqueadas y se editan en Ausencias", async () => {
    const usuario = userEvent.setup();
    await pintar();

    const ausencia = celda("PÉREZ JUAN", "03");
    expect(ausencia).toHaveAttribute("aria-readonly", "true");
    // 2026-11-26 (D2): con `flota:ausencias` el nombre abre las ausencias, y la celda lo dice.
    expect(ausencia).toHaveAttribute("title", "Vacaciones (toque el nombre para ver sus ausencias)");
    expect(ausencia.className).toMatch(/repeating-linear-gradient/);

    await usuario.click(ausencia);
    expect(screen.queryByRole("dialog", { name: /Turno de/ })).not.toBeInTheDocument();
    expect(TurnosConductoresService.editarCelda).not.toHaveBeenCalled();
  });

  it("cuenta los cambios sin publicar contra lo publicado, y «Deshacer» los devuelve", async () => {
    const usuario = userEvent.setup();
    for (const persona of almacen) {
      for (const c of persona.celdas) if (!c.esAusencia) Object.assign(c, { estado: "DIA", publicado: "DIA" });
    }
    estadoDelMes = "PUBLICADO";
    await pintar();

    const chips = () =>
      screen
        .getByRole("heading", { level: 1, name: "Turnos de conductores" })
        .closest("header")
        ?.querySelector("[data-chips-encabezado]") as HTMLElement;
    expect(within(chips()).getByText("✓ Publicado · sin cambios pendientes")).toBeInTheDocument();

    await elegirTurno(usuario, "LOOR ANA", "02", "Libre");
    expect(await within(chips()).findByText("Publicado · 1 cambio sin publicar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publicar cambios (1)" })).not.toHaveAttribute("aria-disabled");

    await usuario.click(screen.getByRole("button", { name: "↶ Deshacer" }));
    expect(await within(chips()).findByText("✓ Publicado · sin cambios pendientes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publicado" })).toHaveAttribute("aria-disabled", "true");
  });

  it("más de 6 días seguidos sin libre: banner rojo, aviso bajo el nombre y confirmación al publicar", async () => {
    const usuario = userEvent.setup();
    const SEMANA = Array.from({ length: 8 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
    diasDelMes = SEMANA;
    almacen = nuevoAlmacen(SEMANA);
    for (const c of almacen[1].celdas) c.estado = "DIA";
    almacen[1].celdas[7].estado = "LIBRE";
    await pintar();

    expect(screen.getByText(/Supera el máximo de 6 días seguidos:/)).toBeInTheDocument();
    expect(screen.getByText(/LOOR ANA: 7 días seguidos sin libre/)).toBeInTheDocument();
    expect(screen.getByText("⚠ 7 días seguidos sin libre")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: /^Publicar cambios/ }));
    const dialogo = await screen.findByRole("alertdialog", { name: "¿Publicar con días seguidos sin libre?" });
    expect(within(dialogo).getByText(/1 conductor supera 6 días seguidos sin libre: LOOR ANA \(7\)/)).toBeInTheDocument();
    expect(TurnosConductoresService.publicar).not.toHaveBeenCalled();

    await usuario.click(within(dialogo).getByRole("button", { name: "Publicar igual" }));
    await waitFor(() => expect(TurnosConductoresService.publicar).toHaveBeenCalledTimes(1));
  });

  it("sin rachas largas, publicar no pregunta (sin turno es una decisión, no un vacío)", async () => {
    const usuario = userEvent.setup();
    almacen[1].celdas[0].estado = "DIA";
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Publicar cambios (1)" }));
    await waitFor(() => expect(TurnosConductoresService.publicar).toHaveBeenCalledTimes(1));
    const exito = await screen.findByRole("alertdialog", { name: /^Mes publicado/ });
    await usuario.click(within(exito).getByRole("button", { name: "Aceptar" }));
  });

  it("cobertura desde hoy: los días pasados atenuados y sin color, fuera del banner; sin demanda, «—»", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 3, 12));
    try {
      almacen[1].celdas[0].estado = "DIA";
      // El 1 y el 2 ya pasaron (insuficientes, pero no se listan); el 4 es futuro e insuficiente.
      requeridos = { "2026-11-01": 2, "2026-11-02": 1, "2026-11-04": 1 };
      await pintar();

      const dia01 = document.querySelector('[data-total="cobertura-2026-11-01"]') as HTMLElement;
      expect(dia01).toHaveAttribute("data-pasado", "true");
      expect(dia01.querySelector("span")?.className).not.toMatch(/error|exito/);
      expect(screen.getByText(/Cobertura insuficiente 1 día:/)).toBeInTheDocument();
      expect(screen.getByText(/mié 4\. Hay menos conductores con turno/)).toBeInTheDocument();
      // Sin operativos registrados ese día: «—» con su tooltip, no «0/0» ni «1/0».
      const dia05 = document.querySelector('[data-total="cobertura-2026-11-05"]') as HTMLElement;
      expect(dia05).toHaveTextContent("—");
      expect(dia05).toHaveAttribute("title", "Sin operativos registrados aún");
    } finally {
      vi.useRealTimers();
    }
  });

  it("el mes se lee «noviembre de 2026», en minúscula y con «de»", async () => {
    await pintar();

    const encabezado = screen
      .getByRole("heading", { level: 1, name: "Turnos de conductores" })
      .closest("header") as HTMLElement;
    const mes = within(encabezado).getByText("noviembre de 2026");
    expect(mes.className).not.toMatch(/capitalize/);
  });

  it("cobertura: con turno frente a requeridos por día, en verde o rojo, y el banner naranja", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 1, 8));
    almacen[1].celdas[0].estado = "DIA";
    almacen[1].celdas[1].estado = "LIBRE";
    almacen[0].celdas[1].estado = "ADMINISTRATIVO";
    requeridos = { "2026-11-01": 2, "2026-11-02": 1 };
    await pintar();

    const dia01 = document.querySelector('[data-total="cobertura-2026-11-01"]') as HTMLElement;
    expect(dia01).toHaveTextContent("1/2");
    expect(dia01).toHaveAttribute("title", "1 con turno · 2 requeridos");
    expect(dia01.querySelector("span")?.className).toMatch(/error/);
    // El administrativo cuenta como «con turno»; el libre, no.
    const dia02 = document.querySelector('[data-total="cobertura-2026-11-02"]') as HTMLElement;
    expect(dia02).toHaveTextContent("1/1");
    expect(dia02.querySelector("span")?.className).toMatch(/exito/);
    expect(screen.getByText(/Cobertura insuficiente 1 día:/)).toBeInTheDocument();
    expect(screen.getByText(/dom 1\. Hay menos conductores con turno/)).toBeInTheDocument();
    // Día y Noche siguen en el pie.
    expect(document.querySelector('[data-total="dia-2026-11-01"]')).toBeInTheDocument();
    expect(document.querySelector('[data-total="noche-2026-11-01"]')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("con el mes vacío ofrece «Copiar mes anterior» y escribe solo lo que la vista previa anunció", async () => {
    const usuario = userEvent.setup();
    const OCTUBRE = Array.from({ length: 7 }, (_, i) => `2026-10-${String(i + 1).padStart(2, "0")}`);
    const anterior: Matriz = {
      mes: "2026-10",
      dias: OCTUBRE,
      personas: [
        {
          ...almacen[0],
          celdas: OCTUBRE.map((fecha, i) => ({
            fecha,
            estado: i === 1 ? "VACACIONES" : "DIA",
            esAusencia: i === 1,
          })),
        },
        {
          ...almacen[1],
          celdas: OCTUBRE.map((fecha, i) => ({ fecha, estado: i === 0 ? "NOCHE" : null, esAusencia: false })),
        },
      ],
      totales: [],
      estadoMes: "PUBLICADO",
      avisosConfigurados: false,
    };
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockImplementation((mes) =>
      Promise.resolve(mes === "2026-10" ? anterior : matrizDelAlmacen()),
    );
    await pintar();

    expect(screen.getByText("Noviembre todavía no tiene turnos")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Copiar mes anterior" }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(within(dialogo).getByText(/Se escribirán 6 celdas/)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Copiar" }));
    await waitFor(() => expect(TurnosConductoresService.aplicarLote).toHaveBeenCalledTimes(1));
    expect(vi.mocked(TurnosConductoresService.aplicarLote).mock.calls[0][0]).toHaveLength(6);
  });

  it("la pantalla ya no ofrece «Importar Excel», ni con el mes vacío", async () => {
    await pintar();

    expect(screen.queryByRole("button", { name: /Importar Excel/ })).not.toBeInTheDocument();
  });

  it("«Propuesta del mes» es una opción de «¿Qué horario?» y aplica con el lote (D3)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(TurnosConductoresService.proponerRotacion).mockResolvedValue({
      propuestas: [],
      personas: 0,
      omitidas: 0,
    });
    vi.mocked(TurnosConductoresService.proponerMes).mockResolvedValue({
      propuestas: [{ funcionarioId: 11, fecha: "2026-11-01", estado: "DIA" }],
      resumen: { celdasALlenar: 1, diasBajoMinimo: [], avisos: [], parametrosSinConfigurar: [] },
    });
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Asignar turnos" }));
    expect(screen.queryByRole("button", { name: "Generar propuesta del mes…" })).not.toBeInTheDocument();
    await usuario.click(await screen.findByRole("button", { name: /^Propuesta del mes/ }));
    const dialogo = await screen.findByRole("dialog", { name: "Generar propuesta del mes" });
    expect(await within(dialogo).findByText("Celdas a llenar: 1")).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Aplicar" }));
    await waitFor(() =>
      expect(TurnosConductoresService.aplicarLote).toHaveBeenCalledWith([
        { funcionarioId: 11, fecha: "2026-11-01", estado: "DIA" },
      ]),
    );
  });

  it("«Asignar turnos»: escalonar desfasa el ciclo de cada conductor y nunca toca las ausencias", async () => {
    const usuario = userEvent.setup();
    vi.mocked(TurnosConductoresService.proponerRotacion).mockResolvedValue({
      propuestas: [],
      personas: 0,
      omitidas: 0,
    });
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Asignar turnos" }));
    await usuario.click(await screen.findByRole("radio", { name: /5 de día \+ 2 libres/ }));
    expect(screen.getByRole("checkbox", { name: /Escalonar descansos/ })).toBeChecked();
    expect(screen.getByLabelText("Vista previa de LOOR ANA")).toBeInTheDocument();
    expect(screen.getByLabelText("Cobertura del rango")).toBeInTheDocument();

    await usuario.click(screen.getAllByRole("button", { name: "Asignar turnos" }).at(-1) as HTMLElement);
    await waitFor(() => expect(TurnosConductoresService.aplicarLote).toHaveBeenCalledTimes(1));
    const lote = vi.mocked(TurnosConductoresService.aplicarLote).mock.calls[0][0];
    const turnoDe = (id: number, fecha: string) =>
      lote.find((c) => c.funcionarioId === id && c.fecha === fecha)?.estado;
    // PÉREZ (el primero) libra el 6 y el 7; LOOR, desfasado 3 días, el 3 y el 4.
    expect(turnoDe(10, "2026-11-06")).toBe("LIBRE");
    expect(turnoDe(11, "2026-11-06")).toBe("DIA");
    expect(turnoDe(11, "2026-11-03")).toBe("LIBRE");
    // La ausencia de PÉREZ el 03 no se escribe.
    expect(turnoDe(10, "2026-11-03")).toBeUndefined();
  });

  it("«Exportar ▾» se apaga con el mes sin publicar y dice por qué", async () => {
    await pintar();
    expect(screen.getByRole("button", { name: "Exportar ▾" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Publique el mes para exportar el reporte")).toBeInTheDocument();
  });

  it("con el mes publicado exporta el PDF desde «Exportar ▾»", async () => {
    const usuario = userEvent.setup();
    estadoDelMes = "PUBLICADO";
    vi.mocked(TurnosConductoresService.exportar).mockResolvedValue(new Blob(["x"]));
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() });
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Exportar ▾" }));
    await usuario.click(screen.getByRole("menuitem", { name: "PDF" }));
    await waitFor(() => expect(TurnosConductoresService.exportar).toHaveBeenCalledWith("2026-11", "pdf"));
  });

  it("sin subtotal del sector; el día bajo el mínimo se resalta en el pie con su texto", async () => {
    almacen[1].celdas[0].estado = "DIA";
    almacen[0].celdas[0].estado = "NOCHE";
    vi.mocked(TurnosConductoresService.obtenerMatriz).mockImplementation(() =>
      Promise.resolve({
        ...matrizDelAlmacen(),
        bajoMinimo: { "2026-11-02": { dia: true, noche: false } },
      }),
    );
    await pintar();

    expect(screen.queryByTitle(/^Subtotal Norte/)).not.toBeInTheDocument();
    expect(document.querySelector('[data-total="dia-2026-11-02"]')).toHaveAttribute("title", "bajo el mínimo");
    expect(document.querySelector('[data-total="dia-2026-11-03"]')).not.toHaveAttribute("title");
  });
});

describe("Turnos de conductores · descansos, días pasados y navegación (2026-11-26)", () => {
  const DIAS14 = Array.from({ length: 14 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
  /** Del día `desde` al `hasta` (1 = día 1) con DIA; lo demás vacío, sin ausencias. */
  const conDias = (persona: PersonaCobertura, desde: number, hasta: number) => {
    persona.celdas.forEach((c, i) => {
      Object.assign(c, { esAusencia: false, estado: i + 1 >= desde && i + 1 <= hasta ? "DIA" : null });
    });
  };
  const usar14 = () => {
    diasDelMes = DIAS14;
    almacen = nuevoAlmacen(DIAS14);
  };
  const sinRotacion = () =>
    vi.mocked(TurnosConductoresService.proponerRotacion).mockResolvedValue({ propuestas: [], personas: 0, omitidas: 0 });

  it("«Corregir descansos» abre el panel armado: afectados, 5+2, escalonado y desde hoy; quien superó arranca en libre", async () => {
    const usuario = userEvent.setup();
    vi.setSystemTime(new Date(2026, 10, 8, 8));
    sinRotacion();
    usar14();
    conDias(almacen[0], 1, 9); // PÉREZ: 7 días seguidos antes del 8
    conDias(almacen[1], 1, 9); // LOOR: igual
    await pintar();

    const banner = screen.getByText(/Supera el máximo de 6 días seguidos/).closest("[role]") ?? document.body;
    await usuario.click(within(banner as HTMLElement).getByRole("button", { name: "Corregir descansos" }));
    const cajon = await screen.findByRole("dialog", { name: "Asignar turnos" });
    expect(within(cajon).getByRole("checkbox", { name: /PÉREZ JUAN/ })).toBeChecked();
    expect(within(cajon).getByRole("checkbox", { name: /LOOR ANA/ })).toBeChecked();
    expect(within(cajon).getByRole("radio", { name: /5 de día \+ 2 libres/ })).toHaveAttribute("aria-checked", "true");
    expect(within(cajon).getByRole("checkbox", { name: /Escalonar descansos/ })).toBeChecked();
    const desde = within(cajon).getByLabelText("Desde el día") as HTMLSelectElement;
    expect(desde.value).toBe("7");
    expect(within(desde).getAllByRole("option")[0]).toBeDisabled();
    expect(within(cajon).getByText("Si un conductor ya supera 6 días seguidos, el ciclo empieza con su día libre.")).toBeInTheDocument();
    expect(cajon.querySelector("[data-nota-desde]")).toHaveTextContent("desde hoy (8); los días pasados no se modifican");

    await usuario.click(within(cajon).getAllByRole("button", { name: "Asignar turnos" }).at(-1) as HTMLElement);
    await waitFor(() => expect(TurnosConductoresService.aplicarLote).toHaveBeenCalledTimes(1));
    const lote = vi.mocked(TurnosConductoresService.aplicarLote).mock.calls[0][0];
    const turnoDe = (id: number, fecha: string) => lote.find((c) => c.funcionarioId === id && c.fecha === fecha)?.estado;
    expect(lote.every((c) => c.fecha >= "2026-11-08")).toBe(true);
    // PÉREZ (primer afectado) libra el 8; LOOR (segundo, escalonado) trabaja el 8 y libra el 9.
    expect(turnoDe(10, "2026-11-08")).toBe("LIBRE");
    expect(turnoDe(11, "2026-11-08")).toBeUndefined();
    expect(turnoDe(11, "2026-11-09")).toBe("LIBRE");
  });

  it("con «?corregir=descansos» la pantalla abre directamente con el panel", async () => {
    vi.setSystemTime(new Date(2026, 10, 8, 8));
    sinRotacion();
    usar14();
    conDias(almacen[1], 1, 9);
    await pintar("&corregir=descansos");

    const cajon = await screen.findByRole("dialog", { name: "Asignar turnos" });
    expect(within(cajon).getByRole("checkbox", { name: /LOOR ANA/ })).toBeChecked();
    expect(within(cajon).getByRole("checkbox", { name: /PÉREZ JUAN/ })).not.toBeChecked();
  });

  it("un día pasado no se modifica: atenuado, sin popover y con aviso", async () => {
    const usuario = userEvent.setup();
    vi.setSystemTime(new Date(2026, 10, 3, 8));
    const info = vi.spyOn(toast, "info").mockReturnValue(0);
    await pintar();

    const pasado = celda("LOOR ANA", "01");
    expect(pasado).toHaveAttribute("data-pasado", "true");
    expect(pasado).toHaveStyle({ opacity: "0.45" });
    await usuario.click(pasado);
    expect(screen.queryByRole("dialog", { name: /Turno de/ })).not.toBeInTheDocument();
    expect(info).toHaveBeenCalledWith("Día pasado: no se puede modificar");
    expect(TurnosConductoresService.editarCelda).not.toHaveBeenCalled();
    expect(celda("LOOR ANA", "03")).not.toHaveAttribute("data-pasado");
  });

  it("los avisos de días seguidos ignoran los tramos que terminaron antes de hoy", async () => {
    vi.setSystemTime(new Date(2026, 10, 12, 8));
    usar14();
    conDias(almacen[1], 1, 8);
    await pintar();

    expect(screen.queryByText(/Supera el máximo de 6 días seguidos/)).not.toBeInTheDocument();
    expect(screen.queryByText(/días seguidos sin libre/)).not.toBeInTheDocument();
  });

  it("el pie cuenta solo las celdas que cambian, y «Sin cambios…» si el patrón ya coincide", async () => {
    const usuario = userEvent.setup();
    sinRotacion();
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Asignar turnos" }));
    const cajon = await screen.findByRole("dialog", { name: "Asignar turnos" });
    await usuario.click(within(cajon).getByRole("radio", { name: /5 de día \+ 2 libres/ }));
    // PÉREZ: 6 días (la ausencia del 3 no cuenta), libra el 6 y el 7; LOOR desfasado: 7 días, libra el 3 y el 4.
    expect(cajon).toHaveTextContent("Cambia 13 días (del 1 al 7) · 4 pasan a libre · 2 conductores");
  });

  it("«Sin cambios: el patrón ya coincide con lo cargado» cuando no hay nada que escribir", async () => {
    const usuario = userEvent.setup();
    sinRotacion();
    ["DIA", "DIA", "DIA", "DIA", "DIA", "LIBRE", "LIBRE"].forEach((estado, i) => {
      Object.assign(almacen[1].celdas[i], { estado });
    });
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "Asignar turnos solo a LOOR ANA" }));
    const cajon = await screen.findByRole("dialog", { name: "Asignar turnos" });
    await usuario.click(within(cajon).getByRole("radio", { name: /5 de día \+ 2 libres/ }));
    expect(cajon).toHaveTextContent("Sin cambios: el patrón ya coincide con lo cargado");
  });

  it("desde Flota (?conductor=<id>) solo ese conductor, resaltado; «✕» vuelve a todos", async () => {
    const usuario = userEvent.setup();
    await pintar("&conductor=11");

    const filas = () => screen.getAllByRole("row").filter((fila) => fila.querySelector('th[scope="row"]'));
    expect(screen.queryByText("PÉREZ JUAN")).not.toBeInTheDocument();
    const fila = screen.getByText("LOOR ANA").closest("tr") as HTMLElement;
    expect(fila).toHaveAttribute("data-resaltada", "true");
    expect(document.querySelector("[data-chip-conductor]")).toHaveTextContent("Solo LOOR ANA");

    await usuario.click(screen.getByRole("button", { name: "Ver todos los conductores" }));
    expect(screen.getByText("PÉREZ JUAN")).toBeInTheDocument();
    expect(filas().length).toBeGreaterThanOrEqual(2);
  });

  it("con «flota:ausencias» el nombre abre las ausencias del conductor (D2)", async () => {
    const usuario = userEvent.setup();
    vi.mocked(FlotaService.listarConductores).mockResolvedValue([
      { id: 11, nombreCompleto: "LOOR ANA", cedula: "1712345678" } as Awaited<ReturnType<typeof FlotaService.listarConductores>>[number],
    ]);
    await pintar();

    await usuario.click(screen.getByRole("button", { name: "LOOR ANA" }));
    const cajon = await screen.findByRole("dialog", { name: "Ausencias" });
    expect(within(cajon).getByText("1712345678")).toBeInTheDocument();
    expect(FlotaService.ausenciasDeConductor).toHaveBeenCalledWith(11);
  });
});
