/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: documentoOrden.spec.tsx (antes visorPdfMemorando.spec.tsx)
 * Responsabilidad: Verificar que la vista del documento distingue un BORRADOR de un documento
 *                  válido —en el nombre del archivo y al descargar— y que el chip de estado no se parte.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-02
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN BORRADOR NO ES UN DOCUMENTO VÁLIDO (E22). Descargarlo o imprimirlo pide confirmación, y el
 * archivo que sale lleva el sufijo «-BORRADOR» para que, fuera del sistema, nadie lo confunda con
 * la orden firmada. Una orden Vigente se descarga directo y con su número oficial, sin sufijo.
 *
 * Se dobla `VisorPdf` (react-pdf no corre en jsdom) y `descargarArchivo`, que es el punto donde se
 * decide el nombre del archivo; así se prueba la DECISIÓN —el nombre y la confirmación— sin pintar
 * el PDF ni tocar el disco.
 *
 * Desde el 2026-11-09 el documento es una VISTA del cajón de órdenes del operativo (antes, un cajón
 * propio): cada prueba abre el cajón con una orden y pulsa «Ver documento».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

// react-pdf no monta en jsdom: el visor se dobla por un marcador.
vi.mock("./VisorPdf.tsx", () => ({
  default: () => <div data-testid="visor-pdf" />,
}));

vi.mock("../../services/documento.service.ts", () => ({
  DocumentoService: {
    verOrdenMemorando: vi.fn(),
    estadoFirma: vi.fn(() => Promise.resolve({ habilitada: true, motivo: null })),
  },
}));

// Se conserva el resto de `banner.util` y solo se observa `descargarArchivo` (el nombre del archivo).
vi.mock("../../utils/banner.util.ts", async () => {
  const real = await vi.importActual<typeof import("../../utils/banner.util.ts")>(
    "../../utils/banner.util.ts",
  );
  return { ...real, descargarArchivo: vi.fn() };
});

import CajonOrdenesOperativo from "./CajonOrdenesOperativo.tsx";
import { DocumentoService } from "../../services/documento.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import type { EstadoOrden, Faltante, OrdenServicio } from "../../interfaces/Documento.ts";

const PDF = new Blob(["%PDF-1.4"], { type: "application/pdf" });

type Opciones = {
  estado?: EstadoOrden;
  numeroOrden?: string | null;
  datosFaltantes?: Faltante[];
  onEditarPlantilla?: () => void;
};

/** Abre el cajón con UNA orden de YUNDA JESSICA y pasa a la vista de su documento. */
const pintar = async ({
  estado = "VIGENTE",
  numeroOrden = null,
  datosFaltantes = [],
  onEditarPlantilla,
}: Opciones) => {
  const orden: OrdenServicio = {
    codigo: "OS-ICNECU-001-1-1",
    emitidaEn: "2026-07-31T18:00:00.000Z",
    vigente: true,
    estado,
    version: 1,
    numeroOrden,
    fechaJornada: "2026-07-31",
    datoAislado: {
      horario: "18H00 A 23H30",
      funcionario: "YUNDA JESSICA",
      conductor: null,
      placa: null,
    },
    faltantes: datosFaltantes,
    firmante: null,
    directorId: 1,
    directorNombre: "DE LA GUERRA FRANKLIN",
    esPropia: true,
    plantillaVersion: 1,
    formato: null,
    firma: null,
  };
  render(
    <MemoryRouter>
      <CajonOrdenesOperativo
        operativo={{
          id: 1,
          identificador: "ICNECU-001-31-JUL-2026",
          formulario: "7. INSTRUCCIÓN",
          horario: "18H00 A 23H30",
          personal: ["YUNDA JESSICA"],
          esAdicional: false,
          origen: null,
          admiteAdicionales: false,
        }}
        ordenes={[orden]}
        cargando={false}
        textoAccion="Reemitir órdenes"
        motivoAccion={null}
        emitiendo={false}
        onAccion={vi.fn()}
        onEditarPlantilla={onEditarPlantilla}
        onCerrar={vi.fn()}
      />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Ver documento" }));
};

// El grupo del funcionario sigue siendo posible en el contrato, aunque el cargo ya nunca falte
// (2026-10-08: sale de la ficha y, sin dato, va en blanco).
const FALTA: Faltante = {
  token: "dependencia",
  etiqueta: "Dependencia del destinatario",
  origen: "persona",
};

describe("Documento de la orden · borrador frente a documento válido", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(DocumentoService.verOrdenMemorando).mockResolvedValue(PDF);
  });

  it("una orden Vigente se descarga directo, con su número oficial y SIN sufijo", async () => {
    await pintar({
      estado: "VIGENTE",
      numeroOrden: "AMC-OS-00005572-2026",
    });

    const descargar = await screen.findByRole("button", {
      name: "Descargar PDF",
    });
    // Con el PDF cargado, el botón se habilita.
    await vi.waitFor(() => expect(descargar).toBeEnabled());
    await userEvent.click(descargar);

    // No hay confirmación: una orden válida se descarga directo, con el número oficial.
    expect(screen.queryByText(/el borrador?/)).toBeNull();
    expect(descargarArchivo).toHaveBeenCalledWith(
      PDF,
      "orden-AMC-OS-00005572-2026.pdf",
    );
  });

  it("un BORRADOR pide confirmación y el archivo lleva el sufijo «-BORRADOR»", async () => {
    await pintar({
      estado: "BORRADOR",
      numeroOrden: null,
      datosFaltantes: [FALTA],
    });

    const descargar = await screen.findByRole("button", {
      name: "Descargar PDF",
    });
    await vi.waitFor(() => expect(descargar).toBeEnabled());
    await userEvent.click(descargar);

    // E22: avisa antes de descargar un borrador.
    expect(
      screen.getByText(/¿Descargar el borrador?/),
    ).toBeInTheDocument();
    expect(descargarArchivo).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Sí, descargar" }));

    // Sin número oficial aún: el nombre usa el código interno y el sufijo «-BORRADOR».
    expect(descargarArchivo).toHaveBeenCalledWith(
      PDF,
      "orden-OS-ICNECU-001-1-1-BORRADOR.pdf",
    );
  });

  it("el chip de estado no se parte en dos líneas (whitespace-nowrap)", async () => {
    await pintar({ estado: "VIGENTE", numeroOrden: "AMC-OS-00005572-2026" });

    // El chip es el texto exacto «Vigente» (el antetítulo lleva el número, no esta palabra).
    const chip = await screen.findByText("Vigente", { exact: true });
    expect(chip.closest(".badge")).toHaveClass("whitespace-nowrap");
  });

  it("una orden Vigente con número muestra «Orden vigente con el número …» y sin aviso de borrador", async () => {
    await pintar({
      estado: "VIGENTE",
      numeroOrden: "AMC-OS-00005572-2026",
      datosFaltantes: [],
    });

    expect(
      await screen.findByText(
        "Orden vigente con el número AMC-OS-00005572-2026",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Borrador: faltan/)).toBeNull();
  });
});

// El firmante vive ahora en los datos generales de la plantilla (2026-10-02): su faltante es de
// origen 'plantilla' y se completa en el editor, no por orden.
const FALTA_FIRMANTE: Faltante = {
  token: "firmanteCargo",
  etiqueta: "Cargo del firmante",
  // Desde 2026-10-05 el firmante es su propio grupo («Firmante»), aunque se completa en la plantilla.
  origen: "firmante",
};

describe("Documento de la orden · completar datos (E21)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(DocumentoService.verOrdenMemorando).mockResolvedValue(PDF);
  });

  it("el grupo del funcionario ya no ofrece «Completar datos» ni un campo de cargo (2026-10-08)", async () => {
    await pintar({ estado: "BORRADOR", numeroOrden: null, datosFaltantes: [FALTA] });

    expect(await screen.findByText(/Datos del funcionario:/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Completar datos" })).toBeNull();
    expect(screen.queryByLabelText("Cargo del destinatario")).toBeNull();
  });

  it("el firmante faltante se completa en la plantilla: «Completar en la plantilla» abre el editor y YA NO existe «Completar mi perfil»", async () => {
    const usuario = userEvent.setup();
    const onEditarPlantilla = vi.fn();
    await pintar({
      estado: "BORRADOR",
      numeroOrden: null,
      datosFaltantes: [FALTA_FIRMANTE],
      onEditarPlantilla,
    });

    // Ya no hay formulario «Completar mi perfil» en el visor.
    expect(
      screen.queryByRole("button", { name: "Completar mi perfil" }),
    ).toBeNull();

    // El firmante tiene su propio grupo, «Firmante», con la acción de completarlo en la plantilla.
    expect(await screen.findByText("Firmante:")).toBeInTheDocument();
    await usuario.click(
      screen.getByRole("button", { name: "Completar en la plantilla" }),
    );
    expect(onEditarPlantilla).toHaveBeenCalled();
  });

  it("«elaborado por» y siglas faltan en la PLANTILLA: ya no hay grupo «Cuadro» ni formulario del día (2026-10-08)", async () => {
    const onEditarPlantilla = vi.fn();
    await pintar({
      estado: "BORRADOR",
      numeroOrden: null,
      datosFaltantes: [
        { token: "elaboradoPor", etiqueta: "Elaborado por", origen: "plantilla" },
        {
          token: "siglasUnidad",
          etiqueta: "Siglas de la unidad",
          origen: "plantilla",
        },
      ],
      onEditarPlantilla,
    });

    expect(
      await screen.findByText("Datos generales de la plantilla:"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cuadro:")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Completar cuadro" }),
    ).toBeNull();
    expect(screen.queryByLabelText("NUT")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Completar en la plantilla" }),
    ).toBeInTheDocument();
  });
});
