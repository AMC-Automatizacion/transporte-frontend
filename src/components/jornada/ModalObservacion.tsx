/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: ModalObservacion.tsx
 * Responsabilidad: El modal del 💬: la observación del Aprobador sobre un operativo, con su texto
 *   obligatorio, sobre `MensajeModal`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Sale de `ModalAprobacion` (2026-11-12) cuando Aprobar, Devolver y Reabrir pasaron a
 * `ModalFlujoAprobacion` (entrega unificada): «Observar» sigue con `MensajeModal`, como decidió el
 * plan. Vacío, el error va bajo el campo y no se envía; si el servidor rechaza, el MISMO modal pasa
 * a error con su mensaje tal cual (regla 7).
 */

import { useState, type FC } from "react";

import MensajeModal from "../common/MensajeModal.tsx";

const ETIQUETA = "Observación sobre este operativo";

type ModalObservacionProps = {
  /** El operativo, su persona y su punto. */
  operativo: { identificador: string; persona: string; punto: string };
  onConfirmar: (texto: string) => Promise<void>;
  onCancelar: () => void;
};

const ModalObservacion: FC<ModalObservacionProps> = ({ operativo, onConfirmar, onCancelar }) => {
  const [texto, setTexto] = useState("");
  const [intento, setIntento] = useState(false);
  const falta = texto.trim() === "";
  const error = intento && falta ? "Escriba la observación." : "";

  return (
    <MensajeModal
      variante="info"
      titulo={`Observación · ${operativo.identificador}`}
      mensaje={`${operativo.persona} · ${operativo.punto}`}
      textoPrincipal="Agregar observación"
      textoSecundario="Cancelar"
      tituloError="No se pudo completar la acción"
      validar={() => {
        setIntento(true);
        return !falta;
      }}
      onPrincipal={() => onConfirmar(texto.trim())}
      onSecundario={onCancelar}
    >
      <label className="flex w-full flex-col gap-1 text-left">
        <span className="label-text">
          {ETIQUETA}
          <span className="ml-1 text-error">*</span>
        </span>
        <textarea
          className={`textarea textarea-bordered w-full ${error ? "textarea-error" : ""}`}
          aria-label={ETIQUETA}
          aria-invalid={Boolean(error) || undefined}
          placeholder="Ej.: El punto no corresponde a la zonal asignada"
          value={texto}
          maxLength={1000}
          onChange={(evento) => setTexto(evento.target.value)}
        />
        {error && (
          <span className="text-xs text-error" role="alert">
            {error}
          </span>
        )}
      </label>
    </MensajeModal>
  );
};

export default ModalObservacion;
