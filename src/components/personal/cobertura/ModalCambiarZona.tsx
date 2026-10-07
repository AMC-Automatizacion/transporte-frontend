/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cobertura por turnos (Instrucción)
 * Archivo: ModalCambiarZona.tsx
 * Responsabilidad: Cambiar la zona (y la denominación) de una persona de Instrucción, con confirmación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-05
 *
 * LA ZONA VIVE EN LA FICHA (`func_zonal_id`), no en la matriz: cambiarla aquí la cambia también en
 * el Maestro de personal y en los operativos que se registren desde ahora. Por eso pide
 * CONFIRMACIÓN antes de escribir, y el padre refresca la tabla del Maestro al terminar.
 *
 * La denominación (Líder zonal, Instructor…) se edita en la misma ventana: antes la fila tenía sus
 * dos desplegables en línea, y sacarlos de la grilla sin un sitio nuevo habría sido perderla.
 */

import { useState, type FC } from "react";

import MarcoModal from "../../common/MarcoModal.tsx";
import ModalConfirmacion from "../../common/ModalConfirmacion.tsx";
import { CoberturaService } from "../../../services/cobertura.service.ts";
import type { PersonaCobertura } from "../../../interfaces/Cobertura.ts";
import type { Zonal } from "../../../interfaces/Formulario.ts";
import type { DenominacionInstruccion } from "../../../interfaces/Personal.ts";
import { DENOMINACIONES } from "../../../utils/cobertura.util.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

type ModalCambiarZonaProps = {
  /** La persona a la que se cambia la zona. El padre lo monta con `key` por persona. */
  persona: PersonaCobertura;
  zonales: Zonal[];
  /** Tras guardar: el padre actualiza la fila y refresca el Maestro. */
  onGuardado: (
    funcionarioId: number,
    zonalId: number | null,
    denominacion: DenominacionInstruccion | null,
  ) => void;
  onCerrar: () => void;
};

const ModalCambiarZona: FC<ModalCambiarZonaProps> = ({
  persona,
  zonales,
  onGuardado,
  onCerrar,
}) => {
  // Nace con la zona y la denominación actuales (se monta de nuevo para cada persona).
  const [zonalId, setZonalId] = useState<number | null>(persona.zonalId);
  const [denominacion, setDenominacion] =
    useState<DenominacionInstruccion | null>(
      persona.denominacion as DenominacionInstruccion | null,
    );
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nombreZona =
    zonales.find((z) => z.id === zonalId)?.nombre ?? "sin zona";

  const guardar = async (): Promise<void> => {
    setGuardando(true);
    setError(null);
    try {
      await CoberturaService.fijarDatosInstruccion(persona.funcionarioId, {
        zonalId,
        denominacion,
      });
      setConfirmando(false);
      onGuardado(persona.funcionarioId, zonalId, denominacion);
    } catch (fallo: unknown) {
      setConfirmando(false);
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const pie = (
    <div className="flex justify-end gap-2">
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={onCerrar}
        disabled={guardando}
      >
        Cancelar
      </button>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => setConfirmando(true)}
        disabled={guardando}
      >
        Cambiar zona
      </button>
    </div>
  );

  return (
    <>
      <MarcoModal
        abierto={!confirmando}
        etiqueta="Cambiar zona"
        antetitulo={persona.nombre}
        titulo="Cambiar zona"
        onCerrar={guardando ? undefined : onCerrar}
        pie={pie}
      >
        <div className="flex flex-col gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium">Zona</span>
            <select
              className="select select-bordered select-sm"
              value={zonalId ?? ""}
              onChange={(evento) =>
                setZonalId(
                  evento.target.value ? Number(evento.target.value) : null,
                )
              }
            >
              <option value="">— sin zona —</option>
              {zonales.map((zonal) => (
                <option key={zonal.id} value={zonal.id}>
                  {zonal.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium">Denominación</span>
            <select
              className="select select-bordered select-sm"
              value={denominacion ?? ""}
              onChange={(evento) =>
                setDenominacion(
                  (evento.target.value ||
                    null) as DenominacionInstruccion | null,
                )
              }
            >
              <option value="">— sin denominación —</option>
              {DENOMINACIONES.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </label>
          <p className="alert alert-warning text-xs">
            También cambia en el Maestro de personal y en los operativos que se
            registren desde ahora.
          </p>
          {error && (
            <div className="alert alert-error" role="alert">
              <span className="text-xs">{error}</span>
            </div>
          )}
        </div>
      </MarcoModal>

      <ModalConfirmacion
        abierto={confirmando}
        titulo="¿Cambiar la zona?"
        mensaje={`${persona.nombre} pasará a «${nombreZona}». También cambia en el Maestro de personal y en los operativos que se registren desde ahora.`}
        textoSi="Sí, cambiar"
        textoNo="Volver"
        procesando={guardando}
        onConfirmar={() => void guardar()}
        onCancelar={() => setConfirmando(false)}
      />
    </>
  );
};

export default ModalCambiarZona;
