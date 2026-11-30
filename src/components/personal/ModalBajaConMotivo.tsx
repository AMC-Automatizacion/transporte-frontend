/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: ModalBajaConMotivo.tsx
 * Responsabilidad: Confirmar la baja lógica de una ficha EXIGIENDO un motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-30
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA BAJA YA NO SE CONFIRMA A SECAS: pide un MOTIVO. Es un `select` de códigos fijos
 * (fin de contrato / renuncia / traslado / otro) y, SOLO cuando el motivo es «Otro», un
 * detalle libre OBLIGATORIO.
 *
 * El texto recuerda que la baja es LÓGICA —la ficha no se borra, su histórico sobrevive—. Los
 * errores van por campo y en palabras (regla 6), y solo tras el primer intento; nada depende solo
 * del color. Los campos son `ui/Field` con `Select` y `Textarea` (Design System, 2026-11-26).
 *
 * MENSAJES ESTÁNDAR (2026-10-16). Es un `ConfirmDialog` de PELIGRO con el motivo en su espacio
 * corto (`children`): es el único mensaje con campos, porque el motivo es parte de la decisión.
 * `validar` detiene el envío sin cerrar mientras falte el motivo; si el servidor rechaza la baja,
 * el MISMO modal pasa a error con su mensaje.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC } from "react";

import ConfirmDialog from "../ui/ConfirmDialog.tsx";
import Field from "../ui/Field.tsx";
import Select from "../ui/Select.tsx";
import Textarea from "../ui/Textarea.tsx";
import type {
  BajaFuncionario,
  Funcionario,
  MotivoBaja,
} from "../../interfaces/Personal.ts";
import { NOMBRE_MOTIVO_BAJA, nombreCompleto } from "../../utils/personal.util.ts";

type ModalBajaConMotivoProps = {
  abierto: boolean;
  funcionario: Funcionario | null;
  /** Da de baja. Si el servidor la rechaza, lanza: el error se muestra en el mismo modal. */
  onConfirmar: (baja: BajaFuncionario) => Promise<void>;
  onCancelar: () => void;
};

const MOTIVOS = Object.keys(NOMBRE_MOTIVO_BAJA) as MotivoBaja[];

const ModalBajaConMotivo: FC<ModalBajaConMotivoProps> = ({
  abierto,
  funcionario,
  onConfirmar,
  onCancelar,
}) => {
  // Arranca limpio en cada apertura: la página remonta el modal con `key` por ficha, así que el
  // estado inicial («sin motivo») basta y no hace falta un efecto que lo reponga.
  const [motivo, setMotivo] = useState<MotivoBaja | "">("");
  const [detalle, setDetalle] = useState("");
  const [intento, setIntento] = useState(false);

  if (!abierto || !funcionario) return null;

  const faltaMotivo = motivo === "";
  const faltaDetalle = motivo === "OTRO" && detalle.trim() === "";
  const errorMotivo = intento && faltaMotivo ? "Indique el motivo de la baja." : "";
  const errorDetalle =
    intento && faltaDetalle ? "Con motivo «Otro», escriba el detalle." : "";

  const validar = () => {
    setIntento(true);
    return !faltaMotivo && !faltaDetalle;
  };

  return (
    <ConfirmDialog
      variante="peligro"
      titulo={`¿Desactivar a ${nombreCompleto(funcionario)}?`}
      mensaje="Dejará de aparecer para asignar a operativos. Su historial se conserva y puede activarse después."
      textoPrincipal="Desactivar"
      tituloError="No se pudo desactivar"
      validar={validar}
      onPrincipal={() =>
        onConfirmar({
          motivo: motivo as MotivoBaja,
          detalle: motivo === "OTRO" ? detalle.trim() : undefined,
        })
      }
      onSecundario={onCancelar}
    >
      <div className="flex flex-col gap-3">
        <Field etiqueta="Motivo de la baja" obligatorio error={errorMotivo || null} anunciarError>
          <Select
            aria-label="Motivo de la baja"
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value as MotivoBaja | "")}
          >
            <option value="">Seleccione un motivo…</option>
            {MOTIVOS.map((codigo) => (
              <option key={codigo} value={codigo}>
                {NOMBRE_MOTIVO_BAJA[codigo]}
              </option>
            ))}
          </Select>
        </Field>

        {/* El detalle solo aparece —y solo es obligatorio— con «Otro». */}
        {motivo === "OTRO" && (
          <Field etiqueta="Detalle" obligatorio error={errorDetalle || null} anunciarError>
            <Textarea
              aria-label="Detalle del motivo de la baja"
              rows={2}
              value={detalle}
              onChange={(evento) => setDetalle(evento.target.value)}
            />
          </Field>
        )}
      </div>
    </ConfirmDialog>
  );
};

export default ModalBajaConMotivo;
