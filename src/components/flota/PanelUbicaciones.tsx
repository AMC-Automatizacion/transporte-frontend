/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: PanelUbicaciones.tsx
 * Responsabilidad: Mantener las zonales donde puede quedar un vehículo. RN-DAF-03.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-31
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ES CATÁLOGO Y NO TEXTO LIBRE, Y ESA ES SU RAZÓN DE SER.
 *
 * La hoja de la DAF escribe la misma zonal de cuatro formas —`CALDERON`, `CALDERÓN`,
 * `LA CALDERON`— y lo mismo con `LOS CHILLOS`, que aparece como `LLOS CHILLOS`,
 * `LALOS CHILLOS` y `L.OS CHILLOS`. Con texto libre ninguna comparación es fiable y no se
 * puede responder «dónde duerme hoy la 7056».
 *
 * Por eso el nombre se guarda **en mayúsculas y sin espacios sobrantes**, el servidor lo
 * normaliza igual, y la unicidad la sostiene `uq_ubicacion_nombre` en la base.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * GARAJES AUTORIZADOS (Art. 8 del Reglamento de Control de Vehículos, 2026-10-06): cada
 * ubicación puede marcarse como garaje autorizado y llevar su ZONAL, que es lo que usa la
 * planificación para calcular el traslado desde donde amanece el vehículo al primer punto.
 *
 * UN SOLO NOMBRE: «GARAJE» (2026-10-06). El panel se llamaba «Zonales de reposo», el campo «Nombre
 * de la zonal» y el botón «Agregar zonal», y la columna de al lado ya hablaba de garajes: tres
 * nombres para una cosa. Ahora todo es «garaje», y «Zonal» queda solo para la zonal del cuadro.
 *
 * LA COLUMNA «GARAJE AUTORIZADO» SOLO SALE SI DISTINGUE ALGO (decisión del 2026-10-06). Si todos
 * los garajes vigentes están autorizados —lo habitual—, la columna repetía «Sí» en cada fila; se
 * oculta, el subtítulo lo dice en palabras (regla 6) y quitar la autorización sigue a mano como
 * acción de la fila. Basta un garaje sin autorizar para que la columna vuelva. Se eligió esto y no
 * filtrar a los autorizados porque filtrar escondería garajes que existen y que alguien busca.
 *
 * VERSIÓN CONSOLIDADA (2026-10-06): TODO GARAJE ES AUTORIZADO. El alta ya no ofrece la casilla
 * «Garaje autorizado» —se envía siempre autorizado— y un garaje sin zonal no es un aviso: la
 * Matriz no tiene zonal, por decisión. Quitar la autorización a uno existente sigue en su fila.
 *
 * LA BAJA ES LÓGICA. `fk_destino_ubicacion` es `ON DELETE RESTRICT`: una zonal usada en un
 * destino ya declarado no se puede borrar sin dejar sin sitio a ese vehículo. Se desactiva
 * y deja de ofrecerse, conservando lo ya declarado.
 */

import { useState, type FC } from "react";

import type { UbicacionFlota } from "../../interfaces/Transporte.ts";
import type { ActualizarUbicacion } from "../../interfaces/Flota.ts";
import { normalizar } from "../../utils/texto.util.ts";

type PanelUbicacionesProps = {
  ubicaciones: UbicacionFlota[];
  cargando: boolean;
  procesando: boolean;
  /** Zonales del cuadro, para ubicar cada garaje (2026-10-06). */
  zonales?: { id: number; nombre: string }[];
  onCrear: (
    nombre: string,
    datos?: { garajeAutorizado: boolean; zonalId: number | null },
  ) => void;
  onDesactivar: (id: number) => void;
  /** Marca/desmarca garaje autorizado o cambia su zonal. */
  onActualizar?: (id: number, cambios: ActualizarUbicacion) => void;
};

const PanelUbicaciones: FC<PanelUbicacionesProps> = ({
  ubicaciones,
  cargando,
  procesando,
  zonales = [],
  onCrear,
  onDesactivar,
  onActualizar,
}) => {
  const [nombre, setNombre] = useState("");
  const [zonalId, setZonalId] = useState("");

  /**
   * DUPLICADO, ANTES DE ENVIAR (2026-10-06): «Calderón», «CALDERON» y « calderon » son la misma
   * ubicación. Se compara sin tildes, mayúsculas ni espacios sobrantes, como la normaliza el
   * servidor; si aun así llega el 409, su mensaje se muestra tal cual (regla 7).
   */
  const clave = (texto: string) => normalizar(texto.trim().replace(/\s+/g, " "));
  const duplicada =
    nombre.trim() !== "" &&
    ubicaciones.some((ubicacion) => clave(ubicacion.nombre) === clave(nombre));

  /** ¿Todos los vigentes autorizados? Entonces la columna no distingue nada y se oculta. */
  const vigentes = ubicaciones.filter((ubicacion) => ubicacion.activo);
  const todosAutorizados =
    vigentes.length > 0 &&
    vigentes.every((ubicacion) => ubicacion.garajeAutorizado === true);

  const agregar = () => {
    const limpio = nombre.trim();
    if (!limpio || duplicada) return;

    // Todo garaje nace autorizado (2026-10-06): ya no hay casilla que marcar.
    onCrear(limpio, {
      garajeAutorizado: true,
      zonalId: zonalId ? Number(zonalId) : null,
    });
    setNombre("");
    setZonalId("");
  };

  return (
    <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
      <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
          Garajes autorizados
        </h2>
        <span className="badge badge-ghost badge-sm">
          {cargando ? "Cargando…" : `${ubicaciones.length} vigentes`}
        </span>
      </div>

      <div className="app-data-panel-body flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4">
        <p className="text-xs text-base-content/70">
          Dónde puede quedar un vehículo al terminar la jornada. Sin al menos un
          garaje registrado, la DAF no puede declarar el destino de la flota en la
          asignación de transporte.
          {todosAutorizados && " Todos los garajes vigentes están autorizados."}
        </p>

        <div className="flex flex-wrap items-end gap-2">
          <div className="form-control">
            <label
              className="label"
              htmlFor="nombreZonal"
            >
              <span className="label-text text-xs font-semibold uppercase tracking-[0.12em]">
                Nombre del garaje
              </span>
            </label>
            <input
              id="nombreZonal"
              type="text"
              className="input input-bordered input-sm"
              placeholder="Ej.: Eloy Alfaro"
              aria-invalid={duplicada || undefined}
              aria-describedby={duplicada ? "nombreZonalDuplicado" : undefined}
              value={nombre}
              disabled={procesando}
              onChange={(evento) => setNombre(evento.target.value)}
              onKeyDown={(evento) => {
                // Se registra una detrás de otra: obligar a soltar el teclado para
                // pulsar un botón haría del alta de cinco zonales un ejercicio de ratón.
                if (evento.key === "Enter") {
                  evento.preventDefault();
                  agregar();
                }
              }}
            />
          </div>
          {zonales.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.12em]">
                Zonal del cuadro
              </span>
              <select
                className="select select-bordered select-sm"
                value={zonalId}
                disabled={procesando}
                onChange={(evento) => setZonalId(evento.target.value)}
              >
                <option value="">Sin zonal</option>
                {zonales.map((zonal) => (
                  <option key={zonal.id} value={zonal.id}>
                    {zonal.nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={agregar}
            disabled={procesando || nombre.trim() === "" || duplicada}
            title={duplicada ? "Ya existe un garaje con ese nombre." : undefined}
          >
            Agregar garaje
          </button>
        </div>
        {duplicada && (
          <p id="nombreZonalDuplicado" className="text-xs text-error" role="alert">
            Ya existe un garaje con ese nombre.
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="table table-sm table-zebra">
            <thead>
              <tr>
                <th scope="col">Garaje</th>
                {!todosAutorizados && <th scope="col">Garaje autorizado</th>}
                <th scope="col">Zonal</th>
                <th scope="col">Estado</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {ubicaciones.length === 0 ? (
                <tr>
                  <td
                    colSpan={todosAutorizados ? 4 : 5}
                    className="px-3 py-6 text-center text-sm text-base-content/70"
                  >
                    {cargando
                      ? "Cargando…"
                      : "Todavía no hay garajes registrados. Mientras el catálogo esté vacío, la DAF no podrá declarar dónde queda cada vehículo."}
                  </td>
                </tr>
              ) : (
                ubicaciones.map((ubicacion) => (
                  <tr key={ubicacion.id}>
                    <td className="px-2 py-1 align-top font-semibold">
                      {ubicacion.nombre}
                    </td>
                    {/* Regla 6: «Sí»/«No» en palabras, el casillero solo acompaña. */}
                    {!todosAutorizados && (
                    <td className="px-2 py-1 align-top">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          checked={ubicacion.garajeAutorizado ?? false}
                          disabled={procesando || !onActualizar || !ubicacion.activo}
                          onChange={(evento) =>
                            onActualizar?.(ubicacion.id, {
                              garajeAutorizado: evento.target.checked,
                            })
                          }
                          aria-label={`Garaje autorizado: ${ubicacion.nombre}`}
                        />
                        {ubicacion.garajeAutorizado ? "Sí" : "No"}
                      </label>
                    </td>
                    )}
                    <td className="px-2 py-1 align-top">
                      {zonales.length > 0 && onActualizar && ubicacion.activo ? (
                        <select
                          className="select select-bordered select-xs"
                          value={ubicacion.zonalId ?? ""}
                          disabled={procesando}
                          aria-label={`Zonal del cuadro de ${ubicacion.nombre}`}
                          onChange={(evento) =>
                            onActualizar(ubicacion.id, {
                              zonalId: evento.target.value
                                ? Number(evento.target.value)
                                : null,
                            })
                          }
                        >
                          <option value="">Sin zonal</option>
                          {zonales.map((zonal) => (
                            <option key={zonal.id} value={zonal.id}>
                              {zonal.nombre}
                            </option>
                          ))}
                        </select>
                      ) : (
                        // «Sin zonal» en palabras (la Matriz no tiene, por decisión).
                        (ubicacion.zonal?.nombre ??
                          zonales.find((z) => z.id === ubicacion.zonalId)?.nombre ??
                          "Sin zonal")
                      )}
                    </td>
                    {/* Regla 6: el estado se lee, no se deduce de un color. */}
                    <td className="px-2 py-1 align-top">
                      {ubicacion.activo ? "Vigente" : "Dada de baja"}
                    </td>
                    <td className="px-2 py-1 align-top">
                      <div className="flex flex-wrap gap-1">
                        {/* Sin columna, quitar la autorización sigue al alcance. */}
                        {todosAutorizados && ubicacion.activo && onActualizar && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() =>
                              onActualizar(ubicacion.id, { garajeAutorizado: false })
                            }
                            disabled={procesando}
                          >
                            Quitar autorización
                          </button>
                        )}
                        {ubicacion.activo && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => onDesactivar(ubicacion.id)}
                            disabled={procesando}
                          >
                            Dar de baja
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PanelUbicaciones;
