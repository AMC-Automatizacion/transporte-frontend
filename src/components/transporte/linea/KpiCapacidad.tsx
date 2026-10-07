/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (capacidad)
 * Archivo: KpiCapacidad.tsx
 * Responsabilidad: Mostrar la capacidad CALCULADA de la jornada y dejar confirmarla o corregirla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SUSTITUYE AL FORMULARIO MANUAL de «Capacidad de flota» (P-15). La DAF tecleaba cuántos
 * conductores y vehículos tenía, cuando el sistema ya lo sabe: conductores con turno − ausentes
 * + libres activados, y flota − taller. Ahora lo calcula el servidor y la analista solo
 * CONFIRMA (se guarda tal cual) o CORRIGE, y corregir exige una observación que diga por qué
 * —el servidor la exige también y su mensaje se muestra tal cual (regla 7)—. La alerta RN-46
 * sigue leyendo lo declarado: no cambia.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useState, type FC } from "react";

import MarcoModal from "../../common/MarcoModal.tsx";
import type { CapacidadCalculada } from "../../../interfaces/Transporte.ts";
import { TransporteService } from "../../../services/transporte.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

/** Mínimo de la observación al corregir (el mismo que exige el servidor). */
export const MINIMO_OBSERVACION = 5;

type KpiCapacidadProps = {
  fecha: string;
  soloLectura: boolean;
  /** Por qué no se puede escribir ahora (ventana cerrada…); va en el `title` de los botones. */
  motivoBloqueo: string | null;
};

const KpiCapacidad: FC<KpiCapacidadProps> = ({
  fecha,
  soloLectura,
  motivoBloqueo,
}) => {
  const [datos, setDatos] = useState<CapacidadCalculada | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [conductores, setConductores] = useState(0);
  const [vehiculos, setVehiculos] = useState(0);
  const [observacion, setObservacion] = useState("");
  const [errorCorreccion, setErrorCorreccion] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setDatos(await TransporteService.consultarCapacidadCalculada(fecha));
      setError(null);
    } catch (fallo: unknown) {
      setDatos(null);
      setError(presentarError(fallo).mensaje);
    }
  }, [fecha]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const cerrarCorreccion = useCallback(() => setCorrigiendo(false), []);

  if (!datos) {
    return (
      <div className="stat">
        <div className="stat-title">Capacidad del día</div>
        <div className="stat-desc">{error ?? "Calculando…"}</div>
      </div>
    );
  }

  const { calculada, detalle, declarada } = datos;
  const coincide =
    declarada !== null &&
    declarada.conductoresHabiles === calculada.conductoresHabiles &&
    declarada.vehiculosHabiles === calculada.vehiculosHabiles;

  const confirmar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await TransporteService.declararCapacidad(fecha, {
        conductoresHabiles: calculada.conductoresHabiles,
        vehiculosHabiles: calculada.vehiculosHabiles,
      });
      await cargar();
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const abrirCorreccion = () => {
    setConductores(declarada?.conductoresHabiles ?? calculada.conductoresHabiles);
    setVehiculos(declarada?.vehiculosHabiles ?? calculada.vehiculosHabiles);
    setObservacion("");
    setErrorCorreccion(null);
    setCorrigiendo(true);
  };

  const guardarCorreccion = async () => {
    if (observacion.trim().length < MINIMO_OBSERVACION) {
      setErrorCorreccion(
        `Escriba una observación de al menos ${MINIMO_OBSERVACION} caracteres: por qué la capacidad real difiere de la calculada.`,
      );
      return;
    }
    setGuardando(true);
    setErrorCorreccion(null);
    try {
      await TransporteService.declararCapacidad(fecha, {
        conductoresHabiles: conductores,
        vehiculosHabiles: vehiculos,
        observacion: observacion.trim(),
      });
      setCorrigiendo(false);
      await cargar();
    } catch (fallo: unknown) {
      setErrorCorreccion(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const tituloConductores = `Con turno ${detalle.conductoresConTurno} − ausentes ${detalle.conductoresAusentes} + libres activados ${detalle.libresActivados}`;
  const tituloVehiculos = `Flota ${detalle.flota} − en taller ${detalle.enTaller}`;
  const bloqueo = soloLectura ? (motivoBloqueo ?? "Ventana cerrada") : undefined;

  return (
    <>
      <div className="stat" title={tituloConductores}>
        <div className="stat-title">Conductores hábiles</div>
        <div className="stat-value text-2xl">{calculada.conductoresHabiles}</div>
        <div className="stat-desc">
          {calculada.conductoresHabiles === 0
            ? "Ninguno con turno ese día"
            : tituloConductores}
        </div>
      </div>
      <div className="stat" title={tituloVehiculos}>
        <div className="stat-title">Vehículos hábiles</div>
        <div className="stat-value text-2xl">{calculada.vehiculosHabiles}</div>
        <div className="stat-desc">{tituloVehiculos}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {declarada ? (
            <span className="badge badge-ghost badge-sm whitespace-normal text-left">
              {coincide && !declarada.observacion
                ? "Capacidad confirmada"
                : `Corregida: ${declarada.conductoresHabiles} conductores · ${declarada.vehiculosHabiles} vehículos${declarada.observacion ? ` — ${declarada.observacion}` : ""}`}
            </span>
          ) : (
            <span className="text-xs text-base-content/70">Sin confirmar</span>
          )}
          {/* Botones VISIBLES (2026-10-06): como `btn-ghost` se leían como texto suelto. */}
          <button
            type="button"
            className="btn btn-primary btn-xs"
            disabled={soloLectura || guardando}
            title={bloqueo}
            onClick={() => void confirmar()}
          >
            Confirmar
          </button>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            disabled={soloLectura || guardando}
            title={bloqueo}
            onClick={abrirCorreccion}
          >
            Corregir
          </button>
        </div>
        {error && (
          <p className="mt-1 text-xs text-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {corrigiendo && (
        <MarcoModal
          abierto
          etiqueta="Capacidad del día"
          titulo="Corregir la capacidad"
          antetitulo={`Calculada: ${calculada.conductoresHabiles} conductores · ${calculada.vehiculosHabiles} vehículos`}
          ancho="sm"
          onCerrar={cerrarCorreccion}
          pie={
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={cerrarCorreccion}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={guardando}
                onClick={() => void guardarCorreccion()}
              >
                {guardando ? "Guardando…" : "Guardar corrección"}
              </button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Conductores hábiles
              <input
                type="number"
                min={0}
                className="input input-bordered input-sm"
                value={conductores}
                onChange={(e) => setConductores(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Vehículos hábiles
              <input
                type="number"
                min={0}
                className="input input-bordered input-sm"
                value={vehiculos}
                onChange={(e) => setVehiculos(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Observación (obligatoria)
              <textarea
                className="textarea textarea-bordered textarea-sm"
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Ej.: dos conductores en capacitación toda la tarde"
              />
            </label>
            {errorCorreccion && (
              <p className="text-xs text-error" role="alert">
                {errorCorreccion}
              </p>
            )}
          </div>
        </MarcoModal>
      )}
    </>
  );
};

export default KpiCapacidad;
