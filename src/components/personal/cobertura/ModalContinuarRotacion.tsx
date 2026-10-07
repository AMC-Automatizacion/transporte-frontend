/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cobertura por turnos (Instrucción)
 * Archivo: ModalContinuarRotacion.tsx
 * Responsabilidad: Completar las celdas vacías siguiendo el ciclo de cada persona.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-05
 *
 * EL CICLO LO CALCULA EL SERVIDOR (`propuesta-rotacion`, que no escribe nada) y aquí solo se
 * enseña y se confirma. Como red adicional, el cliente descarta cualquier propuesta que caiga
 * sobre una celda ya planificada o de ausencia: «Continuar rotación» nunca toca lo planificado.
 */

import { useEffect, useMemo, useState, type FC } from "react";

import MarcoModal from "../../common/MarcoModal.tsx";
import type {
  CambioCelda,
  PersonaCobertura,
} from "../../../interfaces/Cobertura.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import { CONFIG_INSTRUCCION, type ServicioMatriz } from "./configMatriz.ts";

type ModalContinuarRotacionProps = {
  abierto: boolean;
  mes: string;
  /** Las personas del alcance (las visibles según los filtros). */
  personas: PersonaCobertura[];
  /** De dónde sale la propuesta (2026-10-06); por omisión, la cobertura de Instrucción. */
  servicio?: ServicioMatriz;
  sujetoPlural?: string;
  antetitulo?: string;
  onAplicar: (cambios: CambioCelda[]) => void;
  onCerrar: () => void;
};

const ModalContinuarRotacion: FC<ModalContinuarRotacionProps> = ({
  abierto,
  mes,
  personas,
  servicio = CONFIG_INSTRUCCION.servicio,
  sujetoPlural = CONFIG_INSTRUCCION.sujeto.plural,
  antetitulo = CONFIG_INSTRUCCION.antetitulo,
  onAplicar,
  onCerrar,
}) => {
  const [cambios, setCambios] = useState<CambioCelda[] | null>(null);
  const [omitidas, setOmitidas] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const ids = useMemo(
    () => personas.map((persona) => persona.funcionarioId),
    [personas],
  );

  useEffect(() => {
    if (!abierto) return;
    // Se monta solo al abrirse (el padre lo monta condicionalmente): el estado nace limpio.
    let vigente = true;
    void servicio
      .proponerRotacion(mes, ids)
      .then((respuesta) => {
        if (!vigente) return;
        // Solo celdas VACÍAS (sin turno ni ausencia), aunque el servidor ya lo garantice.
        const vacia = new Set<string>();
        for (const persona of personas) {
          for (const celda of persona.celdas) {
            if (!celda.esAusencia && celda.estado === null) {
              vacia.add(`${persona.funcionarioId}|${celda.fecha}`);
            }
          }
        }
        setCambios(
          respuesta.propuestas.filter((p) =>
            vacia.has(`${p.funcionarioId}|${p.fecha}`),
          ),
        );
        setOmitidas(respuesta.omitidas);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [abierto, mes, ids, personas, servicio]);

  const cantidadPersonas = useMemo(
    () => new Set((cambios ?? []).map((c) => c.funcionarioId)).size,
    [cambios],
  );

  const pie = (
    <div className="flex justify-end gap-2">
      <button type="button" className="btn btn-ghost btn-sm" onClick={onCerrar}>
        Cancelar
      </button>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={!cambios || cambios.length === 0}
        onClick={() => cambios && onAplicar(cambios)}
      >
        Completar {cambios?.length ?? 0} celdas
      </button>
    </div>
  );

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta="Continuar rotación"
      antetitulo={antetitulo}
      titulo="Continuar rotación"
      onCerrar={onCerrar}
      pie={pie}
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-xs text-base-content/70">
          Propone el turno de cada celda vacía siguiendo el ciclo de cada fila
          en las semanas anteriores. No toca lo ya planificado ni las
          ausencias.
        </p>
        {error && (
          <div className="alert alert-error" role="alert">
            <span className="text-xs">{error}</span>
          </div>
        )}
        {!error && cambios === null && (
          <p className="text-xs text-base-content/70" role="status">
            Calculando la rotación…
          </p>
        )}
        {cambios && (
          <p className="alert alert-info text-xs" role="status">
            Se llenarán {cambios.length} celdas · {cantidadPersonas}{" "}
            {sujetoPlural} ·{" "}
            {omitidas} omitidas (ausencias)
          </p>
        )}
      </div>
    </MarcoModal>
  );
};

export default ModalContinuarRotacion;
