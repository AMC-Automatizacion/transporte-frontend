/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: AcordeonZonales.tsx
 * Responsabilidad: Las zonales en acordeón, cada una con los puntos de encuentro del formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-12
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SUSTITUYE A `PanelPuntosEncuentro` (rediseño de P-08, 2026-10-12).
 *
 * CADA ZONAL DICE LO QUE TIENE SIN ABRIRSE: «X de N puntos activos» (de ESTE formulario) y la
 * marca «Inactiva». Sin ningún punto en el formulario lleva un texto gris discreto («Sin puntos en
 * este formulario»): es lo normal en muchas y no es una alarma. El aviso ámbar «Todos sus puntos
 * están inactivos: no aparecerá en el registro» queda para la que TENÍA puntos y todos quedaron
 * desactivados (ajustes del 2026-10-13). Qué zonales llegan aquí —todas o solo las que tienen
 * puntos— lo decide el interruptor de la página.
 *
 * ACORDEÓN DE BOTONES, NO `<details>`. La cabecera lleva acciones (+ Punto, Desactivar…) y un botón
 * dentro de `<summary>` también abre y cierra. Por eso el disparador es un botón con
 * `aria-expanded` que gobierna una región, y las acciones van al lado, no dentro. QUÉ ZONALES
 * ESTÁN ABIERTAS lo guarda la página (para «Expandir/Contraer todo», la búsqueda que abre y para
 * recordarlo al cambiar de pestaña); aquí solo se pinta.
 *
 * «ELIMINAR» SE OFRECE APAGADO CUANDO NO PROCEDE, CON EL MOTIVO. El veredicto (`puedeEliminar`,
 * `motivoNoEliminar`) llega del servidor con la lista: es la misma política que su `DELETE`. Se
 * apaga con `aria-disabled` y no con `disabled`, para que el `title` con el motivo se vea al pasar
 * el cursor y el lector de pantalla lo anuncie (regla 6).
 *
 * TODAS LAS ZONALES SE ADMINISTRAN IGUAL, DMQ INCLUIDO (2026-10-13): «+ Punto» y ⋮
 * (Desactivar/Activar, Eliminar), con `AccionesFila` (estándar de botones, 2026-10-15). Los
 * puntos: [✎ Editar] [⊘ Desactivar | ↺ Activar] [⋮ 🗑 Eliminar]. La regla «tiene puntos o ya se usó» solo APAGA «Eliminar», con el
 * motivo del servidor; no oculta nada. Sin candados ni marcas de «zonal del sistema».
 *
 * LAS ZONALES Y LOS PUNTOS SON DEL FORMULARIO (2026-10-13): nada se comparte entre formularios, así
 * que la tabla de puntos ya no lleva la columna «Formularios».
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ACCIONES CON TEXTO Y SIN «⋮» (2026-10-24): la zonal lleva [+ Punto] [⊘ Desactivar | ↺ Reactivar]
 * [🗑 Eliminar], todo visible; «Eliminar» apagado con el motivo del servidor. La acción propia se
 * rotula «Punto» (el icono ya es el «+»; antes se leía «+ + Punto»).
 *
 * EL NOMBRE ES EL DEL MAESTRO (2026-11-05): la cabecera muestra el nombre y el sector de la zona
 * en «Zonas de la ciudad». La zonal ya no se edita aquí: el nombre se cambia en esa pantalla y se
 * ve en todos los formularios; en este, solo se activa o desactiva.
 * Se retiró el distintivo «X de N puntos activos» (era solo una cuenta); los avisos siguen.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): las acciones son `ui/RowActions` (las de la zonal con
 * texto; las del punto cuadradas con su tooltip y «Eliminar» visible en soft de error, ya sin «⋮»),
 * los estados `ui/StatusBadge`, el aviso de puntos inactivos un `ui/Badge`, la tabla de puntos
 * `ui/TableShell` y los vacíos `ui/EmptyState`.
 */

import { useMemo, type FC } from "react";

import Iconos from "../common/Iconos.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import EmptyState from "../ui/EmptyState.tsx";
import RowActions from "../ui/RowActions.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import { TableShell } from "../ui/Table.tsx";
import type {
  PuntoEncuentro,
  ZonalAdmin,
} from "../../interfaces/Formulario.ts";
import {
  clave,
  estaActivo,
  MOTIVO_NO_ELIMINAR,
  pasaEstado,
  resumenZonal,
  type FiltroEstado,
} from "../../utils/catalogos.util.ts";
import { nombreSector } from "../../utils/zonaCiudad.util.ts";

/** Id del grupo de puntos cuya zonal no está en el catálogo (no debería ocurrir; se muestra). */
const SIN_ZONAL = -1;

export type Resaltado = { tipo: "zonal" | "punto"; id: number } | null;

type AcordeonZonalesProps = {
  zonales: ZonalAdmin[];
  /** Los puntos del FORMULARIO elegido, vigentes y desactivados. */
  puntos: PuntoEncuentro[];
  busqueda: string;
  filtro: FiltroEstado;
  abiertas: Set<number>;
  onAlternar: (zonalId: number) => void;
  resaltado: Resaltado;
  procesando: boolean;
  onAgregarPunto: (zonalId: number) => void;
  onDesactivarZonal: (zonal: ZonalAdmin) => void;
  onActivarZonal: (zonal: ZonalAdmin) => void;
  onEliminarZonal: (zonal: ZonalAdmin) => void;
  onEditarPunto: (punto: PuntoEncuentro) => void;
  onDesactivarPunto: (punto: PuntoEncuentro) => void;
  onActivarPunto: (punto: PuntoEncuentro) => void;
  onEliminarPunto: (punto: PuntoEncuentro) => void;
};

type Grupo = {
  id: number;
  nombre: string;
  zonal: ZonalAdmin | null;
  /** Todos los puntos del formulario en esta zonal (para el conteo). */
  todos: PuntoEncuentro[];
  /** Los que pasan la búsqueda y el filtro (los que se listan). */
  visibles: PuntoEncuentro[];
};

const AcordeonZonales: FC<AcordeonZonalesProps> = ({
  zonales,
  puntos,
  busqueda,
  filtro,
  abiertas,
  onAlternar,
  resaltado,
  procesando,
  onAgregarPunto,
  onDesactivarZonal,
  onActivarZonal,
  onEliminarZonal,
  onEditarPunto,
  onDesactivarPunto,
  onActivarPunto,
  onEliminarPunto,
}) => {
  const termino = clave(busqueda);

  const grupos = useMemo<Grupo[]>(() => {
    const ordenados = [...puntos].sort((uno, otro) =>
      uno.nombre.localeCompare(otro.nombre, "es"),
    );
    const armar = (
      id: number,
      nombre: string,
      zonal: ZonalAdmin | null,
    ): Grupo => {
      const todos = ordenados.filter((punto) =>
        id === SIN_ZONAL
          ? !zonales.some((z) => z.id === punto.zonalId)
          : punto.zonalId === id,
      );
      const nombreCoincide = termino !== "" && clave(nombre).includes(termino);
      const visibles = todos.filter(
        (punto) =>
          pasaEstado(estaActivo(punto), filtro) &&
          (termino === "" ||
            nombreCoincide ||
            clave(punto.nombre).includes(termino)),
      );
      return { id, nombre, zonal, todos, visibles };
    };

    const lista = zonales.map((zonal) => armar(zonal.id, zonal.nombre, zonal));
    const huerfanos = armar(SIN_ZONAL, "Sin zonal reconocida", null);
    return huerfanos.todos.length > 0 ? [...lista, huerfanos] : lista;
  }, [zonales, puntos, filtro, termino]);

  // Una zonal se muestra si ella o alguno de sus puntos pasa la búsqueda y el filtro de estado.
  const mostrados = grupos.filter((grupo) => {
    const activa = grupo.zonal ? grupo.zonal.activo : true;
    const porNombre = termino === "" || clave(grupo.nombre).includes(termino);
    const porEstado = pasaEstado(activa, filtro);
    return (porNombre && porEstado) || grupo.visibles.length > 0;
  });

  if (mostrados.length === 0) {
    return (
      <EmptyState
        titulo={
          termino
            ? `Ninguna zonal ni punto coincide con «${busqueda.trim()}».`
            : "No hay zonales que mostrar con este filtro."
        }
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {mostrados.map((grupo) => {
        const zonal = grupo.zonal;
        const desactivada = zonal?.activo === false;
        const resumen = resumenZonal(
          { id: grupo.id, activo: zonal?.activo },
          puntos,
        );
        const abierta = abiertas.has(grupo.id);
        const idRegion = `zonal-${grupo.id}-puntos`;
        const zonalResaltada =
          resaltado?.tipo === "zonal" && resaltado.id === grupo.id;

        return (
          <li
            key={grupo.id}
            data-resaltado={zonalResaltada || undefined}
            className={`rounded-card border border-base-300 transition-colors ${
              zonalResaltada ? "bg-exito-fondo" : "bg-base-100"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 px-3 py-2">
              {/* Disparador del acordeón: `aria-expanded` gobierna la región de los puntos. */}
              <Button
                variante="ghost"
                tamano="sm"
                className="min-w-0 flex-1 justify-start gap-2 text-left"
                aria-expanded={abierta}
                aria-controls={idRegion}
                onClick={() => onAlternar(grupo.id)}
              >
                <span
                  data-chevron={abierta ? "abierto" : "cerrado"}
                  className={`inline-flex motion-safe:transition-transform ${abierta ? "rotate-90" : ""}`}
                >
                  <Iconos nombre="acordeon" />
                </span>
                <span
                  className={`truncate font-semibold ${desactivada ? "text-app-muted" : "text-app-strong"}`}
                >
                  {grupo.nombre}
                </span>
                {zonal !== null && (
                  <span className="text-app-muted shrink-0 text-sm font-normal">
                    · {nombreSector(zonal.sector)}
                  </span>
                )}
              </Button>
              {desactivada && <StatusBadge estado="Inactiva" />}
              {resumen.sinPuntos && zonal !== null && (
                <span className="text-ayuda text-xs">
                  Sin puntos en este formulario
                </span>
              )}
              {resumen.todosInactivos && zonal !== null && (
                <Badge variante="warning">
                  Todos sus puntos están inactivos: no aparecerá en el registro
                </Badge>
              )}

              {zonal !== null && (
                <RowActions
                  className="ml-auto"
                  disposicion="linea"
                  procesando={procesando}
                  acciones={[
                    {
                      // El icono ya es el «+»: se lee «+ Punto».
                      icono: "agregar",
                      etiqueta: "Punto",
                      nombreAccesible: `Agregar punto a ${zonal.nombre}`,
                      conTexto: true,
                      motivo: desactivada
                        ? "Active la zonal para agregarle puntos."
                        : null,
                      onClick: () => onAgregarPunto(grupo.id),
                    },
                    desactivada
                      ? {
                          icono: "activar",
                          etiqueta: "Reactivar",
                          nombreAccesible: `Reactivar ${zonal.nombre}`,
                          tono: "exito",
                          conTexto: true,
                          onClick: () => onActivarZonal(zonal),
                        }
                      : {
                          icono: "desactivar",
                          etiqueta: "Desactivar",
                          nombreAccesible: `Desactivar ${zonal.nombre}`,
                          tono: "peligro",
                          conTexto: true,
                          onClick: () => onDesactivarZonal(zonal),
                        },
                    {
                      icono: "eliminar",
                      etiqueta: "Eliminar",
                      nombreAccesible: `Eliminar ${zonal.nombre}`,
                      peligro: true,
                      conTexto: true,
                      motivo: zonal.puedeEliminar
                        ? null
                        : (zonal.motivoNoEliminar ?? MOTIVO_NO_ELIMINAR),
                      onClick: () => onEliminarZonal(zonal),
                    },
                  ]}
                />
              )}
            </div>

            {abierta && (
              <div
                id={idRegion}
                role="region"
                aria-label={`Puntos de ${grupo.nombre}`}
                className="border-t border-base-300 px-3 pb-3"
              >
                {grupo.todos.length === 0 ? (
                  <EmptyState
                    icono="lugar"
                    titulo="Esta zonal todavía no tiene puntos de encuentro."
                    texto="Use «Agregar punto» para agregar el primero."
                  />
                ) : grupo.visibles.length === 0 ? (
                  <EmptyState titulo="Ningún punto de esta zonal coincide con la búsqueda o el filtro." />
                ) : (
                  <TableShell
                    etiqueta={`Puntos de encuentro de ${grupo.nombre}`}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Punto de encuentro</th>
                        <th scope="col">Estado</th>
                        <th scope="col" className="text-right">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {grupo.visibles.map((punto) => {
                        const activo = estaActivo(punto);
                        const filaResaltada =
                          resaltado?.tipo === "punto" &&
                          resaltado.id === punto.id;
                        return (
                          <tr
                            key={punto.id}
                            data-resaltado={filaResaltada || undefined}
                            className={filaResaltada ? "bg-exito-fondo" : undefined}
                          >
                            <td
                              className={
                                activo && !desactivada ? undefined : "text-app-muted"
                              }
                            >
                              {punto.nombre}
                            </td>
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
                                    nombreAccesible: `Editar ${punto.nombre}`,
                                    onClick: () => onEditarPunto(punto),
                                  },
                                  activo
                                    ? {
                                        icono: "desactivar",
                                        etiqueta: "Desactivar",
                                        nombreAccesible: `Desactivar ${punto.nombre}`,
                                        tono: "peligro",
                                        onClick: () => onDesactivarPunto(punto),
                                      }
                                    : {
                                        icono: "activar",
                                        etiqueta: "Reactivar",
                                        nombreAccesible: `Reactivar ${punto.nombre}`,
                                        tono: "exito",
                                        motivo: desactivada
                                          ? "Active primero la zonal."
                                          : null,
                                        onClick: () => onActivarPunto(punto),
                                      },
                                  {
                                    icono: "eliminar",
                                    etiqueta: "Eliminar",
                                    nombreAccesible: `Eliminar ${punto.nombre}`,
                                    peligro: true,
                                    motivo:
                                      punto.puedeEliminar === false
                                        ? (punto.motivoNoEliminar ?? MOTIVO_NO_ELIMINAR)
                                        : null,
                                    onClick: () => onEliminarPunto(punto),
                                  },
                                ]}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </TableShell>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default AcordeonZonales;
