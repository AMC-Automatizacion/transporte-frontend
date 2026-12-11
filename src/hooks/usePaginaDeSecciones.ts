/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día y Matriz Consolidada · Design System v4
 * Archivo: usePaginaDeSecciones.ts
 * Responsabilidad: La página que se ve de una tabla por formularios y las props de su `Pagination`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * La página vuelve a la 1 cuando cambia la `clave` (fecha, filtros): «Ver» de una alerta filtra y
 * su primera fila queda a la vista. Releer la jornada tras una edición NO la cambia (la clave es la
 * misma); si la página ya no existe, se ve la última.
 */

import { useMemo, useState } from "react";

import {
  FILAS_POR_PAGINA,
  filasPaginables,
  paginasDeSecciones,
} from "../utils/paginarSecciones.util.ts";

type FilaPaginable = { id: number; grupoRegistro?: string; esLote?: boolean };

export const usePaginaDeSecciones = <F extends FilaPaginable, S extends { codigo: string; filas: F[] }>(
  secciones: readonly S[],
  clave: string,
) => {
  const [tamano, setTamano] = useState(FILAS_POR_PAGINA);
  const [estado, setEstado] = useState({ pagina: 0, clave });
  if (estado.clave !== clave) setEstado({ pagina: 0, clave });

  const paginas = useMemo(() => paginasDeSecciones<F, S>(secciones, tamano), [secciones, tamano]);
  const pagina = Math.min(estado.clave === clave ? estado.pagina : 0, paginas.length - 1);

  return {
    visibles: paginas[pagina] ?? [],
    paginacion: {
      pagina,
      tamano,
      total: filasPaginables(secciones),
      largos: paginas.map((secs) => filasPaginables(secs)),
      onPagina: (nueva: number) => setEstado({ pagina: nueva, clave }),
      onTamano: setTamano,
      etiqueta: "filas",
    },
  };
};
