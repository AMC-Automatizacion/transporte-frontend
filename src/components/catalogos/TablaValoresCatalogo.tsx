/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: TablaValoresCatalogo.tsx
 * Responsabilidad: La tabla de tipos de control o de instituciones de una pestaña de P-08.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-12
 *
 * EL MISMO ESTILO QUE LA TABLA DE PUNTOS (rediseño del 2026-10-12): estado en distintivo con
 * texto, nombre en gris si está desactivado, y Editar · Desactivar/Activar · Eliminar en la fila.
 * «Eliminar» se apaga con el motivo del servidor (`BotonEliminarCatalogo`). La búsqueda y el
 * filtro los hace la página: aquí llegan las filas ya filtradas. La antigua `TablaCatalogo` se
 * retiró el 2026-10-13, cuando «Formularios del cuadro» pasó a su propia `TablaFormularios`.
 */

import type { ReactNode } from "react";

import BotonEliminarCatalogo from "./BotonEliminarCatalogo.tsx";
import type { DatosDeAdministracion } from "../../interfaces/Formulario.ts";
import { estaActivo } from "../../utils/catalogos.util.ts";

type Fila = DatosDeAdministracion & { id: number; activo?: boolean };

export type ColumnaValor<T> = {
  titulo: string;
  valor: (fila: T) => ReactNode;
  /** La columna principal va en negrita. */
  fuerte?: boolean;
};

type TablaValoresCatalogoProps<T extends Fila> = {
  etiqueta: string;
  filas: T[];
  columnas: ColumnaValor<T>[];
  nombreDe: (fila: T) => string;
  mensajeVacio: string;
  resaltadoId: number | null;
  procesando: boolean;
  onEditar: (fila: T) => void;
  onDesactivar: (fila: T) => void;
  onActivar: (fila: T) => void;
  onEliminar: (fila: T) => void;
};

const TablaValoresCatalogo = <T extends Fila>({
  etiqueta,
  filas,
  columnas,
  nombreDe,
  mensajeVacio,
  resaltadoId,
  procesando,
  onEditar,
  onDesactivar,
  onActivar,
  onEliminar,
}: TablaValoresCatalogoProps<T>) => {
  if (filas.length === 0) {
    return <p className="text-app-muted px-2 py-6 text-center text-sm">{mensajeVacio}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table
        className="app-data-table table table-sm"
        aria-label={etiqueta}
      >
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna.titulo}
                scope="col"
              >
                {columna.titulo}
              </th>
            ))}
            <th scope="col">Estado</th>
            <th scope="col">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => {
            const activo = estaActivo(fila);
            const resaltada = fila.id === resaltadoId;
            const nombre = nombreDe(fila);
            return (
              <tr
                key={fila.id}
                data-resaltado={resaltada || undefined}
                className={`transition-colors ${resaltada ? "bg-success/10" : ""}`}
              >
                {columnas.map((columna) => (
                  <td
                    key={columna.titulo}
                    className={`${columna.fuerte ? "font-semibold" : ""} ${activo ? "" : "text-app-muted"}`}
                  >
                    {columna.valor(fila)}
                  </td>
                ))}
                <td>
                  <span
                    className={`badge badge-outline badge-sm ${activo ? "badge-success" : ""}`}
                  >
                    {activo ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td>
                  <div className="flex flex-wrap justify-end gap-1">
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      disabled={procesando}
                      onClick={() => onEditar(fila)}
                    >
                      Editar
                    </button>
                    {activo ? (
                      <button
                        type="button"
                        className="btn btn-outline btn-warning btn-xs"
                        disabled={procesando}
                        onClick={() => onDesactivar(fila)}
                      >
                        Desactivar
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline btn-success btn-xs"
                        disabled={procesando}
                        onClick={() => onActivar(fila)}
                      >
                        Activar
                      </button>
                    )}
                    <BotonEliminarCatalogo
                      puede={fila.puedeEliminar !== false}
                      motivo={fila.motivoNoEliminar}
                      procesando={procesando}
                      nombre={nombre}
                      onEliminar={() => onEliminar(fila)}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default TablaValoresCatalogo;
