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
 *
 * DOS NIVELES (2026-12-01, plan `PLAN-catalogos-dos-niveles.md` §6, §8 y §9): columna «Uso» («N
 * operativos» o «Sin uso») y las acciones en una fila (`AccionesCatalogo`). La usan también los
 * puntos de una zonal (`ZonalesYPuntos`).
 */

import type { ReactNode } from "react";

import EmptyState from "../ui/EmptyState.tsx";
import Pagination from "../ui/Pagination.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import { TableShell } from "../ui/Table.tsx";
import { usePaginaLocal } from "../../hooks/usePaginaLocal.ts";
import type { DatosDeAdministracion } from "../../interfaces/Formulario.ts";
import { estaActivo, motivoParaNoEliminar, textoUsoCatalogo } from "../../utils/catalogos.util.ts";
import AccionesCatalogo from "./AccionesCatalogo.tsx";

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
  /** Lo que se cuenta en la paginación: «Mostrando X de Y puntos». */
  etiquetaPaginacion?: string;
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
  etiquetaPaginacion,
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
            <th scope="col">Uso</th>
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
                <td className={fila.usos ? "whitespace-nowrap" : "whitespace-nowrap text-app-muted"} data-uso>
                  {textoUsoCatalogo(fila.usos)}
                </td>
                <td>
                  <StatusBadge estado={activo ? "Activo" : "Inactivo"} />
                </td>
                <td className="ds-sin-salto">
                  <AccionesCatalogo
                    nombre={nombre}
                    activo={activo}
                    procesando={procesando}
                    motivoNoEliminar={motivoParaNoEliminar(fila)}
                    onEditar={() => onEditar(fila)}
                    onDesactivar={() => onDesactivar(fila)}
                    onActivar={() => onActivar(fila)}
                    onEliminar={() => onEliminar(fila)}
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
        etiqueta={etiquetaPaginacion ?? etiqueta.toLowerCase()}
        ocultarSinRegistros
      />
    </div>
  );
};

export default TablaValoresCatalogo;
