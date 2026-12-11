/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: Pagination.tsx
 * Responsabilidad: El paginador único de las tablas (D4): «Mostrando X–Y de Z» a la izquierda y, a
 *                  la derecha, « ‹ › » en un `join` de `btn-soft`, «Página [n] de N» y el tamaño.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Reemplaza al paginador numerado de `common/Paginacion` (que queda como adaptador de este).
 *   · Ajustes del 2026-11-27 (plan `PLAN-ajustes-design-system.md`): siempre completo, aunque haya
 *     una sola página; entonces « ‹ › » quedan deshabilitados. El tamaño sale con `onTamano` y
 *     registros; `sinTamano` lo quita (la lista de 3 filas del alta de personal).
 *   · Sin registros dice «Sin resultados»; `ocultarSinRegistros` no pinta nada (lo que hacía el
 *     paginador anterior, para las tablas que ya dicen que están vacías).
 *   · La página se escribe: el valor se aplica en cuanto es válido; si no, al salir vuelve al actual.
 */

import { useId, useState, type FC } from "react";

import Button from "./Button.tsx";

export type PaginationProps = {
  /** Página actual, desde 0. */
  pagina: number;
  tamano: number;
  /** Total de registros (ya filtrados). */
  total: number;
  onPagina: (pagina: number) => void;
  onTamano?: (tamano: number) => void;
  /** Tamaños de página. */
  opciones?: number[];
  /** Sin selector de tamaño. */
  sinTamano?: boolean;
  /** Nombre de la navegación cuando hay más de una paginación en la pantalla (por omisión «Paginación»). */
  etiquetaNavegacion?: string;
  /** Lo que se cuenta: «registros», «funcionarios»… */
  etiqueta?: string;
  /** Sin registros no pinta nada (en lugar de «Sin resultados»). */
  ocultarSinRegistros?: boolean;
  /**
   * Páginas de largo desigual: cuántos registros lleva cada una (la Jornada y la Matriz no parten
   * un registro agrupado, `utils/paginarSecciones.util.ts`). Manda sobre `tamano` para contar.
   */
  largos?: readonly number[];
};

const OPCIONES_TAMANO = [10, 25, 50];

const Pagination: FC<PaginationProps> = ({
  pagina,
  tamano,
  total,
  onPagina,
  onTamano,
  opciones = OPCIONES_TAMANO,
  sinTamano = false,
  etiqueta = "registros",
  etiquetaNavegacion = "Paginación",
  ocultarSinRegistros = false,
  largos,
}) => {
  const idPagina = useId();
  const totalPaginas = largos ? Math.max(1, largos.length) : Math.max(1, Math.ceil(total / tamano));
  const antes = largos ? largos.slice(0, pagina).reduce((suma, largo) => suma + largo, 0) : pagina * tamano;
  const desde = total === 0 ? 0 : antes + 1;
  const hasta = Math.min(total, antes + (largos ? (largos[pagina] ?? 0) : tamano));

  // Lo que se escribe en «Página»: se reinicia cuando la página cambia desde fuera.
  const [borrador, setBorrador] = useState({
    texto: String(pagina + 1),
    pagina,
  });
  if (borrador.pagina !== pagina) setBorrador({ texto: String(pagina + 1), pagina });

  if (total === 0 && ocultarSinRegistros) return null;

  const conTamano = Boolean(onTamano) && !sinTamano && total > 0;
  const enPrimera = pagina <= 0;
  const enUltima = pagina >= totalPaginas - 1;

  const escribir = (texto: string) => {
    setBorrador({ texto, pagina });
    const numero = Number(texto);
    if (Number.isInteger(numero) && numero >= 1 && numero <= totalPaginas && numero - 1 !== pagina) {
      onPagina(numero - 1);
    }
  };

  const botones: {
    texto: string;
    etiqueta: string;
    destino: number;
    apagado: boolean;
  }[] = [
    { texto: "«", etiqueta: "Primera página", destino: 0, apagado: enPrimera },
    {
      texto: "‹",
      etiqueta: "Página anterior",
      destino: pagina - 1,
      apagado: enPrimera,
    },
    {
      texto: "›",
      etiqueta: "Página siguiente",
      destino: pagina + 1,
      apagado: enUltima,
    },
    {
      texto: "»",
      etiqueta: "Última página",
      destino: totalPaginas - 1,
      apagado: enUltima,
    },
  ];

  return (
    <nav aria-label={etiquetaNavegacion} className="ds-paginacion">
      <span className="min-w-0">
        {total === 0 ? (
          "Sin resultados"
        ) : (
          <>
            Mostrando{" "}
            <b>
              {desde}–{hasta}
            </b>{" "}
            de <b>{total}</b>
            {etiqueta ? ` ${etiqueta}` : ""}
          </>
        )}
      </span>
      <div className="ds-paginacion-controles">
        <div className="join">
          {botones.map((boton) => (
            <Button
              key={boton.etiqueta}
              variante="soft"
              className="join-item"
              aria-label={boton.etiqueta}
              deshabilitado={boton.apagado}
              onClick={() => onPagina(boton.destino)}
            >
              <span aria-hidden="true">{boton.texto}</span>
            </Button>
          ))}
        </div>
        <span className="flex items-center gap-2">
          <label htmlFor={idPagina}>Página</label>
          <input
            id={idPagina}
            type="number"
            inputMode="numeric"
            min={1}
            max={totalPaginas}
            className="ds-paginacion-campo ds-paginacion-pagina"
            value={borrador.texto}
            onChange={(evento) => escribir(evento.target.value)}
            onBlur={() => setBorrador({ texto: String(pagina + 1), pagina })}
          />
          <span>
            de <b>{totalPaginas}</b>
          </span>
        </span>
        {conTamano && onTamano && (
          <select
            aria-label="Filas por página"
            className="ds-paginacion-campo"
            value={tamano}
            onChange={(evento) => {
              onTamano(Number(evento.target.value));
              onPagina(0);
            }}
          >
            {opciones.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        )}
      </div>
    </nav>
  );
};

export default Pagination;
