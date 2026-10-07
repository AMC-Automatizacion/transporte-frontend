/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (vista de tabla)
 * Archivo: TablaJornadaConductores.tsx
 * Responsabilidad: Mostrar qué lleva encadenado cada conductor en la jornada (antes, P-14).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ERA LA PANTALLA «Jornada de los conductores» (P-14, 2026-08-31) y desde el 2026-10-06 es la
 * pestaña «Vista de tabla» de Planificar el día: la misma información —conductor, sector,
 * contrato, estado, operativos encadenados y horas— con la fecha de trabajo compartida de la DAF.
 * Sigue sin asignar: es una vista. La ruta vieja redirige aquí (`?vista=tabla`).
 */

import { useCallback, useEffect, useMemo, useState, type FC } from "react";

import FilaJornadaConductor from "./FilaJornadaConductor.tsx";
import type { JornadaDeConductor } from "../../interfaces/Transporte.ts";
import { TransporteService } from "../../services/transporte.service.ts";
import { claseDeAviso, presentarError } from "../../utils/errorApi.util.ts";
import { normalizar } from "../../utils/texto.util.ts";

type TablaJornadaConductoresProps = {
  /** La fecha de trabajo compartida de la DAF: la elige la cabecera de Planificar el día. */
  fecha: string;
};

const TablaJornadaConductores: FC<TablaJornadaConductoresProps> = ({ fecha }) => {

  const [jornadas, setJornadas] = useState<JornadaDeConductor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState<{ texto: string; clase: string } | null>(
    null,
  );

  const [busqueda, setBusqueda] = useState("");
  const [soloConCarga, setSoloConCarga] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);

    try {
      setJornadas(await TransporteService.consultarJornadaConductores(fecha));
      setAviso(null);
    } catch (fallo: unknown) {
      const error = presentarError(fallo);
      setJornadas([]);
      if (error.estado !== 404) {
        setAviso({ texto: error.mensaje, clase: claseDeAviso(error.trato) });
      }
    } finally {
      setCargando(false);
    }
  }, [fecha]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const coincidentes = useMemo(() => {
    const buscado = normalizar(busqueda);

    return jornadas.filter((jornada) => {
      if (soloConCarga && jornada.tramos.length === 0) return false;
      if (!buscado) return true;

      return normalizar(jornada.nombreCompleto).includes(buscado);
    });
  }, [jornadas, busqueda, soloConCarga]);

  /** Lo que explica por qué alcanza o no la flota, en palabras. */
  const resumen = useMemo(() => {
    const disponibles = jornadas.filter((jornada) => jornada.disponible).length;
    const conCarga = jornadas.filter(
      (jornada) => jornada.tramos.length > 0,
    ).length;
    const encadenados = jornadas.filter(
      (jornada) => jornada.tramos.length > 1,
    ).length;

    return { disponibles, conCarga, encadenados, total: jornadas.length };
  }, [jornadas]);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-base-content/70">
        Qué lleva encadenado cada conductor ese día: sector, contrato, estado, los operativos que
        lleva y sus horas. Para asignar, use la «Línea de tiempo».
      </p>

      {aviso && (
        <div
          className={`alert ${aviso.clase}`}
          role="alert"
        >
          <span>{aviso.texto}</span>
        </div>
      )}

      <div className="app-modules-panel app-data-panel app-shell-surface overflow-visible rounded-3xl border border-base-300 bg-base-100 shadow-[0_12px_32px_rgba(15,23,42,0.12)] backdrop-blur-[2px]">
        <div className="app-section-header flex flex-col gap-3 border-b border-base-300 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
            Conductores del día
          </h2>
          {/* Campos calculados: distintivo, nunca un input deshabilitado (regla 5). */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-ghost badge-sm">
              {cargando
                ? "Cargando…"
                : `${resumen.disponibles} de ${resumen.total} disponibles`}
            </span>
            <span className="badge badge-ghost badge-sm">
              {resumen.conCarga} con asignación
            </span>
            <span className="badge badge-ghost badge-sm">
              {resumen.encadenados} encadenan más de uno
            </span>
          </div>
        </div>

        <div className="app-data-panel-body flex flex-col gap-3 px-2 pb-4 pt-2 md:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              className="input input-bordered input-sm w-full sm:max-w-xs"
              placeholder="Buscar conductor…"
              aria-label="Buscar conductor"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
            <label className="label cursor-pointer gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={soloConCarga}
                onChange={(evento) => setSoloConCarga(evento.target.checked)}
              />
              <span className="label-text text-xs">
                Solo los que ya llevan algo
              </span>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="table table-sm table-zebra">
              <thead>
                <tr>
                  <th scope="col">Conductor</th>
                  <th scope="col">Vive en</th>
                  <th scope="col">Contrato</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Operativos que lleva</th>
                  <th scope="col">Horas</th>
                </tr>
              </thead>
              <tbody>
                {coincidentes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-6 text-center text-sm text-base-content/70"
                    >
                      {cargando
                        ? "Cargando la jornada…"
                        : busqueda !== "" || soloConCarga
                          ? "Ningún conductor coincide con el filtro."
                          : "No hay conductores registrados en la flota."}
                    </td>
                  </tr>
                ) : (
                  coincidentes.map((jornada) => (
                    <FilaJornadaConductor
                      key={jornada.conductorId}
                      jornada={jornada}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TablaJornadaConductores;
