/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobar y firmar el cuadro
 * Archivo: modalAprobarCuadro.spec.tsx
 * Responsabilidad: Fijar las decisiones del modal «Aprobar cuadro» que no dependen de la página: el
 *   motivo cuando el cuadro sigue en carga, el marco, el departamento sin Aprobador, «Firmando…» sin
 *   cierre y los textos puros.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * El flujo con la página (bloqueo, clave incorrecta, 409, firmado e «Ir a Órdenes») lo fija
 * `matriz.spec.tsx`. Plan: `transporte-backend/docs/PLAN-aprobar-cuadro-modal.md` §4.
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/cuadroDiario.service.ts", () => ({
  CuadroDiarioService: { resumenAprobacion: vi.fn(), aprobarFirmar: vi.fn() },
}));
vi.mock("../../services/documento.service.ts", () => ({
  DocumentoService: { exportarMatriz: vi.fn() },
}));

import ModalAprobarCuadro from "./ModalAprobarCuadro.tsx";
import type { EstadoCuadro, ResumenAprobacionCuadro } from "../../interfaces/CuadroDiario.ts";
import { CuadroDiarioService } from "../../services/cuadroDiario.service.ts";
import {
  fechaDeCalendario,
  iniciales,
  lineaDeDepartamento,
  listaConY,
  motivoCuadroNoListo,
  primerApellido,
  textoEsperaDaf,
} from "../../utils/aprobacionCuadro.util.ts";

type Departamento = ResumenAprobacionCuadro["departamentos"][number];

const departamento = (datos: Partial<Departamento>): Departamento => ({
  departamento: "DMIP_OPERATIVOS",
  nombre: "DMIP · Unidad de Operativos",
  estado: "APROBADO",
  texto: "",
  operativos: 3,
  conAprobador: true,
  aprobadores: ["Navarrete Jungal Franklin Fernando"],
  aprobadoPor: "Navarrete Jungal Franklin Fernando",
  aprobadoEn: "2026-11-24T14:51:00.000Z",
  devueltoPor: null,
  pendiente: false,
  ...datos,
});

const resumen = (
  estadoCuadro: EstadoCuadro,
  listo: boolean,
  departamentos: Departamento[] = [departamento({})],
): ResumenAprobacionCuadro => ({
  estadoCuadro,
  listo,
  departamentos,
  pendientes: departamentos.filter((d) => d.pendiente).length,
  requeridos: departamentos.filter((d) => d.conAprobador && d.operativos > 0).length,
  aprobados: departamentos.filter((d) => d.conAprobador && d.operativos > 0 && !d.pendiente).length,
  operativos: 4,
  operativosParciales: [],
  formulariosSinInformacion: 7,
  operativosConAlerta: 0,
  firma: null,
});

const montar = (onResumen = vi.fn(), onCerrar = vi.fn()) => {
  render(
    <ModalAprobarCuadro
      abierto
      fecha="2026-11-24"
      ordenTrabajo="AMC-2026-11-24"
      firmante={{ nombre: "De La Guerra Portugal Lider Franklin", rol: "Dirección" }}
      puedeIrAOrdenes
      onCerrar={onCerrar}
      onFirmado={vi.fn()}
      onIrAOrdenes={vi.fn()}
      onResumen={onResumen}
    />,
  );
  return { onResumen, onCerrar };
};

describe("ModalAprobarCuadro (2026-11-23, prototipo «Aprobar cuadro»)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marco: cabecera con ✍, «APROBAR Y FIRMAR · fecha», título con el código y aspa; tres tarjetas", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumen("APROBADO", true));
    montar();

    const modal = await screen.findByRole("dialog", { name: "Aprobar el cuadro AMC-2026-11-24" });
    expect(modal).toHaveTextContent("APROBAR Y FIRMAR · 24/11/2026");
    expect(modal.querySelector("[data-icono-modal]")).toHaveTextContent("✍");
    expect(within(modal).getByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    const tarjetas = await within(modal).findByText("operativos");
    expect(tarjetas.closest("[data-tarjetas-resumen]")).toHaveTextContent(
      "4operativos7formularios sin información0alertas logísticas",
    );
    expect(modal.querySelector("[data-sin-informacion]")).toHaveClass("bg-aviso-fondo");
    expect(modal.querySelector("[data-firmante]")).toHaveTextContent("DLDe La Guerra Portugal Lider FranklinDirección");
    expect(modal.querySelector("[data-nota-modal]")).toHaveTextContent("Esta acción no se puede deshacer");
    expect(within(modal).getByText(/Los 7 formularios sin información quedan con constancia en el PDF/)).toBeInTheDocument();
  });

  it("en carga: aviso visible, sin campo de clave y «Aprobar y firmar» apagado con el mismo motivo", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumen("BORRADOR", false));
    const { onResumen } = montar();

    expect(await screen.findByText(/El cuadro sigue en carga/)).toBeInTheDocument();
    expect(screen.getByText("Todavía no se puede aprobar")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Clave de su firma electrónica/)).toBeNull();
    const boton = screen.getByRole("button", { name: /Aprobar y firmar/ });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", motivoCuadroNoListo("BORRADOR"));
    expect(onResumen).toHaveBeenCalledWith(expect.objectContaining({ estadoCuadro: "BORRADOR" }));
  });

  it("un departamento sin Aprobador no cuenta en «N de M» ni bloquea", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(
      resumen("APROBADO", true, [
        departamento({}),
        departamento({
          departamento: "DMIP_INSPECCIONES",
          nombre: "DMIP · Inspecciones Técnicas y Generales",
          estado: "SIN_APROBADOR",
          conAprobador: false,
          aprobadores: [],
          aprobadoPor: null,
          aprobadoEn: null,
          operativos: 2,
        }),
      ]),
    );
    montar();

    expect(await screen.findByText("1 de 1 aprobados")).toBeInTheDocument();
    expect(screen.getByText("Sin Aprobador · no requiere aprobación · 2 operativos")).toBeInTheDocument();
    expect(screen.getByLabelText(/Clave de su firma electrónica/)).toBeInTheDocument();
    expect(document.querySelector("[data-bloqueo-pendientes]")).toBeNull();
  });

  it("flujo secuencial: con transporte pendiente no pide la clave y espera a la DAF (2026-12-11)", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue({
      ...resumen("APROBADO", true),
      transportePendiente: ["OCPMO-001-09-DIC-2026", "OCL-001-09-DIC-2026"],
    });
    montar();

    const bloqueo = await screen.findByText(/La DAF aún no carga conductor y vehículo/);
    expect(bloqueo.closest("[data-bloqueo-transporte]")).toHaveTextContent(
      "No se puede aprobar todavía. La DAF aún no carga conductor y vehículo en 2 operativos: OCPMO-001-09-DIC-2026 y OCL-001-09-DIC-2026. Cuando termine, podrá firmar el cuadro.",
    );
    expect(screen.queryByLabelText(/Clave de su firma electrónica/)).toBeNull();
    const boton = screen.getByRole("button", { name: /Aprobar y firmar/ });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).toHaveAttribute("title", "Esperando a la DAF");
    expect(document.querySelector("[data-nota-modal]")).toHaveTextContent("Esperando a la DAF");
  });

  it("lo marcado «Sin cubrir» se lista con su motivo y no impide firmar (2026-12-11)", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue({
      ...resumen("APROBADO", true),
      sinCubrir: [{ identificador: "OCPMO-001-09-DIC-2026", motivo: "Sin conductores libres" }],
    });
    montar();

    const lista = await waitFor(() => {
      const nodo = document.querySelector("[data-sin-cubrir]");
      expect(nodo).not.toBeNull();
      return nodo as HTMLElement;
    });
    expect(lista).toHaveTextContent("OCPMO-001-09-DIC-2026 · Sin conductores libres");
    expect(screen.getByLabelText(/Clave de su firma electrónica/)).toBeInTheDocument();
  });

  it("Firmando…: spinner, campo y Cancelar apagados; sin aspa y sin cierre por Escape ni velo", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumen("APROBADO", true));
    vi.mocked(CuadroDiarioService.aprobarFirmar).mockReturnValue(new Promise(() => undefined));
    const { onCerrar } = montar();

    await userEvent.type(await screen.findByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    const boton = await screen.findByRole("button", { name: /Firmando…/ });
    expect(boton).toBeInTheDocument();
    expect(screen.getByLabelText(/Clave de su firma electrónica/)).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-busy", "true");

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    fireEvent.click(document.querySelector("[data-velo-modal]") as HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    // Sin aspa mientras firma.
    expect(screen.queryByRole("button", { name: "Cerrar" })).toBeNull();
    expect(onCerrar).not.toHaveBeenCalled();
  });

  it("textoEsperaDaf: uno, varios y más de cinco", () => {
    expect(textoEsperaDaf(["OCF-001"])).toBe("La DAF aún no carga conductor y vehículo en un operativo: OCF-001.");
    expect(textoEsperaDaf(["A", "B", "C", "D", "E", "F", "G"])).toBe(
      "La DAF aún no carga conductor y vehículo en 7 operativos: A, B, C, D, E y 2 más.",
    );
  });

  it("textos puros: primer apellido, iniciales, fecha, lista y la línea de cada departamento", () => {
    expect(primerApellido("Navarrete Jungal Franklin Fernando")).toBe("Navarrete");
    expect(primerApellido("De La Guerra Portugal Lider Franklin")).toBe("De La Guerra");
    expect(iniciales("De La Guerra Portugal Lider Franklin")).toBe("DL");
    expect(fechaDeCalendario("2026-11-24")).toBe("24/11/2026");
    expect(listaConY(["A", "B", "C"])).toBe("A, B y C");
    expect(lineaDeDepartamento(departamento({}))).toBe("Aprobado por Navarrete · 9:51 AM · 3 operativos");
    expect(
      lineaDeDepartamento(
        departamento({
          estado: "EN_REVISION",
          aprobadores: ["Salazar Villavicencio Daniela Shantale"],
          operativos: 1,
        }),
      ),
    ).toBe("Enviado a Salazar · en revisión · 1 operativo");
    expect(
      lineaDeDepartamento(departamento({ conAprobador: false, aprobadores: [], operativos: 0 })),
    ).toBe("Sin Aprobador · no registró operativos");
    expect(motivoCuadroNoListo("EN_TRANSPORTE")).toMatch(/La DAF todavía no finaliza el transporte/);
    expect(motivoCuadroNoListo("APROBADO")).toBeNull();
  });
});
