/**
 * App: Cuadro de Colores
 * Módulo: Cuadro
 * Feature: Transporte requerido
 * Archivo: useConfirmarLiberacion.tsx
 * Responsabilidad: Pedir confirmación antes de liberar el transporte de un operativo al cambiar su tipo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA PANTALLA NO SABE SI HAY TRANSPORTE ASIGNADO: SE LO PREGUNTA AL SERVIDOR (2026-10-07).
 *
 * Con la planificación por tramos, un operativo puede tener conductor en un tramo aunque su estado
 * siga «pendiente», y eso solo lo sabe el servidor. Por eso no se adivina: se guarda normal y, si
 * responde 409 con `CAMBIO_TIPO_CON_TRANSPORTE`, se muestra SU mensaje (regla 7) en una confirmación;
 * con «Sí» se reenvía lo mismo con `confirmarLiberacion: true` y el servidor libera la asignación y
 * deja el aviso «Transporte liberado» a la DAF. Con «No», no se guarda nada y la captura sigue.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useRef, useState, type ReactNode } from "react";

import ModalConfirmacion from "../components/common/ModalConfirmacion.tsx";
import { presentarError } from "../utils/errorApi.util.ts";

export const CODIGO_CAMBIO_TIPO_CON_TRANSPORTE = "CAMBIO_TIPO_CON_TRANSPORTE";

export interface ConfirmarLiberacion {
  /**
   * Ejecuta el guardado; si el servidor pide confirmar la liberación, pregunta y lo reintenta.
   * Devuelve `null` si quien edita decidió NO cambiar el tipo (no se guardó nada).
   */
  ejecutar: <T>(guardar: (confirmarLiberacion: boolean) => Promise<T>) => Promise<T | null>;
  modal: ReactNode;
}

export const useConfirmarLiberacion = (): ConfirmarLiberacion => {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const resolver = useRef<((si: boolean) => void) | null>(null);

  const preguntar = (texto: string) =>
    new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setMensaje(texto);
    });

  const responder = (si: boolean) => {
    resolver.current?.(si);
    resolver.current = null;
    setMensaje(null);
  };

  const ejecutar = useCallback(
    async <T,>(guardar: (confirmarLiberacion: boolean) => Promise<T>): Promise<T | null> => {
      try {
        return await guardar(false);
      } catch (fallo: unknown) {
        const error = presentarError(fallo);
        if (error.codigo !== CODIGO_CAMBIO_TIPO_CON_TRANSPORTE) throw fallo;
        const si = await preguntar(error.mensaje);
        if (!si) return null;
        return guardar(true);
      }
    },
    [],
  );

  return {
    ejecutar,
    modal: (
      <ModalConfirmacion
        abierto={mensaje !== null}
        titulo="¿Liberar el transporte asignado?"
        mensaje={mensaje ?? ""}
        textoSi="Sí, cambiar y liberar"
        textoNo="No cambiar"
        onConfirmar={() => responder(true)}
        onCancelar={() => responder(false)}
      />
    ),
  };
};
