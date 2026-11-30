/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: Table.tsx
 * Responsabilidad: La tabla de las listas (genérica sobre TanStack Table): cabecera sticky, fila de
 *                  filtros, selección con barra de lote, vacío, carga y paginación en el navegador.
 *                  Y `TableShell`, el mismo marco para las tablas que no son listas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 13 del DS (D7). El aspecto vive en `styles/ui/tables.css`.
 *   · Las columnas son `ColumnDef<T>` de TanStack. En `meta` cada una puede pedir su filtro
 *     (`{ tipo: "texto" }` → «Filtrar…»; `{ tipo: "opciones" }` → select con «Todos») y clases de
 *     acomodo para la celda y el título (`claseCelda`, `claseCabecera`: `text-right`, `w-…`).
 *   · Nunca una tabla vacía sin mensaje: `vacio` sin datos; «No hay resultados» si los filtros lo
 *     dejaron todo fuera, con «Limpiar filtros».
 *   · `seleccion` es controlada por los ids de `idFila`: suma la columna de casillas y la `BulkBar`.
 *   · `paginacion` pagina en el navegador con `ui/Pagination`; filtrar vuelve a la página 1.
 *   · `paginacionControlada` (2026-11-26, Flota): la página y el tamaño los lleva quien llama (en la
 *     URL); la tabla corta las filas ya filtradas y pide volver a la 1 al filtrar por columna.
 *   · `atributosFila`: los `data-*` de cada fila (`data-resaltado`, que leen las pruebas).
 *   · `TableShell` recibe su `<thead>`/`<tbody>`: matrices y filas agrupadas con el mismo marco.
 *   · Los títulos llevan `scope="col"` (2026-11-30): los lectores y las pruebas los leen como
 *     encabezados de columna; la fila de filtros, no.
 *
 * TABLAS COMPLETAS (2026-11-27, plan `PLAN-tablas-completas.md`): `table-layout: auto` al ancho del
 * panel, sin scroll horizontal, sin columnas fijas ni «…»: las celdas van en varias líneas y la fila
 * crece. `meta.tipoCelda` marca las columnas que NO saltan de línea (`id`, `numero`, `acciones`;
 * la de id `acciones` lo es aunque no lo diga). `TableShell matriz` es la excepción de las matrices
 * (Turnos, Traslados, calendario de taller): scroll propio y cabecera fija.
 */

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type RowData,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import type { NombreIcono } from "../common/Iconos.tsx";
import BulkBar from "./BulkBar.tsx";
import EmptyState, { type AccionVacio } from "./EmptyState.tsx";
import Pagination from "./Pagination.tsx";
import Skeleton from "./Skeleton.tsx";

/**
 * Las columnas que no saltan de línea (2026-11-27): el identificador (`id`, monoespaciado), las
 * cifras (`numero`: teléfono, horario, cantidades) y las `acciones`. Las demás van en varias líneas.
 */
export type TipoCelda = "id" | "numero" | "acciones";

/** El filtro de una columna en la fila de filtros. */
export type FiltroColumna =
  | { tipo: "texto"; placeholder?: string }
  /** Sin `opciones`, salen de los valores de la columna. */
  | { tipo: "opciones"; opciones?: string[] };

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- la firma la impone TanStack
  interface ColumnMeta<TData extends RowData, TValue> {
    filtro?: FiltroColumna;
    /** Clases de acomodo de las celdas de la columna (`text-right`, `w-…`). */
    claseCelda?: string;
    /** Clases de acomodo del título de la columna. */
    claseCabecera?: string;
    /** Una columna que no salta de línea. */
    tipoCelda?: TipoCelda;
  }
}

export type VacioTabla = {
  titulo: string;
  texto?: ReactNode;
  accion?: AccionVacio | ReactNode;
  icono?: NombreIcono;
};

export type SeleccionTabla<T> = {
  /** Los ids (de `idFila`) seleccionados. */
  seleccionadas: string[];
  onCambio: (ids: string[]) => void;
  /** Las acciones de la barra de lote. */
  acciones?: ReactNode;
  /** Cómo se nombra la fila en su casilla («Seleccionar PBA-1235»); por omisión, su id. */
  nombreFila?: (fila: T) => string;
};

export type PaginacionTabla = {
  /** Filas por página; 10 por omisión. */
  tamano?: number;
  opciones?: number[];
  /** Lo que se cuenta en «Mostrando X–Y de Z …». */
  etiqueta?: string;
};

/** La paginación que lleva quien llama (la página en la URL, ir a la página de la fila guardada). */
export type PaginacionControlada = {
  /** Página actual, desde 0. */
  pagina: number;
  tamano: number;
  onPagina: (pagina: number) => void;
  onTamano?: (tamano: number) => void;
  opciones?: number[];
  etiqueta?: string;
};

/** Los atributos `data-*` de una fila. */
export type AtributosFila = { [clave: `data-${string}`]: string | boolean | undefined };

export type TableProps<T> = {
  columnas: ColumnDef<T>[];
  datos: T[];
  idFila: (fila: T) => string;
  /** El mensaje sin datos. */
  vacio?: VacioTabla;
  /** Barras de carga en lugar de las filas. */
  cargando?: boolean;
  /** La fila de filtros (las columnas con `meta.filtro`). */
  filtros?: boolean;
  seleccion?: SeleccionTabla<T>;
  paginacion?: PaginacionTabla;
  /** La página la lleva quien llama; excluye a `paginacion`. */
  paginacionControlada?: PaginacionControlada;
  /** Los `data-*` de cada fila. */
  atributosFila?: (fila: T) => AtributosFila;
  /** Clases de acomodo por fila (resaltado, atenuado). */
  claseFila?: (fila: T) => string | undefined;
  /** Nombre accesible de la tabla. */
  etiqueta?: string;
  /** Alto acotado (con scroll vertical propio). */
  acotada?: boolean;
};

const VACIO_POR_OMISION: VacioTabla = { titulo: "No hay registros" };

type TableShellProps = {
  etiqueta?: string;
  /** Una matriz (un casillero por día o por zonal): scroll propio, cabecera fija, una línea por casillero. */
  matriz?: boolean;
  /** Alto acotado (con scroll vertical propio). */
  acotada?: boolean;
  /** Clases de acomodo de la tabla. */
  className?: string;
  /** `<thead>` y `<tbody>`. */
  children: ReactNode;
};

/** El marco de tabla para lo que no es una lista: matrices, filas agrupadas. */
export function TableShell({ etiqueta, matriz = false, acotada = false, className, children }: TableShellProps) {
  return (
    <div className={`app-data-table-shell${acotada ? " ds-tabla-acotada" : ""}`}>
      <table
        aria-label={etiqueta}
        className={["app-data-table ds-tabla", matriz ? "ds-tabla-matriz" : "", className ?? ""]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </table>
    </div>
  );
}

/** El control de la fila de filtros para una columna. */
function FiltroDeColumna<T>({ columna, opcionesDatos }: { columna: Column<T>; opcionesDatos: string[] }) {
  const filtro = columna.columnDef.meta?.filtro;
  // Sin filtro: un texto para lectores de pantalla, así la celda del encabezado no queda vacía.
  if (!filtro) return <span className="sr-only">Sin filtro</span>;
  const titulo = typeof columna.columnDef.header === "string" ? columna.columnDef.header : columna.id;
  const valor = (columna.getFilterValue() as string | undefined) ?? "";
  if (filtro.tipo === "opciones") {
    return (
      <select
        className="ds-filtro"
        aria-label={`Filtrar ${titulo}`}
        value={valor}
        onChange={(evento) => columna.setFilterValue(evento.target.value || undefined)}
      >
        <option value="">Todos</option>
        {(filtro.opciones ?? opcionesDatos).map((opcion) => (
          <option key={opcion} value={opcion}>
            {opcion}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      type="search"
      className="ds-filtro"
      aria-label={`Filtrar ${titulo}`}
      placeholder={filtro.placeholder ?? "Filtrar…"}
      value={valor}
      onChange={(evento) => columna.setFilterValue(evento.target.value || undefined)}
    />
  );
}

/** El tipo de la columna; la de `acciones` lo es aunque no lo diga. */
function tipoDe<T>(columna: Column<T>): TipoCelda | undefined {
  return columna.columnDef.meta?.tipoCelda ?? (columna.id === "acciones" ? "acciones" : undefined);
}

/** Las clases de la columna: las de acomodo y, si no salta de línea, `ds-sin-salto`. */
function claseDeColumna<T>(columna: Column<T>, acomodo?: string): string | undefined {
  const sinSalto = tipoDe(columna) !== undefined;
  return [acomodo ?? "", sinSalto ? "ds-sin-salto" : ""].filter(Boolean).join(" ") || undefined;
}

export default function Table<T>({
  columnas,
  datos,
  idFila,
  vacio = VACIO_POR_OMISION,
  cargando = false,
  filtros = false,
  seleccion,
  paginacion,
  paginacionControlada,
  atributosFila,
  claseFila,
  etiqueta,
  acotada = false,
}: TableProps<T>) {
  const [filtrosColumna, setFiltrosColumna] = useState<ColumnFiltersState>([]);
  const [pagina, setPagina] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: paginacion?.tamano ?? 10,
  });
  const controlada = paginacionControlada;
  const paginada = Boolean(paginacion || controlada);
  const estadoPagina: PaginationState = controlada
    ? { pageIndex: controlada.pagina, pageSize: controlada.tamano }
    : pagina;

  // El filtro de opciones compara el valor entero; el de texto, que lo contenga.
  const columnasConFiltro = useMemo(
    () =>
      columnas.map((columna): ColumnDef<T> => {
        const filtro = columna.meta?.filtro;
        if (!filtro || columna.filterFn) return columna;
        return { ...columna, filterFn: filtro.tipo === "opciones" ? "equalsString" : "includesString" };
      }),
    [columnas],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table no es memoizable por el compilador
  const tabla = useReactTable<T>({
    data: datos,
    columns: columnasConFiltro,
    getRowId: (fila) => idFila(fila),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(paginada ? { getPaginationRowModel: getPaginationRowModel() } : {}),
    state: { columnFilters: filtrosColumna, ...(paginada ? { pagination: estadoPagina } : {}) },
    onColumnFiltersChange: (cambio) => {
      setFiltrosColumna(cambio);
      if (controlada) controlada.onPagina(0);
      else setPagina((actual) => ({ ...actual, pageIndex: 0 }));
    },
    onPaginationChange: setPagina,
    autoResetPageIndex: false,
  });

  const filtradas = tabla.getFilteredRowModel().rows;
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / estadoPagina.pageSize));
  // Si las filas encogen (se borró una), la página no queda fuera de rango.
  if (paginacion && !controlada && pagina.pageIndex > totalPaginas - 1) {
    setPagina({ ...pagina, pageIndex: totalPaginas - 1 });
  }
  // Controlada, la corrección la hace quien lleva la página.
  const fueraDeRango = controlada !== undefined && controlada.pagina > totalPaginas - 1;
  useEffect(() => {
    if (fueraDeRango) controlada?.onPagina(totalPaginas - 1);
  }, [fueraDeRango, totalPaginas, controlada]);
  const visibles = paginada ? tabla.getPaginationRowModel().rows : filtradas;
  const columnasHoja = tabla.getVisibleLeafColumns();
  const conFiltros = filtros && columnasHoja.some((columna) => columna.columnDef.meta?.filtro);
  const totalColumnas = columnasHoja.length + (seleccion ? 1 : 0);

  const opcionesDe = (columna: Column<T>): string[] => {
    const valores = new Set<string>();
    for (const fila of tabla.getCoreRowModel().rows) {
      const valor = fila.getValue(columna.id);
      if (valor !== null && valor !== undefined && valor !== "") valores.add(String(valor));
    }
    return [...valores].sort((a, b) => a.localeCompare(b, "es"));
  };

  const seleccionadas = new Set(seleccion?.seleccionadas ?? []);
  const idsFiltrados = filtradas.map((fila) => fila.id);
  const todasMarcadas = idsFiltrados.length > 0 && idsFiltrados.every((id) => seleccionadas.has(id));
  const algunaMarcada = idsFiltrados.some((id) => seleccionadas.has(id));

  const alternarFila = (id: string) => {
    if (!seleccion) return;
    seleccion.onCambio(
      seleccionadas.has(id)
        ? seleccion.seleccionadas.filter((otro) => otro !== id)
        : [...seleccion.seleccionadas, id],
    );
  };

  const alternarTodas = () => {
    if (!seleccion) return;
    seleccion.onCambio(
      todasMarcadas
        ? seleccion.seleccionadas.filter((id) => !idsFiltrados.includes(id))
        : [...new Set([...seleccion.seleccionadas, ...idsFiltrados])],
    );
  };

  const cuerpo = (): ReactNode => {
    if (cargando) {
      return (
        <tr className="ds-tabla-estado">
          <td colSpan={totalColumnas}>
            <Skeleton filas={Math.min(estadoPagina.pageSize, 5)} />
          </td>
        </tr>
      );
    }
    if (visibles.length === 0) {
      const sinCoincidencias = datos.length > 0;
      return (
        <tr className="ds-tabla-estado">
          <td colSpan={totalColumnas}>
            {sinCoincidencias ? (
              <EmptyState
                titulo="No hay resultados"
                texto="Pruebe con otros filtros."
                accion={{ texto: "Limpiar filtros", onClick: () => tabla.resetColumnFilters() }}
              />
            ) : (
              <EmptyState icono={vacio.icono} titulo={vacio.titulo} texto={vacio.texto} accion={vacio.accion} />
            )}
          </td>
        </tr>
      );
    }
    return visibles.map((fila) => {
      const marcada = seleccionadas.has(fila.id);
      return (
        <tr
          key={fila.id}
          {...atributosFila?.(fila.original)}
          className={claseFila?.(fila.original)}
          aria-selected={seleccion ? marcada : undefined}
        >
          {seleccion && (
            <td className="ds-tabla-casilla">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary"
                aria-label={`Seleccionar ${seleccion.nombreFila?.(fila.original) ?? fila.id}`}
                checked={marcada}
                onChange={() => alternarFila(fila.id)}
              />
            </td>
          )}
          {fila.getVisibleCells().map((celda) => (
            <td
              key={celda.id}
              className={claseDeColumna(celda.column, celda.column.columnDef.meta?.claseCelda)}
            >
              {tipoDe(celda.column) === "id" ? (
                <span className="ds-celda-id">
                  {flexRender(celda.column.columnDef.cell, celda.getContext())}
                </span>
              ) : tipoDe(celda.column) === "numero" ? (
                <span className="ds-celda-num">
                  {flexRender(celda.column.columnDef.cell, celda.getContext())}
                </span>
              ) : (
                flexRender(celda.column.columnDef.cell, celda.getContext())
              )}
            </td>
          ))}
        </tr>
      );
    });
  };

  return (
    <div className="flex flex-col gap-2.5">
      {seleccion && (
        <BulkBar cantidad={seleccion.seleccionadas.length} onQuitarSeleccion={() => seleccion.onCambio([])}>
          {seleccion.acciones}
        </BulkBar>
      )}
      <TableShell etiqueta={etiqueta} acotada={acotada}>
        <thead>
          {tabla.getHeaderGroups().map((grupo) => (
            <tr key={grupo.id}>
              {seleccion && (
                <th className="ds-tabla-casilla">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm checkbox-primary"
                    aria-label="Seleccionar todas"
                    checked={todasMarcadas}
                    ref={(casilla) => {
                      if (casilla) casilla.indeterminate = algunaMarcada && !todasMarcadas;
                    }}
                    onChange={alternarTodas}
                    disabled={idsFiltrados.length === 0}
                  />
                </th>
              )}
              {grupo.headers.map((cabecera) => (
                <th
                  key={cabecera.id}
                  scope="col"
                  colSpan={cabecera.colSpan}
                  className={claseDeColumna(cabecera.column, cabecera.column.columnDef.meta?.claseCabecera)}
                >
                  {cabecera.isPlaceholder
                    ? null
                    : flexRender(cabecera.column.columnDef.header, cabecera.getContext())}
                </th>
              ))}
            </tr>
          ))}
          {conFiltros && (
            <tr className="ds-tabla-filtros">
              {seleccion && (
                <th>
                  <span className="sr-only">Sin filtro</span>
                </th>
              )}
              {columnasHoja.map((columna) => (
                <th key={columna.id} className={claseDeColumna(columna)}>
                  <FiltroDeColumna columna={columna} opcionesDatos={opcionesDe(columna)} />
                </th>
              ))}
            </tr>
          )}
        </thead>
        <tbody>{cuerpo()}</tbody>
      </TableShell>
      {controlada && !cargando && filtradas.length > 0 && (
        <Pagination
          pagina={controlada.pagina}
          tamano={controlada.tamano}
          total={filtradas.length}
          onPagina={controlada.onPagina}
          onTamano={controlada.onTamano}
          opciones={controlada.opciones}
          etiqueta={controlada.etiqueta}
        />
      )}
      {paginacion && !controlada && !cargando && filtradas.length > 0 && (
        <Pagination
          pagina={pagina.pageIndex}
          tamano={pagina.pageSize}
          total={filtradas.length}
          onPagina={(indice) => setPagina((actual) => ({ ...actual, pageIndex: indice }))}
          onTamano={(tamano) => setPagina({ pageIndex: 0, pageSize: tamano })}
          opciones={paginacion.opciones}
          etiqueta={paginacion.etiqueta}
        />
      )}
    </div>
  );
}
