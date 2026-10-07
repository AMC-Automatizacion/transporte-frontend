/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: DrawerFinDelDia.tsx
 * Responsabilidad: «Fin del día»: dónde queda cada vehículo (guarda final), con la sugerencia del
 *                  servidor, la continuidad de mañana y el aviso de combustible.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * SUSTITUYE AL PANEL DE DESTINOS (RN-DAF-03) en la línea de tiempo. La sugerencia la calcula el
 * servidor: si termina tarde, el garaje autorizado más cercano al domicilio del conductor; si no, el
 * más cercano a su último punto; DOMICILIO solo con acta de parqueadero vigente. Aquí se puede
 * corregir; un DOMICILIO sin acta lo rechaza el servidor y su mensaje se muestra tal cual en la fila
 * de ese vehículo (regla 7), sin impedir que las demás guardas se guarden.
 *
 * Cada vehículo ofrece su «Hoja de ruta»: el insumo para la orden de movilización OFICIAL, que se
 * emite —y se numera— en el sistema de órdenes de movilización, no aquí.
 */

import { useEffect, useState, type FC } from "react";

import DrawerLateral from "../../common/DrawerLateral.tsx";
import Iconos from "../../common/Iconos.tsx";
import type {
  ConductorPlanificado,
  GuardaFinal,
  SugerenciaFinDelDia,
  TipoGuarda,
} from "../../../interfaces/Planificacion.ts";
import type { UbicacionFlota } from "../../../interfaces/Transporte.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

type DrawerFinDelDiaProps = {
  fecha: string;
  ubicaciones: UbicacionFlota[];
  conductores: ConductorPlanificado[];
  soloLectura: boolean;
  /** Por qué no se puede guardar ahora (ventana); va en el `title` de lo deshabilitado (2026-10-06). */
  motivoBloqueo?: string | null;
  onHojaRuta: (vehiculoId: number) => void;
  onCerrar: () => void;
};

type Borrador = Record<number, GuardaFinal>;

const NOMBRE_GUARDA: Record<TipoGuarda, string> = {
  GARAJE: "Garaje autorizado",
  DOMICILIO: "Domicilio (con acta)",
  TALLER: "Taller",
};

const DrawerFinDelDia: FC<DrawerFinDelDiaProps> = ({
  fecha,
  ubicaciones,
  conductores,
  soloLectura,
  motivoBloqueo = null,
  onHojaRuta,
  onCerrar,
}) => {
  const [sugerencias, setSugerencias] = useState<SugerenciaFinDelDia[] | null>(null);
  const [borrador, setBorrador] = useState<Borrador>({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<number, string>>({});
  const [guardadas, setGuardadas] = useState<number | null>(null);

  const garajes = ubicaciones.filter((u) => u.activo && u.garajeAutorizado !== false);

  useEffect(() => {
    let vigente = true;
    PlanificacionService.finDelDia(fecha)
      .then((filas) => {
        if (!vigente) return;
        setSugerencias(filas);
        setBorrador(
          Object.fromEntries(
            filas.map((s) => [
              s.vehiculoId,
              {
                vehiculoId: s.vehiculoId,
                tipo: s.declarada?.tipo ?? s.tipo,
                ubicacionId: s.ubicacionId,
                conductorId: s.declarada?.conductorId ?? s.conductorId,
              },
            ]),
          ),
        );
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [fecha]);

  const cambiar = (vehiculoId: number, cambio: Partial<GuardaFinal>) =>
    setBorrador((previo) => ({
      ...previo,
      [vehiculoId]: { ...previo[vehiculoId], ...cambio },
    }));

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    setErrores({});
    setGuardadas(null);
    try {
      const guardas = Object.values(borrador).map((g) => ({
        ...g,
        ubicacionId: g.tipo === "DOMICILIO" ? null : g.ubicacionId,
      }));
      const resultado = await PlanificacionService.guardarFinDelDia(fecha, guardas);
      setGuardadas(resultado.guardadas);
      setErrores(
        Object.fromEntries(resultado.errores.map((e) => [e.vehiculoId, e.motivo])),
      );
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <DrawerLateral
      abierto
      ancho="3xl"
      antetitulo="TRANSPORTE"
      titulo="Fin del día"
      subtitulo="Dónde queda cada vehículo al terminar la jornada."
      onCerrar={guardando ? undefined : onCerrar}
      pie={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCerrar}
            disabled={guardando}
          >
            Cerrar
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void guardar()}
            disabled={guardando || soloLectura || !sugerencias?.length}
            title={
              soloLectura
                ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
                : !sugerencias?.length
                  ? "No hay vehículos con tramos este día"
                  : undefined
            }
          >
            {guardando ? "Guardando…" : "Guardar guardas"}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-xs text-base-content/70">
          La orden de movilización oficial y su número se emiten en el sistema de
          órdenes de movilización. La hoja de ruta es su insumo.
        </p>
        {cargando && <p className="text-xs">Calculando las guardas sugeridas…</p>}
        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}
        {guardadas !== null && (
          <div className="alert alert-success" role="status">
            <span>
              Guardas guardadas: {guardadas}
              {Object.keys(errores).length > 0
                ? ` · con observaciones: ${Object.keys(errores).length}`
                : ""}
              .
            </span>
          </div>
        )}
        {sugerencias?.length === 0 && (
          <p className="text-xs">Ningún vehículo salió en esta jornada.</p>
        )}
        <ul className="flex flex-col gap-3">
          {sugerencias?.map((s) => {
            const actual = borrador[s.vehiculoId];
            return (
              <li
                key={s.vehiculoId}
                className="flex flex-col gap-2 rounded-box border border-base-300 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{s.placa}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => onHojaRuta(s.vehiculoId)}
                  >
                    Hoja de ruta
                  </button>
                </div>
                <p className="text-xs">
                  Sugerido: {NOMBRE_GUARDA[s.tipo]}
                  {s.ubicacion ? ` · ${s.ubicacion}` : ""} — {s.motivo}
                </p>
                <p className="text-xs font-medium">{s.continuidad}</p>
                {s.avisoCombustible && (
                  <p className="flex items-center gap-1 text-xs text-warning">
                    <Iconos nombre="combustible" /> Dejar con combustible para el
                    siguiente turno.
                  </p>
                )}
                {actual && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="flex flex-col gap-1 text-xs">
                      Queda en
                      <select
                        className="select select-bordered select-sm"
                        value={actual.tipo}
                        disabled={soloLectura}
                        title={soloLectura ? (motivoBloqueo ?? "La ventana de asignación no está abierta") : undefined}
                        onChange={(e) =>
                          cambiar(s.vehiculoId, { tipo: e.target.value as TipoGuarda })
                        }
                        aria-label={`Dónde queda ${s.placa}`}
                      >
                        {(Object.keys(NOMBRE_GUARDA) as TipoGuarda[]).map((t) => (
                          <option key={t} value={t}>
                            {NOMBRE_GUARDA[t]}
                          </option>
                        ))}
                      </select>
                    </label>
                    {actual.tipo !== "DOMICILIO" && (
                      <label className="flex flex-col gap-1 text-xs">
                        Ubicación
                        <select
                          className="select select-bordered select-sm"
                          value={actual.ubicacionId ?? ""}
                          disabled={soloLectura}
                        title={soloLectura ? (motivoBloqueo ?? "La ventana de asignación no está abierta") : undefined}
                          onChange={(e) =>
                            cambiar(s.vehiculoId, {
                              ubicacionId:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          aria-label={`Ubicación de ${s.placa}`}
                        >
                          <option value="">Elija…</option>
                          {garajes.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.nombre}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="flex flex-col gap-1 text-xs">
                      Conductor
                      <select
                        className="select select-bordered select-sm"
                        value={actual.conductorId ?? ""}
                        disabled={soloLectura}
                        title={soloLectura ? (motivoBloqueo ?? "La ventana de asignación no está abierta") : undefined}
                        onChange={(e) =>
                          cambiar(s.vehiculoId, {
                            conductorId:
                              e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                        aria-label={`Conductor de ${s.placa}`}
                      >
                        <option value="">—</option>
                        {conductores.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                {errores[s.vehiculoId] && (
                  <p className="text-xs text-error" role="alert">
                    {errores[s.vehiculoId]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </DrawerLateral>
  );
};

export default DrawerFinDelDia;
