/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ModalButton.tsx
 * Responsabilidad: El botón del pie de los modales y cajones, con el color de su acción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 08 del DS, «Botones de modal»: mínimo 8.5rem × 2.6875rem, radio .85rem, .93rem 700.
 * Cancelar en rojo a la izquierda; el principal a la derecha con el color de su acción (azul
 * guardar, verde firmar o aprobar, rojo eliminar). Misma conducta de apagado que `Button`.
 */

import type { FC, MouseEvent, ReactNode, Ref } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import { clasesBotonModal, type AccionModal } from "./clasesBoton.ts";

export type ModalButtonProps = {
  accion: AccionModal;
  icono?: NombreIcono;
  cargando?: boolean;
  deshabilitado?: boolean;
  /** Por qué está apagado: va al `title` y lo apaga. */
  motivoDeshabilitado?: string | null;
  type?: "button" | "submit";
  /** El `id` del formulario que envía (pie de un cajón fuera del `<form>`). */
  form?: string;
  onClick?: (evento: MouseEvent<HTMLButtonElement>) => void;
  /** Se llama en lugar de `onClick` cuando está apagado (no mientras carga). */
  onClickApagado?: () => void;
  children: ReactNode;
  /** Solo para el acomodo. */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

const ModalButton: FC<ModalButtonProps> = ({
  accion,
  icono,
  cargando = false,
  deshabilitado = false,
  motivoDeshabilitado,
  type = "button",
  form,
  onClick,
  onClickApagado,
  children,
  className,
  ref,
}) => {
  const apagado = deshabilitado || Boolean(motivoDeshabilitado) || cargando;
  return (
    <button
      ref={ref}
      type={type}
      form={form}
      data-accion={accion}
      className={[clasesBotonModal(accion), className ?? ""].filter(Boolean).join(" ")}
      title={motivoDeshabilitado ?? undefined}
      aria-disabled={apagado || undefined}
      aria-busy={cargando || undefined}
      onClick={(evento) => {
        if (apagado) {
          evento.preventDefault();
          if (!cargando) onClickApagado?.();
          return;
        }
        onClick?.(evento);
      }}
    >
      {cargando ? (
        <span className="loading loading-spinner loading-sm" aria-hidden="true" />
      ) : (
        icono && <Iconos nombre={icono} />
      )}
      {children}
    </button>
  );
};

export default ModalButton;
