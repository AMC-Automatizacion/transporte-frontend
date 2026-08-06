/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio
 * Archivo: ordenes.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA PRUEBA DEL CASO 3 ES LA RAZÓN DE SER DE ESTE ARCHIVO.
 *
 * Se emiten tres órdenes y se comprueba que **la hoja de cada persona no menciona a las
 * otras dos**. RN-51: la filtración del cuadro permitía a los intervenidos anticiparse al
 * operativo, y este módulo es el punto por donde la información sale del sistema hacia
 * papel. Una prueba que solo mirara que el nombre propio aparece habría pasado igual con
 * una hoja que los nombra a los tres.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CamposDeLaOrden from "./CamposDeLaOrden.tsx";
import TarjetaOrden from "./TarjetaOrden.tsx";
import VistaPreviaOrden from "./VistaPreviaOrden.tsx";
import {
  motivoParaNoEmitir,
  operativosDeLaMatriz,
  type OperativoEmisible,
} from "../../utils/ordenes.util.ts";
import type {
  Matriz,
  OrdenServicio,
  SeccionMatriz,
} from "../../interfaces/Documento.ts";

const orden = (
  funcionario: string,
  parcial: Partial<OrdenServicio> = {},
): OrdenServicio => ({
  codigo: `OS-ICNECU-001-31-JUL-2026-1-1`,
  emitidaEn: "2026-07-31T18:00:00.000Z",
  vigente: true,
  fechaJornada: "2026-07-31",
  datoAislado: {
    horario: "18H00 A 23H30",
    funcionario,
    conductor: { nombre: "VIVANCO JORGE", telefono: "0978631797" },
    placa: "PMA7892",
  },
  ...parcial,
});

const LAS_TRES = [
  orden("YUNDA JESSICA", { codigo: "OS-ICNECU-001-1-1" }),
  orden("CAMPAÑA JUAN", { codigo: "OS-ICNECU-001-2-1" }),
  orden("NARVAEZ IVAN", { codigo: "OS-ICNECU-001-3-1" }),
];

describe("caso 2 · la hoja tiene cuatro campos, y solo cuatro", () => {
  it("horario, funcionario, conductor y placa", () => {
    const { container } = render(
      <CamposDeLaOrden dato={LAS_TRES[0].datoAislado} />,
    );

    const rotulos = [...container.querySelectorAll("dt")].map(
      (celda) => celda.textContent,
    );

    // Contar, no enumerar: un quinto campo agregado «para que sepa a dónde ir» haría caer
    // esta prueba, que es exactamente lo que INV-24 necesita.
    expect(rotulos).toEqual(["Horario", "Funcionario", "Conductor", "Placa"]);
  });

  it("el teléfono del conductor acompaña al nombre, sin ser un campo aparte", () => {
    const { container } = render(
      <CamposDeLaOrden dato={LAS_TRES[0].datoAislado} />,
    );

    expect(screen.getByText("0978631797")).toBeInTheDocument();
    expect(container.querySelectorAll("dt")).toHaveLength(4);
  });

  it("sin conductor ni placa lo dice, en lugar de dejar el hueco en blanco", () => {
    render(
      <CamposDeLaOrden
        dato={{
          horario: "08H00 A 12H00",
          funcionario: "SEGOVIA MARIA",
          conductor: null,
          placa: null,
        }}
      />,
    );

    expect(screen.getByText("Sin conductor asignado")).toBeInTheDocument();
    expect(screen.getByText("Sin vehículo asignado")).toBeInTheDocument();
  });
});

describe("casos 1 y 3 · una hoja por persona, y ninguna nombra a las otras", () => {
  it("tres personas producen tres hojas", () => {
    render(<VistaPreviaOrden ordenes={LAS_TRES} />);

    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("la hoja de cada quien NO menciona a los otros dos", () => {
    render(<VistaPreviaOrden ordenes={LAS_TRES} />);

    const hojas = screen.getAllByRole("article");
    const nombres = ["YUNDA JESSICA", "CAMPAÑA JUAN", "NARVAEZ IVAN"];

    hojas.forEach((hoja, indice) => {
      expect(within(hoja).getByText(nombres[indice])).toBeInTheDocument();

      // RN-51. Lo que no está es lo que importa.
      nombres
        .filter((_, otro) => otro !== indice)
        .forEach((ajeno) => {
          expect(within(hoja).queryByText(ajeno)).toBeNull();
        });
    });
  });

  it("una orden sustituida se distingue de la vigente", () => {
    // Reemitir no borra la anterior (M-20): entregar una hoja ya sustituida por
    // equivocación es el error que este distintivo evita.
    render(
      <VistaPreviaOrden
        ordenes={[orden("YUNDA JESSICA", { vigente: false })]}
      />,
    );

    expect(screen.getByText("Sustituida")).toBeInTheDocument();
  });
});

describe("caso 4 · el botón deshabilitado siempre dice por qué", () => {
  const emisible = (personal: string[]): OperativoEmisible => ({
    id: 1,
    identificador: "ICNECU-001-31-JUL-2026",
    formulario: "6. Patrulla de Reacción Nocturna",
    horario: "18H00 A 23H30",
    personal,
  });

  it("sin personal, el motivo nombra la causa", () => {
    expect(motivoParaNoEmitir(emisible([]), true)).toContain(
      "no tiene personal asignado",
    );
  });

  it("con el cuadro sin cerrar, el motivo es otro", () => {
    expect(motivoParaNoEmitir(emisible(["YUNDA JESSICA"]), false)).toContain(
      "todavía no está cerrado",
    );
  });

  it("con personal y el cuadro cerrado, no hay motivo: se puede emitir", () => {
    expect(motivoParaNoEmitir(emisible(["YUNDA JESSICA"]), true)).toBeNull();
  });

  it("la falta de personal manda sobre el estado del cuadro", () => {
    // Sin personal no hay a quién entregar, esté el cuadro como esté: decir «ciérrelo
    // primero» mandaría a cerrar el cuadro para chocar después con el mismo bloqueo.
    expect(motivoParaNoEmitir(emisible([]), false)).toContain(
      "no tiene personal asignado",
    );
  });
});

describe("la lista de operativos sale de la matriz", () => {
  const seccion = (parcial: Partial<SeccionMatriz>): SeccionMatriz =>
    ({
      numero: 6,
      codigo: "ICNECU",
      nombre: "Patrulla de Reacción Nocturna",
      colorFondo: "#1b3a5c",
      colorAcento: "#000000",
      colorNombre: "azul",
      responsable: "DMIP Inspecciones",
      esPatrulla: true,
      totalOperativos: 0,
      filas: [],
      evidencia: null,
      ...parcial,
    }) as SeccionMatriz;

  const matriz = (secciones: SeccionMatriz[]): Matriz =>
    ({ cabecera: {}, secciones }) as unknown as Matriz;

  it("aplana las secciones y conserva el formulario de cada fila", () => {
    const filas = operativosDeLaMatriz(
      matriz([
        seccion({
          totalOperativos: 1,
          filas: [
            {
              id: 7,
              identificador: "ICNECU-001-31-JUL-2026",
              horario: "18H00 A 23H30",
              personal: [
                { funcionarioId: 1, nombre: "YUNDA JESSICA", esResponsable: true },
              ],
            },
          ],
        } as unknown as Partial<SeccionMatriz>),
      ]),
    );

    expect(filas).toEqual([
      {
        id: 7,
        identificador: "ICNECU-001-31-JUL-2026",
        formulario: "6. Patrulla de Reacción Nocturna",
        horario: "18H00 A 23H30",
        personal: ["YUNDA JESSICA"],
      },
    ]);
  });

  it("un formulario que nadie cargó no aporta operativos", () => {
    expect(operativosDeLaMatriz(matriz([seccion({})]))).toEqual([]);
    expect(operativosDeLaMatriz(null)).toEqual([]);
  });
});

describe("caso 6 · P-06 entrega la orden en el teléfono", () => {
  it("la tarjeta lleva sus cuatro campos y el botón de descarga", async () => {
    const descargar = vi.fn();

    render(
      <TarjetaOrden
        orden={LAS_TRES[0]}
        descargando={false}
        onDescargar={descargar}
      />,
    );

    expect(screen.getByText("18H00 A 23H30")).toBeInTheDocument();
    expect(screen.getByText("PMA7892")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Descargar PDF" }),
    );
    expect(descargar).toHaveBeenCalledWith("OS-ICNECU-001-1-1");
  });

  it("mientras descarga, el botón lo dice y no se puede repetir", () => {
    render(
      <TarjetaOrden
        orden={LAS_TRES[0]}
        descargando
        onDescargar={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Descargando…" })).toBeDisabled();
  });
});
