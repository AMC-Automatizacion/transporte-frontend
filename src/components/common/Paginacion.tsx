/**
 * Módulo: Común
 * Feature: Paginación reutilizable para listas/bandejas
 * Archivo: Paginacion.tsx
 * Responsabilidad: Controles de paginación en cliente (info "X–Y de Z", anterior/siguiente,
 *                  tamaño de página) para bandejas con muchos registros. Ver skill `tablas-amc`.
 * Desarrollador: David
 * Fecha: 2026-07-28
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * MODO NUMERADO (2026-10-15, «Flota y garajes»). Con `numerada`: «Filas por página», «‹ Anterior»,
 * las páginas con elipsis (`rangoPaginas`: 1 … 4 5 6 … 12) y «Siguiente ›». Con
 * `ocultarSiUnaPagina`, si todo cabe en una página solo queda el texto «Mostrando…», y sin
 * registros no se pinta nada (la tabla ya dice que está vacía). Las dos llegan apagadas: Personal,
 * Registro y Mis operativos conservan su paginador de siempre.
 *
 * TAMAÑO DEL MODO NUMERADO (2026-10-15): botones y selector de 32 px (`btn-sm` / `select-sm`),
 * texto de 13 px, números de al menos 32 px de ancho y 4 px entre botones (`flex gap-1`, ya no
 * `join`). La página actual va rellena (`btn-primary`, y `aria-current`); los botones apagados,
 * en `text-app-disabled`. El modo de siempre no cambia.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useId, type FC } from "react";

import { rangoPaginas } from "../../utils/listadoOperativos.util.ts";

interface PaginacionProps {
  page: number;                 // página actual (0-based)
  pageSize: number;
  total: number;                // total de registros (ya filtrados)
  onPage: (p: number) => void;
  onPageSize?: (n: number) => void;
  opciones?: number[];          // opciones de tamaño de página
  etiqueta?: string;            // "expedientes", "documentos"… (para el texto)
  /** Páginas numeradas con elipsis y «Anterior» / «Siguiente». */
  numerada?: boolean;
  /** Con una sola página, solo el texto; sin registros, nada. */
  ocultarSiUnaPagina?: boolean;
}

/** 13 px: el texto del modo numerado. */
const TEXTO_13 = "text-[0.8125rem]";
const BOTON_NUMERADO = `btn btn-sm min-w-8 ${TEXTO_13} disabled:text-app-disabled`;

const Paginacion: FC<PaginacionProps> = ({
  page, pageSize, total, onPage, onPageSize, opciones = [10, 25, 50], etiqueta = "registros",
  numerada = false, ocultarSiUnaPagina = false,
}) => {
  const idTamano = useId();
  const totalPaginas = Math.max(1, Math.ceil(total / pageSize));
  const desde = total === 0 ? 0 : page * pageSize + 1;
  const hasta = Math.min(total, (page + 1) * pageSize);

  if (ocultarSiUnaPagina && total === 0) return null;
  const conControles = !(ocultarSiUnaPagina && totalPaginas <= 1);

  const texto = (
    <span className={`min-w-0 text-app-muted ${numerada ? TEXTO_13 : "text-xs"}`}>
      Mostrando <b>{desde}–{hasta}</b> de <b>{total}</b>{etiqueta ? ` ${etiqueta}` : ""}
    </span>
  );

  if (numerada) {
    return (
      <nav
        aria-label="Paginación"
        className="mt-3 flex flex-col flex-wrap items-center justify-between gap-2 px-2 sm:flex-row"
      >
        {texto}
        {conControles && (
          <div className="flex max-w-full flex-wrap items-center justify-end gap-3">
            {onPageSize && (
              <span className="flex items-center gap-2">
                <label htmlFor={idTamano} className={`${TEXTO_13} text-app-muted`}>
                  Filas por página
                </label>
                <select
                  id={idTamano}
                  className={`select select-bordered select-sm w-auto ${TEXTO_13}`}
                  value={pageSize}
                  onChange={(e) => { onPageSize(Number(e.target.value)); onPage(0); }}
                >
                  {opciones.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </span>
            )}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                className={BOTON_NUMERADO}
                onClick={() => onPage(page - 1)}
                disabled={page <= 0}
              >
                ‹ Anterior
              </button>
              {rangoPaginas(page + 1, totalPaginas).map((casilla, indice) =>
                casilla === "…" ? (
                  <span
                    key={`elipsis-${indice}`}
                    className={`${BOTON_NUMERADO} btn-ghost pointer-events-none`}
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={casilla}
                    type="button"
                    className={`${BOTON_NUMERADO} ${casilla === page + 1 ? "btn-primary" : ""}`}
                    aria-label={`Página ${casilla}`}
                    aria-current={casilla === page + 1 ? "page" : undefined}
                    onClick={() => onPage(casilla - 1)}
                  >
                    {casilla}
                  </button>
                ),
              )}
              <button
                type="button"
                className={BOTON_NUMERADO}
                onClick={() => onPage(page + 1)}
                disabled={page >= totalPaginas - 1}
              >
                Siguiente ›
              </button>
            </div>
          </div>
        )}
      </nav>
    );
  }

  return (
    <div className="mt-3 flex flex-col flex-wrap items-center justify-between gap-2 px-2 sm:flex-row">
      {texto}
      {conControles && (
        <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
          {onPageSize && (
            <select className="select select-bordered select-xs" value={pageSize}
              onChange={(e) => { onPageSize(Number(e.target.value)); onPage(0); }}
              aria-label="Registros por página">
              {opciones.map((n) => <option key={n} value={n}>{n} / pág.</option>)}
            </select>
          )}
          <div className="join">
            <button type="button" className="join-item btn btn-xs" onClick={() => onPage(0)} disabled={page <= 0}>«</button>
            <button type="button" className="join-item btn btn-xs" onClick={() => onPage(page - 1)} disabled={page <= 0}>‹</button>
            <span className="join-item btn btn-xs pointer-events-none">Pág. {page + 1} / {totalPaginas}</span>
            <button type="button" className="join-item btn btn-xs" onClick={() => onPage(page + 1)} disabled={page >= totalPaginas - 1}>›</button>
            <button type="button" className="join-item btn btn-xs" onClick={() => onPage(totalPaginas - 1)} disabled={page >= totalPaginas - 1}>»</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Paginacion;
