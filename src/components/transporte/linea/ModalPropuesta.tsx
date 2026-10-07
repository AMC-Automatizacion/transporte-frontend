/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: ModalPropuesta.tsx
 * Responsabilidad: Mostrar la propuesta de «Cubrir al máximo» y confirmarla; pedir priorización de
 *                  lo que quedó sin recurso.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * LA PROPUESTA NO SE GUARDA HASTA CONFIRMAR. Al confirmar, el servidor VUELVE A EVALUAR cada
 * asignación contra el estado actual y aplica solo lo viable; lo omitido se muestra con su motivo,
 * tal cual (regla 7). Lo que no tuvo conductor se puede escalar con «Pedir priorización», que llega
 * como solicitud al departamento que registró el operativo (propios medios, compartir o liberar otro).
 */

import { useState, type FC } from "react";

import MarcoModal from "../../common/MarcoModal.tsx";
import type {
  PropuestaOptimizacion,
  ResultadoConfirmacion,
} from "../../../interfaces/Planificacion.ts";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import { TEXTO_PRIORITARIO } from "../../../utils/tipoTransporte.util.ts";

type ModalPropuestaProps = {
  fecha: string;
  propuesta: PropuestaOptimizacion;
  /** Operativos que piden vehículo exclusivo (2026-10-07): van al final de «Sin recurso», marcados. */
  exclusivos?: ReadonlySet<number>;
  soloLectura: boolean;
  /** Por qué no se puede confirmar ahora (ventana); va en el `title` del botón (2026-10-06). */
  motivoBloqueo?: string | null;
  onCerrar: () => void;
  onAplicada: () => void;
};

/**
 * «Sin recurso» con los macrooperativos AL FINAL (2026-10-07), marcados como prioritarios: el
 * optimizador ya los cubrió antes que al resto cuando competían, así que el que aún queda aquí es un
 * aviso aparte. El orden entre los demás no cambia.
 */
const ordenarSinRecurso = <T extends { operativoId: number | null }>(
  lista: readonly T[],
  exclusivos?: ReadonlySet<number>,
): T[] => {
  const esExclusivo = (s: T) =>
    s.operativoId !== null && (exclusivos?.has(s.operativoId) ?? false);
  return [...lista.filter((s) => !esExclusivo(s)), ...lista.filter(esExclusivo)];
};

const ModalPropuesta: FC<ModalPropuestaProps> = ({
  fecha,
  propuesta,
  exclusivos,
  soloLectura,
  motivoBloqueo = null,
  onCerrar,
  onAplicada,
}) => {
  const [confirmando, setConfirmando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoConfirmacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [priorizados, setPriorizados] = useState<Record<string, string>>({});

  const confirmar = async () => {
    setConfirmando(true);
    setError(null);
    try {
      const hecho = await PlanificacionService.confirmar(fecha, propuesta);
      setResultado(hecho);
      onAplicada();
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setConfirmando(false);
    }
  };

  const priorizar = async (operativoId: number, clave: string, motivo: string) => {
    try {
      const solicitud = await PlanificacionService.pedirPriorizacion(
        operativoId,
        motivo,
      );
      setPriorizados((previo) => ({
        ...previo,
        [clave]: `Solicitud enviada a ${solicitud.rolRequerido}${
          solicitud.creada ? "" : " (ya estaba abierta)"
        }`,
      }));
    } catch (fallo: unknown) {
      setPriorizados((previo) => ({
        ...previo,
        [clave]: presentarError(fallo).mensaje,
      }));
    }
  };

  return (
    <MarcoModal
      abierto
      etiqueta="Propuesta para cubrir al máximo"
      titulo="Cubrir al máximo"
      antetitulo="Propuesta del optimizador"
      ancho="lg"
      onCerrar={confirmando ? undefined : onCerrar}
      pie={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCerrar}
            disabled={confirmando}
          >
            {resultado ? "Cerrar" : "Cancelar"}
          </button>
          {!resultado && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void confirmar()}
              disabled={confirmando || soloLectura || propuesta.asignaciones.length === 0}
              title={
                soloLectura
                  ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
                  : propuesta.asignaciones.length === 0
                    ? "La propuesta no asigna ningún operativo"
                    : undefined
              }
            >
              {confirmando ? "Aplicando…" : "Confirmar"}
            </button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="font-semibold">
          Cubiertos {propuesta.cubiertos} de {propuesta.total} · estrategia «
          {propuesta.estrategia}» · {propuesta.avisos} avisos
        </p>

        {propuesta.asignaciones.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase">Asignaciones</h4>
            <ul className="list-inside list-disc text-xs">
              {propuesta.asignaciones.map((a) => (
                <li key={`${a.conductorId}-${a.tramoIds.join("-")}`}>
                  {a.identificadores.join(", ")} → {a.conductor}
                  {a.placa ? ` · ${a.placa}` : ""}
                  {a.avisos.length > 0 ? ` · ⚠ ${a.avisos.join("; ")}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}

        {propuesta.activaciones.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase">Libres a activar</h4>
            <ul className="list-inside list-disc text-xs">
              {propuesta.activaciones.map((a) => (
                <li key={a.conductorId}>
                  {a.conductor}: {a.motivo}
                </li>
              ))}
            </ul>
          </div>
        )}

        {propuesta.compartidos.length > 0 && (
          <p className="text-xs">
            Compartir carro: {propuesta.compartidos.length}{" "}
            {propuesta.compartidos.length === 1 ? "tramo" : "tramos"}.
          </p>
        )}

        {propuesta.sinRecurso.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase">Sin recurso</h4>
            <ul className="flex flex-col gap-1 text-xs">
              {ordenarSinRecurso(propuesta.sinRecurso, exclusivos).map((s) => {
                const clave = `${s.operativoId ?? "t"}-${s.tramoIds.join("-")}`;
                const exclusivo =
                  s.operativoId !== null && (exclusivos?.has(s.operativoId) ?? false);
                return (
                  <li key={clave} className="flex flex-wrap items-center gap-2">
                    <span>
                      ✕ {s.identificador ?? "Tarea"}: {s.motivo}
                    </span>
                    {exclusivo && (
                      <span className="badge badge-warning badge-xs">{TEXTO_PRIORITARIO}</span>
                    )}
                    {s.operativoId !== null &&
                      (priorizados[clave] ? (
                        <span className="text-base-content/70" role="status">
                          {priorizados[clave]}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          disabled={soloLectura}
                          title={
                            soloLectura
                              ? (motivoBloqueo ?? "La ventana de asignación no está abierta")
                              : undefined
                          }
                          onClick={() =>
                            void priorizar(s.operativoId as number, clave, s.motivo)
                          }
                        >
                          Pedir priorización
                        </button>
                      ))}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {resultado && (
          <div className="alert alert-success" role="status">
            <div className="flex flex-col gap-1">
              <span>
                Aplicadas {resultado.aplicadas}
                {resultado.omitidas.length > 0
                  ? ` · omitidas ${resultado.omitidas.length}`
                  : ""}
                .
              </span>
              {resultado.omitidas.map((o) => (
                <span key={`${o.conductorId}-${o.tramoIds.join("-")}`} className="text-xs">
                  Omitida: {o.motivo}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </MarcoModal>
  );
};

export default ModalPropuesta;
