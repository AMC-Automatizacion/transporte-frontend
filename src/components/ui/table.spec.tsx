/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: table.spec.tsx
 * Responsabilidad: Fijar las decisiones de `Table`: nunca vacía sin mensaje, los filtros de la fila
 *                  de filtros, la selección con su barra de lote, la carga y la paginación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import Table, { TableShell } from "./Table.tsx";

type Vehiculo = { placa: string; garaje: string };

const VEHICULOS: Vehiculo[] = [
  { placa: "PBA-1001", garaje: "Centro" },
  { placa: "PBA-1002", garaje: "Norte" },
  { placa: "PBC-2003", garaje: "Centro" },
];

const COLUMNAS: ColumnDef<Vehiculo>[] = [
  { accessorKey: "placa", header: "Placa", meta: { filtro: { tipo: "texto" } } },
  { accessorKey: "garaje", header: "Garaje", meta: { filtro: { tipo: "opciones" } } },
];

const filasDelCuerpo = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");

describe("Table", () => {
  it("sin datos dice el vacío que se le pasa, nunca una tabla en blanco", () => {
    render(
      <Table
        columnas={COLUMNAS}
        datos={[]}
        idFila={(fila) => fila.placa}
        vacio={{ titulo: "No hay vehículos", texto: "Registre el primero." }}
      />,
    );
    expect(screen.getByText("No hay vehículos")).toBeInTheDocument();
    expect(screen.getByText("Registre el primero.")).toBeInTheDocument();
  });

  it("mientras carga muestra las barras y no las filas", () => {
    render(<Table columnas={COLUMNAS} datos={VEHICULOS} idFila={(fila) => fila.placa} cargando />);
    expect(screen.getByText("Cargando…")).toBeInTheDocument();
    expect(screen.queryByText("PBA-1001")).toBeNull();
  });

  it("filtra por texto y por opción; si no queda nada ofrece «Limpiar filtros»", async () => {
    const usuario = userEvent.setup();
    render(<Table columnas={COLUMNAS} datos={VEHICULOS} idFila={(fila) => fila.placa} filtros />);

    const garaje = screen.getByLabelText("Filtrar Garaje");
    expect(within(garaje).getAllByRole("option").map((opcion) => opcion.textContent)).toEqual([
      "Todos",
      "Centro",
      "Norte",
    ]);
    await usuario.selectOptions(garaje, "Centro");
    expect(filasDelCuerpo()).toHaveLength(2);

    await usuario.type(screen.getByLabelText("Filtrar Placa"), "pbc");
    expect(filasDelCuerpo()).toHaveLength(1);
    expect(screen.getByText("PBC-2003")).toBeInTheDocument();

    await usuario.type(screen.getByLabelText("Filtrar Placa"), "x");
    expect(screen.getByText("No hay resultados")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(filasDelCuerpo()).toHaveLength(3);
  });

  it("la selección marca filas, suma la barra de lote y «Quitar selección» la vacía", async () => {
    const usuario = userEvent.setup();
    const ConSeleccion = () => {
      const [ids, setIds] = useState<string[]>([]);
      return (
        <Table
          columnas={COLUMNAS}
          datos={VEHICULOS}
          idFila={(fila) => fila.placa}
          seleccion={{ seleccionadas: ids, onCambio: setIds, nombreFila: (fila) => fila.placa }}
        />
      );
    };
    render(<ConSeleccion />);
    expect(screen.queryByRole("region", { name: "Acciones en lote" })).toBeNull();

    await usuario.click(screen.getByLabelText("Seleccionar PBA-1002"));
    expect(screen.getByRole("region", { name: "Acciones en lote" })).toHaveTextContent("1 seleccionado");
    expect(screen.getByLabelText("Seleccionar PBA-1002").closest("tr")).toHaveAttribute("aria-selected", "true");

    await usuario.click(screen.getByLabelText("Seleccionar todas"));
    expect(screen.getByRole("region", { name: "Acciones en lote" })).toHaveTextContent("3 seleccionados");

    await usuario.click(screen.getByRole("button", { name: "Quitar selección" }));
    expect(screen.queryByRole("region", { name: "Acciones en lote" })).toBeNull();
  });

  it("pagina en el navegador y filtrar vuelve a la página 1", async () => {
    const usuario = userEvent.setup();
    const muchos = Array.from({ length: 12 }, (_, i) => ({
      placa: `PBA-${String(i + 1).padStart(4, "0")}`,
      garaje: i % 2 === 0 ? "Centro" : "Norte",
    }));
    render(
      <Table
        columnas={COLUMNAS}
        datos={muchos}
        idFila={(fila) => fila.placa}
        filtros
        paginacion={{ tamano: 5 }}
      />,
    );
    expect(filasDelCuerpo()).toHaveLength(5);
    await usuario.click(screen.getByRole("button", { name: "Última página" }));
    expect(filasDelCuerpo()).toHaveLength(2);

    await usuario.selectOptions(screen.getByLabelText("Filtrar Garaje"), "Norte");
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("Mostrando 1–5 de 6");
  });
});

describe("TableShell", () => {
  it("pone el marco y la tabla del DS alrededor de su cabecera y su cuerpo", () => {
    render(
      <TableShell etiqueta="Matriz">
        <thead>
          <tr>
            <th>Zona</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Norte</td>
          </tr>
        </tbody>
      </TableShell>,
    );
    const tabla = screen.getByRole("table", { name: "Matriz" });
    expect(tabla).toHaveClass("app-data-table");
    expect(tabla.parentElement).toHaveClass("app-data-table-shell");
  });
});

/**
 * TABLAS COMPLETAS (2026-11-27, plan `PLAN-tablas-completas.md`): `table-layout: auto` al ancho del
 * panel, sin `<colgroup>` ni columnas fijas; solo el id, las cifras y las acciones no saltan de línea.
 */
describe("Table · tablas completas", () => {
  type Fila = { id: string; nombre: string; telefono: string };
  const FILAS: Fila[] = [{ id: "OCF-001", nombre: "Ana", telefono: "0991234567" }];
  const columnas: ColumnDef<Fila>[] = [
    { accessorKey: "id", header: "Identificador", meta: { tipoCelda: "id" } },
    { accessorKey: "nombre", header: "Nombre" },
    { accessorKey: "telefono", header: "Teléfono", meta: { tipoCelda: "numero" } },
    { id: "acciones", header: "Acciones", cell: () => <button type="button">Editar</button> },
  ];

  it("sin <colgroup> ni tabla fija: la tabla toma el ancho del panel", () => {
    render(<Table columnas={columnas} datos={FILAS} idFila={(fila) => fila.id} />);

    expect(screen.getByRole("table")).not.toHaveClass("ds-tabla-fija");
    expect(document.querySelector("colgroup")).toBeNull();
  });

  it("el id, las cifras y las acciones no saltan de línea; el texto sí", () => {
    render(<Table columnas={columnas} datos={FILAS} idFila={(fila) => fila.id} />);

    expect(screen.getByText("OCF-001")).toHaveClass("ds-celda-id");
    expect(screen.getByText("OCF-001").closest("td")).toHaveClass("ds-sin-salto");
    expect(screen.getByText("0991234567")).toHaveClass("ds-celda-num");
    expect(screen.getByRole("button", { name: "Editar" }).closest("td")).toHaveClass("ds-sin-salto");
    expect(screen.getByText("Ana").closest("td")).not.toHaveClass("ds-sin-salto");
  });

  it("sin columnas fijas", () => {
    render(<Table columnas={columnas} datos={FILAS} idFila={(fila) => fila.id} />);
    expect(document.querySelector(".ds-col-fija-der, .ds-col-fija-izq")).toBeNull();
  });

  it("TableShell `matriz` marca la excepción de las matrices (scroll propio)", () => {
    render(
      <TableShell matriz>
        <tbody>
          <tr>
            <td>A</td>
          </tr>
        </tbody>
      </TableShell>,
    );
    expect(screen.getByRole("table")).toHaveClass("ds-tabla-matriz");
  });
});
