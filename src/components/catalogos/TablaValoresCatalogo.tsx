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
 * texto y nombre en gris si está desactivado.
 *
 * ESTÁNDAR DE BOTONES (2026-10-15): [✎ Editar] [⊘ Desactivar | ↺ Reactivar] [🗑 Eliminar], con
 * texto y sin «⋮» desde el 2026-10-24. «Eliminar» va visible al final, apagado con el motivo del
 * servidor (o «Ya se usó en un cuadro: solo se puede desactivar») en su tooltip. Pagina de a 10 en
 * el navegador: vuelve a la primera cuando cambia el número de filas (búsqueda o filtro) y salta a
 * la de la fila resaltada. La búsqueda y el filtro los hace la página: aquí llegan las filas ya
 * filtradas.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/TableShell` con `ui/RowActions`, `ui/StatusBadge`,
 * `ui/EmptyState` y `ui/Pagination`. Va en `TableShell` y no en `ui/Table` porque la página salta a
 * la página de la fila recién guardada (`usePaginaLocal`), y la paginación interna de `Table` no
 * lo ofrece.
 */

import type { ReactNode } from "react";

import EmptyState from "../ui/EmptyState.tsx";
import Pagination from "../ui/Pagination.tsx";
import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import { TableShell } from "../ui/Table.tsx";
import { usePaginaLocal } from "../../hooks/usePaginaLocal.ts";
import type { DatosDeAdministracion } from "../../interfaces/Formulario.ts";
import { estaActivo, MOTIVO_NO_ELIMINAR } from "../../utils/catalogos.util.ts";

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
  const pagina = usePaginaLocal(filas, resaltadoId, (fila) => fila.id);

  if (filas.length === 0) return <EmptyState titulo={mensajeVacio} />;

  return (
    <div className="flex flex-col gap-2.5">
      <TableShell etiqueta={etiqueta}>
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna.titulo} scope="col">
                {columna.titulo}
              </th>
            ))}
            <th scope="col">Estado</th>
            <th scope="col" className="text-right">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {pagina.filas.map((fila) => {
            const activo = estaActivo(fila);
            const resaltada = fila.id === resaltadoId;
            const nombre = nombreDe(fila);
            return (
              <tr
                key={fila.id}
                data-resaltado={resaltada || undefined}
                className={resaltada ? "bg-exito-fondo" : undefined}
              >
                {columnas.map((columna) => (
                  <td
                    key={columna.titulo}
                    className={[columna.fuerte ? "font-semibold" : "", activo ? "" : "text-app-muted"]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {columna.valor(fila)}
                  </td>
                ))}
                <td>
                  <StatusBadge estado={activo ? "Activo" : "Inactivo"} />
                </td>
                <td className="ds-sin-salto">
                  <RowActions
                    procesando={procesando}
                    acciones={[
                      {
                        icono: "editar",
                        etiqueta: "Editar",
                        nombreAccesible: `Editar ${nombre}`,
                        onClick: () => onEditar(fila),
                      },
                      activo
                        ? {
                            icono: "desactivar",
                            etiqueta: "Desactivar",
                            nombreAccesible: `Desactivar ${nombre}`,
                            tono: "peligro",
                            onClick: () => onDesactivar(fila),
                          }
                        : {
                            icono: "activar",
                            etiqueta: "Reactivar",
                            nombreAccesible: `Reactivar ${nombre}`,
                            tono: "exito",
                            onClick: () => onActivar(fila),
                          },
                      {
                        icono: "eliminar",
                        etiqueta: "Eliminar",
                        nombreAccesible: `Eliminar ${nombre}`,
                        peligro: true,
                        motivo:
                          fila.puedeEliminar === false
                            ? (fila.motivoNoEliminar ?? MOTIVO_NO_ELIMINAR)
                            : null,
                        onClick: () => onEliminar(fila),
                      },
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </TableShell>
      <Pagination
        pagina={pagina.pagina}
        tamano={pagina.tamano}
        total={pagina.total}
        onPagina={pagina.irA}
        onTamano={pagina.cambiarTamano}
        etiqueta={etiqueta.toLowerCase()}
        ocultarSinRegistros
      />
    </div>
  );
};

export default TablaValoresCatalogo;
