/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de formularios
 * Archivo: TablaFormularios.tsx
 * Responsabilidad: La tabla de «Formularios del cuadro»: identidad, dueño, áreas, comportamiento,
 *                  transporte por defecto, estado y acciones de cada formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `TablaCatalogo` en esta pantalla (rediseño del 2026-10-13). Las filas llegan ya
 * filtradas y paginadas por la página (búsqueda, Vigentes | Inactivos | Todos y la página de
 * `usePaginaLocal`); aquí solo se pintan.
 *
 * Las ÁREAS se leen, no se editan: una sola por su nombre, varias como «N áreas» con la lista en el
 * `title`, y ninguna como «⚠ Sin áreas» en ámbar, porque el registro no ofrecerá personal hasta
 * configurarlas.
 *
 * DESIGN SYSTEM (2026-11-26, entrega 3d): `ui/Table` con sus columnas de TanStack, el vacío con
 * `EmptyState` (dentro de `Table`), el estado con `StatusBadge` («Vigente» / «Inactivo»), las
 * etiquetas con `Badge` y las acciones con `RowActions`: [✎ Editar] [⊘ Desactivar | ↺ Reactivar].
 * Sin fila de filtros por columna: la lista es corta y ya tiene buscador y filtro de estado, y los
 * filtros de `Table` solo verían la página actual. La fila recién guardada se resalta con el fondo
 * tenue de éxito durante `MS_RESALTADO`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ColumnDef } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, type FC } from "react";

import CuadroFormulario from "./CuadroFormulario.tsx";
import Badge from "../ui/Badge.tsx";
import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import type { FormularioAdmin } from "../../interfaces/Formulario.ts";
import { etiquetasComportamiento } from "../../utils/formularioAdmin.util.ts";
import { NOMBRE_AREA, NOMBRE_DIRECCION } from "../../utils/personal.util.ts";
import { nombreTipoTransporte } from "../../utils/tipoTransporte.util.ts";
import {
  describirIdOperativo,
  ejemplosDeId,
  esTipoElegible,
} from "../../utils/tipoOperativo.util.ts";

type TablaFormulariosProps = {
  filas: FormularioAdmin[];
  procesando: boolean;
  /** El código de la fila recién guardada (se resalta durante `MS_RESALTADO`). */
  resaltado: string | null;
  mensajeVacio: string;
  onEditar: (fila: FormularioAdmin) => void;
  onDesactivar: (fila: FormularioAdmin) => void;
  onReactivar: (fila: FormularioAdmin) => void;
};

/**
 * La celda «Id Operativo» (2026-11-18): «Prefijo fijo: OCF» o «Tipo elegible: OC / IC», con un Id de
 * ejemplo por prefijo. Los cambios aplican a los operativos nuevos.
 */
const CeldaIdOperativo: FC<{ fila: FormularioAdmin }> = ({ fila }) => (
  <div className="flex flex-col items-start gap-1">
    <Badge variante={esTipoElegible(fila.idOperativo) ? "info" : "ghost"}>
      {describirIdOperativo(fila)}
    </Badge>
    {ejemplosDeId(fila).map((ejemplo) => (
      <span
        key={ejemplo}
        className="app-id text-xs"
      >
        {ejemplo}
      </span>
    ))}
  </div>
);

/** La celda de áreas: nombre, «N áreas» con la lista, o el aviso de que no tiene ninguna. */
const CeldaAreas: FC<{ fila: FormularioAdmin }> = ({ fila }) => {
  if (fila.areas.length === 0) return <Badge variante="warning">⚠ Sin áreas</Badge>;
  if (fila.areas.length === 1) return <>{NOMBRE_AREA[fila.areas[0]]}</>;
  const lista = fila.areas.map((area) => NOMBRE_AREA[area]).join(", ");
  return (
    <span title={lista}>
      {fila.areas.length} áreas
      <span className="sr-only">: {lista}</span>
    </span>
  );
};

const TablaFormularios: FC<TablaFormulariosProps> = ({
  filas,
  procesando,
  resaltado,
  mensajeVacio,
  onEditar,
  onDesactivar,
  onReactivar,
}) => {
  /*
   * Las columnas deben ser ESTABLES: `flexRender` trata cada `cell` como un componente, y una función
   * nueva en cada pintado remontaría la celda (el foco no volvería a «Editar» al cerrar el cajón).
   * Por eso las acciones se leen de una referencia y no entran en las dependencias.
   */
  const acciones = useRef({ onEditar, onDesactivar, onReactivar });
  useEffect(() => {
    acciones.current = { onEditar, onDesactivar, onReactivar };
  }, [onEditar, onDesactivar, onReactivar]);

  const columnas = useMemo<ColumnDef<FormularioAdmin>[]>(
    () => [
      {
        id: "formulario",
        header: "Formulario",
        cell: ({ row: { original: fila } }) => (
          <div className="flex items-center gap-3">
            <CuadroFormulario
              numero={fila.numero}
              colorFondo={fila.colorFondo}
            />
            <div className="flex min-w-0 flex-col">
              <span className={`font-semibold ${fila.activo ? "text-app-strong" : "text-app-muted"}`}>
                <span className="sr-only">{fila.numero}. </span>
                {fila.nombre}
              </span>
              <span className="app-id text-xs">
                {fila.codigo}
                {fila.prefijoMostrado ? ` · prefijo ${fila.prefijoMostrado}` : ""}
              </span>
            </div>
          </div>
        ),
      },
      {
        id: "dueno",
        header: "Dueño",
        cell: ({ row: { original: fila } }) => NOMBRE_DIRECCION[fila.rolDueno],
      },
      {
        id: "idOperativo",
        header: "Id Operativo",
        cell: ({ row: { original: fila } }) => <CeldaIdOperativo fila={fila} />,
      },
      {
        id: "areas",
        header: "Áreas de personal",
        cell: ({ row: { original: fila } }) => <CeldaAreas fila={fila} />,
      },
      {
        id: "comportamiento",
        header: "Comportamiento",
        meta: { claseCelda: "min-w-48 whitespace-normal" },
        cell: ({ row: { original: fila } }) => (
          <div className="flex flex-wrap gap-1">
            {etiquetasComportamiento(fila).map((etiqueta) => (
              <Badge
                key={etiqueta}
                variante="outline"
              >
                {etiqueta}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: "transporte",
        header: "Transporte por defecto",
        cell: ({ row: { original: fila } }) =>
          fila.tipoTransportePorDefecto ? nombreTipoTransporte(fila.tipoTransportePorDefecto) : "—",
      },
      {
        id: "estado",
        header: "Estado",
        cell: ({ row: { original: fila } }) => (
          <StatusBadge estado={fila.activo ? "Vigente" : "Inactivo"} />
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCabecera: "text-right", claseCelda: "w-px" },
        cell: ({ row: { original: fila } }) => {
          const nombre = `${fila.numero}. ${fila.nombre}`;
          return (
            <RowActions
              className="justify-end"
              procesando={procesando}
              acciones={[
                {
                  icono: "editar",
                  etiqueta: "Editar",
                  nombreAccesible: `Editar ${nombre}`,
                  onClick: () => acciones.current.onEditar(fila),
                },
                fila.activo
                  ? {
                      icono: "desactivar",
                      etiqueta: "Desactivar",
                      nombreAccesible: `Desactivar ${nombre}`,
                      tono: "peligro",
                      onClick: () => acciones.current.onDesactivar(fila),
                    }
                  : {
                      icono: "activar",
                      etiqueta: "Reactivar",
                      nombreAccesible: `Reactivar ${nombre}`,
                      tono: "exito",
                      onClick: () => acciones.current.onReactivar(fila),
                    },
              ]}
            />
          );
        },
      },
    ],
    [procesando],
  );

  return (
    <Table
      etiqueta="Formularios del cuadro"
      columnas={columnas}
      datos={filas}
      idFila={(fila) => fila.codigo}
      vacio={{ titulo: mensajeVacio }}
      claseFila={(fila) => (fila.codigo === resaltado ? "bg-exito-fondo" : undefined)}
    />
  );
};

export default TablaFormularios;
