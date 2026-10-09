/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: ModalReactivarFicha.tsx
 * Responsabilidad: Confirmar el reingreso de una ficha dada de baja.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * HASTA EL 2026-10-08 REACTIVAR NO PEDÍA CONFIRMACIÓN («es reversible y no destruye nada»). El
 * rediseño la pide, en el mismo formato que la baja —título con el nombre, cabecera blanca—, porque
 * reactivar vuelve a ofrecer a la persona en los desplegables de TODOS los formularios, y un clic
 * suelto en el «⋮» no debería bastar para eso. Botón de éxito con contorno (`btn-outline
 * btn-success`), gemelo del de peligro de la baja.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import MarcoModal from "../common/MarcoModal.tsx";
import type { Funcionario } from "../../interfaces/Personal.ts";
import { nombreCompleto } from "../../utils/personal.util.ts";

type ModalReactivarFichaProps = {
  funcionario: Funcionario | null;
  procesando: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

const ModalReactivarFicha: FC<ModalReactivarFichaProps> = ({
  funcionario,
  procesando,
  onConfirmar,
  onCancelar,
}) => {
  if (!funcionario) return null;
  const nombre = nombreCompleto(funcionario);

  return (
    <MarcoModal
      abierto
      etiqueta={`¿Reactivar a ${nombre}?`}
      onCerrar={procesando ? undefined : onCancelar}
      cabecera={
        <div className="flex items-start gap-3">
          <h3 className="min-w-0 flex-1 text-lg font-semibold">
            ¿Reactivar a {nombre}?
          </h3>
          {!procesando && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              aria-label="Cerrar"
              onClick={onCancelar}
            >
              ✕
            </button>
          )}
        </div>
      }
      pie={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCancelar}
            disabled={procesando}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-outline btn-success btn-sm"
            onClick={onConfirmar}
            disabled={procesando}
          >
            {procesando ? (
              <>
                <span
                  className="loading loading-spinner loading-sm"
                  aria-hidden="true"
                />
                Reactivando…
              </>
            ) : (
              "Reactivar"
            )}
          </button>
        </div>
      }
    >
      <p className="text-sm">
        Volverá a aparecer para asignar a operativos, con su historial intacto.
      </p>
    </MarcoModal>
  );
};

export default ModalReactivarFicha;
