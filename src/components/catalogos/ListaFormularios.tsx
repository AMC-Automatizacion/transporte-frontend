/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: ListaFormularios.tsx
 * Responsabilidad: La columna izquierda del nivel «Por formulario»: los formularios con su número en
 *   su color y el resumen de sus catálogos; el activo resaltado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-catalogos-dos-niveles.md` §2. Reemplaza a
 * `SelectorFormularioCabecera`. Cada formulario es un botón con `aria-current`; el resumen llega de
 * `useResumenFormularios` (D1 = A) y, mientras carga, no se muestra.
 *
 * AJUSTES v2 (2026-12-01, `PLAN-catalogos-ajustes-v2.md`): el nombre en tipo título (`nombreEnTitulo`),
 * en dos líneas como mucho con «…» y el nombre completo en el `title`; el resumen en una línea.
 */

import type { FC } from "react";

import CuadroFormulario from "../formularios/CuadroFormulario.tsx";
import type { Formulario } from "../../interfaces/Formulario.ts";
import { nombreEnTitulo } from "../../utils/texto.util.ts";

type ListaFormulariosProps = {
  formularios: Formulario[];
  seleccionado: string;
  resumenes: Readonly<Record<string, string>>;
  onSeleccionar: (codigo: string) => void;
  deshabilitado?: boolean;
};

const ListaFormularios: FC<ListaFormulariosProps> = ({
  formularios,
  seleccionado,
  resumenes,
  onSeleccionar,
  deshabilitado = false,
}) => (
  <nav className="ds-catalogo-formularios" aria-label="Formularios">
    <p className="ds-catalogo-rotulo">FORMULARIOS</p>
    <ul className="flex flex-col gap-1">
      {formularios.map((formulario) => {
        const activo = formulario.codigo === seleccionado;
        return (
          <li key={formulario.codigo}>
            <button
              type="button"
              className="ds-catalogo-formulario"
              aria-current={activo ? "true" : undefined}
              data-formulario={formulario.codigo}
              disabled={deshabilitado}
              onClick={() => onSeleccionar(formulario.codigo)}
            >
              <CuadroFormulario numero={formulario.numero} colorFondo={formulario.colorFondo} />
              <span className="flex min-w-0 flex-col text-left">
                <span className="ds-catalogo-formulario-nombre" title={nombreEnTitulo(formulario.nombre)}>
                  {nombreEnTitulo(formulario.nombre)}
                </span>
                {resumenes[formulario.codigo] && (
                  <span className="break-words text-xs text-app-muted" title={resumenes[formulario.codigo]} data-resumen-formulario>
                    {resumenes[formulario.codigo]}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);

export default ListaFormularios;
