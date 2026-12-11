/**
 * App: Transporte
 * Módulo: Transporte DAF
 * Feature: Planificar el día · Sin cubrir
 * Archivo: ModalSinCubrir.tsx
 * Responsabilidad: Pedir el motivo con que la DAF deja un operativo sin conductor y guardarlo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * FLUJO SECUENCIAL (plan `transporte-backend/docs/PLAN-flujo-jornada-secuencial.md`, fase 3). «Dejar
 * sin conductor» ya no es solo de la pantalla: el motivo es obligatorio, se guarda en el servidor
 * (`POST /transporte/operativos/:id/sin-cubrir`) y avisa a quien registró el operativo. El
 * operativo deja de bloquear la firma de la Matriz. Un rechazo del servidor queda en el modal.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState } from "react";
import Field from "../../ui/Field.tsx";
import Modal from "../../ui/Modal.tsx";
import ModalButton from "../../ui/ModalButton.tsx";
import Textarea from "../../ui/Textarea.tsx";
import { TransporteService } from "../../../services/transporte.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

/** El largo que admite el servidor (`MarcarSinCubrirDto`). */
export const MAXIMO_MOTIVO_SIN_CUBRIR = 250;

type Props = {
  /** El operativo que se deja sin conductor; `null` con el modal cerrado. */
  operativo: { id: number; identificador: string } | null;
  onCerrar: () => void;
  /** Guardado: la pantalla relee el resumen. */
  onGuardado: (motivo: string) => void;
};

export default function ModalSinCubrir({ operativo, onCerrar, onGuardado }: Props) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cerrar = () => {
    if (guardando) return;
    setMotivo("");
    setError(null);
    onCerrar();
  };

  const texto = motivo.trim();
  const motivoApagado = guardando ? "Guardando…" : texto === "" ? "Escriba el motivo." : null;

  const guardar = async () => {
    if (!operativo || motivoApagado) return;
    setGuardando(true);
    setError(null);
    try {
      await TransporteService.marcarSinCubrir(operativo.id, texto);
      setMotivo("");
      onGuardado(texto);
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto={operativo !== null}
      kicker="PLANIFICAR EL DÍA · SIN CUBRIR"
      titulo={`Dejar ${operativo?.identificador ?? ""} sin conductor`}
      onCerrar={cerrar}
      bloqueado={guardando}
      notaPie="Se avisa a quien registró el operativo"
      pie={
        <>
          <ModalButton accion="cancelar" onClick={cerrar}>
            Cancelar
          </ModalButton>
          <ModalButton
            accion="guardar"
            cargando={guardando}
            motivoDeshabilitado={motivoApagado}
            onClick={() => void guardar()}
          >
            Dejar sin conductor
          </ModalButton>
        </>
      }
    >
      <p className="text-sm text-app-label">
        El operativo queda «Sin cubrir» con este motivo y ya no detiene la aprobación de la Matriz. Si
        luego le asigna conductor y vehículo, la marca se quita sola.
      </p>
      <Field etiqueta="Motivo" obligatorio error={error}>
        <Textarea
          value={motivo}
          maxLength={MAXIMO_MOTIVO_SIN_CUBRIR}
          error={error !== null}
          placeholder="Ej. Ningún conductor libre de 14H00 a 18H00"
          onChange={(evento) => setMotivo(evento.target.value)}
        />
      </Field>
    </Modal>
  );
}
