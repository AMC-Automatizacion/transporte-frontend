/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica
 * Archivo: firmarOrdenesModal.spec.tsx
 * Responsabilidad: Fijar las decisiones del modal único «Firmar órdenes»: lote y una orden, clave,
 *   avance, resultado con falla, reintento solo de las fallidas, todo firmado y sin transporte.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * Plan `transporte-backend/docs/PLAN-firmar-ordenes-modal.md` §4. El avance se pide cada `intervaloMs`
 * (aquí 5 ms) a un servicio simulado.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/documento.service.ts", () => ({
  DocumentoService: { firmarLote: vi.fn(), reintentarLote: vi.fn(), avanceLoteFirma: vi.fn() },
}));

import FirmarOrdenesModal from "./FirmarOrdenesModal.tsx";
import type {
  AvanceLoteFirma,
  ItemLoteFirma,
  OrdenPendienteDeFirma,
} from "../../interfaces/Documento.ts";
import { DocumentoService } from "../../services/documento.service.ts";

const OPS = "DMIP · Unidad de Operativos";
const INS = "DMIT · Instrucción";

const pendiente = (ordenId: number, parcial: Partial<OrdenPendienteDeFirma> = {}): OrdenPendienteDeFirma => ({
  ordenId,
  codigo: `OS-${ordenId}`,
  numeroOrden: `AMC-OS-0000563${ordenId}-2026`,
  funcionario: `PERSONA ${ordenId}`,
  operativoId: ordenId,
  operativo: `OCPMO-00${ordenId}-24-NOV-2026`,
  operativoCorto: `OCPMO-00${ordenId}`,
  formato: OPS,
  conTransporte: true,
  horario: "08H00 a 16H30",
  conductor: "Kevin Andres Escaleras",
  placa: "PMA-7895",
  ...parcial,
});

const item = (ordenId: number, estado: ItemLoteFirma["estado"], motivo: string | null = null): ItemLoteFirma => ({
  ordenId,
  codigo: `OS-${ordenId}`,
  numeroOrden: null,
  funcionario: `PERSONA ${ordenId}`,
  operativoId: ordenId,
  operativo: `OCPMO-00${ordenId}`,
  estado,
  motivo,
});

const avance = (parcial: Partial<AvanceLoteFirma>): AvanceLoteFirma => ({
  loteId: "L-1",
  total: 3,
  procesadas: 0,
  firmadas: 0,
  fallidas: 0,
  omitidas: 0,
  terminado: false,
  items: [],
  ...parcial,
});

const LOTE = [
  pendiente(1, { conTransporte: false, conductor: null, placa: null }),
  pendiente(2),
  pendiente(3, { formato: INS }),
];

const montar = (ordenes: OrdenPendienteDeFirma[], extra: Partial<Parameters<typeof FirmarOrdenesModal>[0]> = {}) => {
  const onCerrar = vi.fn();
  const onEnviarCorreo = vi.fn();
  const onVerDocumento = vi.fn();
  render(
    <FirmarOrdenesModal
      fecha="2026-11-24"
      ordenes={ordenes}
      firmante="De La Guerra Portugal Lider Franklin"
      onCerrar={onCerrar}
      onEnviarCorreo={onEnviarCorreo}
      onVerDocumento={onVerDocumento}
      intervaloMs={5}
      {...extra}
    />,
  );
  return { onCerrar, onEnviarCorreo, onVerDocumento };
};

const rechazo400 = (mensaje: string) => ({
  isHttpClientError: true,
  status: 400,
  originalError: { response: { status: 400, data: { statusCode: 400, codigo: "SERVICIO_FIRMA_NO_DISPONIBLE", mensaje } } },
});

describe("FirmarOrdenesModal · lote", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cabecera, tarjetas, lista por departamento plegable con «⚠ Sin transporte» y el aviso del lote", async () => {
    montar(LOTE);
    const modal = screen.getByRole("dialog", { name: "Firmar 3 órdenes de servicio" });
    expect(modal).toHaveTextContent("FIRMAR EN LOTE · 24/11/2026");
    expect(modal.querySelector("[data-tarjeta='sin transporte']")).toHaveClass("bg-aviso-fondo");
    expect(modal.querySelector("[data-tarjeta='departamentos']")).toHaveTextContent("2");

    const grupo = within(modal).getByRole("button", { name: /DMIP · Unidad de Operativos · 2 órdenes/ });
    const fila1 = modal.querySelector("[data-orden='1']") as HTMLElement;
    expect(fila1).toHaveTextContent("PERSONA 1AMC-OS-00005631-2026 · OCPMO-001 · 8:00 AM – 4:30 PM");
    expect(within(fila1).getByText("⚠ Sin transporte")).toBeInTheDocument();
    expect(modal.querySelector("[data-orden='2'] [data-distintivo]")).toBeNull();
    await userEvent.click(grupo);
    expect(modal.querySelector("[data-orden='1']")).toBeNull();

    expect(within(modal).getByText(/Cada orden se firma por separado/)).toHaveTextContent(
      "1 orden sin transporte: asígnelo antes si ya lo tiene.",
    );
    expect(modal.querySelector("[data-nota-modal]")).toHaveTextContent("3 órdenes seleccionadas");
    expect(modal.querySelector("[data-firmante]")).toHaveTextContent(
      "Dirección · firma electrónica de Auth central (.p12)",
    );
  });

  it("sin clave el botón va apagado; la clave tiene foco, «Mostrar» y Enter envía", async () => {
    vi.mocked(DocumentoService.firmarLote).mockResolvedValue({ loteId: "L-1", total: 3 });
    vi.mocked(DocumentoService.avanceLoteFirma).mockReturnValue(new Promise(() => undefined));
    montar(LOTE);

    const clave = screen.getByLabelText(/Clave de su firma electrónica/);
    expect(clave).toHaveFocus();
    const boton = screen.getByRole("button", { name: "✍ Firmar 3 órdenes" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(boton);
    expect(DocumentoService.firmarLote).not.toHaveBeenCalled();
    expect(clave).toHaveAttribute("autocomplete", "off");
    await userEvent.click(screen.getByRole("button", { name: "Mostrar" }));
    expect(clave).toHaveAttribute("type", "text");
    await userEvent.type(clave, "secreta{Enter}");
    expect(DocumentoService.firmarLote).toHaveBeenCalledWith([1, 2, 3], "secreta");
  });

  it("clave incorrecta: borde rojo, el texto del servidor y NO se abre ningún avance", async () => {
    vi.mocked(DocumentoService.firmarLote).mockRejectedValue(
      rechazo400("Clave incorrecta. No se firmó ninguna orden."),
    );
    montar(LOTE);

    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "mala{Enter}");

    expect(await screen.findByText(/Clave incorrecta\. No se firmó ninguna orden\./)).toBeInTheDocument();
    expect(document.querySelector("[data-campo-clave]")).toHaveClass("border-error");
    expect(DocumentoService.avanceLoteFirma).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Firmar 3 órdenes de servicio" })).toBeInTheDocument();
  });

  it("firmando: barra «Firmando X de N…», estados por fila y sin cierre por Escape, velo ni Cancelar", async () => {
    vi.mocked(DocumentoService.firmarLote).mockResolvedValue({ loteId: "L-1", total: 3 });
    vi.mocked(DocumentoService.avanceLoteFirma).mockResolvedValue(
      avance({ procesadas: 1, firmadas: 1, items: [item(1, "FIRMADA"), item(2, "FIRMANDO"), item(3, "EN_COLA")] }),
    );
    const { onCerrar } = montar(LOTE);
    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    expect(await screen.findByText("Firmando 2 de 3…")).toBeInTheDocument();
    expect(screen.getByText("No cierre esta ventana")).toBeInTheDocument();
    const modal = screen.getByRole("dialog");
    expect(modal.querySelector("[data-orden='1']")).toHaveTextContent("✓ Firmada");
    expect(modal.querySelector("[data-orden='2']")).toHaveTextContent("Firmando");
    expect(modal.querySelector("[data-orden='3']")).toHaveTextContent("En cola");
    expect(within(modal).queryByRole("button", { name: "Cerrar" })).toBeNull();
    expect(modal.querySelector("[data-nota-modal]")).toHaveTextContent("Firmadas 1 de 3");

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    fireEvent.click(document.querySelector("[data-velo-modal]") as HTMLElement);
    expect(onCerrar).not.toHaveBeenCalled();
  });

  it("con una falla: «2 de 3 firmadas», la fallida primero con su motivo, y reintentar pide SOLO esa", async () => {
    vi.mocked(DocumentoService.firmarLote).mockResolvedValue({ loteId: "L-1", total: 3 });
    vi.mocked(DocumentoService.avanceLoteFirma).mockResolvedValue(
      avance({
        terminado: true,
        procesadas: 3,
        firmadas: 2,
        fallidas: 1,
        items: [item(1, "FIRMADA"), item(2, "FALLIDA", "Error del servicio de firma (tiempo de espera agotado)"), item(3, "FIRMADA")],
      }),
    );
    vi.mocked(DocumentoService.reintentarLote).mockResolvedValue({ loteId: "L-2", total: 1 });
    const { onCerrar } = montar(LOTE);
    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    const modal = await screen.findByRole("dialog", { name: "2 de 3 órdenes firmadas" });
    expect(modal).toHaveTextContent("LOTE FIRMADO CON ERRORES · 24/11/2026");
    expect(modal.querySelector("[data-tarjeta='con error']")).toHaveTextContent("1");
    expect(within(modal).getByText(/Las demás quedaron firmadas\. Puede reintentar solo la que falló\./)).toBeInTheDocument();
    const filas = [...modal.querySelectorAll("[data-grupo-departamento='DMIP · Unidad de Operativos'] + ul li")];
    expect(filas[0]).toHaveAttribute("data-orden", "2");
    expect(filas[0]).toHaveTextContent("Error del servicio de firma (tiempo de espera agotado)");
    expect(filas[0]).toHaveTextContent("✕ Falló");

    await userEvent.click(within(modal).getByRole("button", { name: "↻ Reintentar 1 orden" }));
    // Una sola orden: el modal pasa a «Firmar la orden de …» y la clave se pide otra vez.
    expect(await screen.findByRole("dialog", { name: "Firmar la orden de OCPMO-002" })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");
    expect(DocumentoService.reintentarLote).toHaveBeenCalledWith("L-1", "secreta");
    expect(DocumentoService.firmarLote).toHaveBeenCalledTimes(1);
    expect(onCerrar).not.toHaveBeenCalled();
  });

  it("todo firmado: aviso de éxito y «✉ Enviar por correo (N)» con esas órdenes; cerrar avisa que hubo firmas", async () => {
    vi.mocked(DocumentoService.firmarLote).mockResolvedValue({ loteId: "L-1", total: 3 });
    vi.mocked(DocumentoService.avanceLoteFirma).mockResolvedValue(
      avance({
        terminado: true,
        procesadas: 3,
        firmadas: 2,
        omitidas: 1,
        items: [item(1, "FIRMADA"), item(2, "FIRMADA"), item(3, "YA_FIRMADA", "Esta orden ya está firmada.")],
      }),
    );
    const { onCerrar, onEnviarCorreo } = montar(LOTE);
    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    const modal = await screen.findByRole("dialog", { name: "3 órdenes firmadas" });
    expect(modal).toHaveTextContent("Las 3 órdenes quedaron firmadas y listas para enviar por correo.");
    await userEvent.click(within(modal).getByRole("button", { name: "✉ Enviar por correo (3)" }));
    expect(onCerrar).toHaveBeenCalledWith(true);
    expect(onEnviarCorreo).toHaveBeenCalledWith([1, 2, 3]);
  });
});

describe("FirmarOrdenesModal · una orden", () => {
  beforeEach(() => vi.clearAllMocks());

  it("tarjeta con número, rejilla y lo que falta en naranja; aviso sin transporte con «Asignar transporte primero»", async () => {
    const onAsignarTransporte = vi.fn();
    const { onVerDocumento } = montar([LOTE[0]], { onAsignarTransporte });

    const modal = screen.getByRole("dialog", { name: "Firmar la orden de OCPMO-001" });
    expect(modal).toHaveTextContent("FIRMAR ORDEN · 24/11/2026");
    const tarjeta = modal.querySelector("[data-tarjeta-orden]") as HTMLElement;
    expect(tarjeta).toHaveTextContent("AMC-OS-00005631-2026Pendiente de firma");
    expect(within(tarjeta).getByText("Sin conductor asignado")).toHaveAttribute("data-falta", "true");
    expect(within(tarjeta).getByText("Sin vehículo asignado")).toHaveClass("text-aviso-texto");
    expect(within(modal).getByText(/Esta orden no tiene transporte/)).toBeInTheDocument();
    await userEvent.click(within(modal).getByRole("button", { name: "Asignar transporte primero" }));
    expect(onAsignarTransporte).toHaveBeenCalled();
    expect(within(modal).getByText("La clave de su archivo .p12. Se pide una sola vez y no se guarda.")).toBeInTheDocument();

    expect(within(modal).getByRole("button", { name: "✍ Firmar orden" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(within(modal).getByRole("button", { name: "Ver documento" }));
    expect(onVerDocumento).toHaveBeenCalledWith(LOTE[0]);
  });

  it("con transporte no hay aviso; sin permiso de asignar, el aviso va sin enlace", () => {
    montar([LOTE[1]]);
    expect(screen.queryByText(/Esta orden no tiene transporte/)).toBeNull();
    expect(screen.getByText("Kevin Andres Escaleras")).not.toHaveAttribute("data-falta");
  });

  it("firma la orden por el lote", async () => {
    vi.mocked(DocumentoService.firmarLote).mockResolvedValue({ loteId: "L-1", total: 1 });
    vi.mocked(DocumentoService.avanceLoteFirma).mockResolvedValue(
      avance({ total: 1, terminado: true, procesadas: 1, firmadas: 1, items: [item(2, "FIRMADA")] }),
    );
    montar([LOTE[1]]);
    await userEvent.type(screen.getByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    expect(await screen.findByRole("dialog", { name: "La orden de OCPMO-002 quedó firmada" })).toBeInTheDocument();
    expect(DocumentoService.firmarLote).toHaveBeenCalledWith([2], "secreta");
  });
});
