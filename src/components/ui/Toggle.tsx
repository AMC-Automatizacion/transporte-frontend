/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Toggle.tsx
 * Responsabilidad: El interruptor de 42 × 24 con su texto y, si hace falta, su descripción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 09 del DS: apagado en `base-300`, encendido en azul, perilla blanca. Es una casilla
 * nativa con `role="switch"`: Espacio la alterna y el lector anuncia «activado / desactivado».
 * Reemplaza a `toggle-sm` y a `.app-interruptor`. Apagado, el motivo va al `Tooltip`.
 */

import type { ComponentProps, FC, ReactNode } from "react";

import Tooltip from "./Tooltip.tsx";

export type ToggleProps = Omit<ComponentProps<"input">, "type" | "disabled" | "className"> & {
  etiqueta?: ReactNode;
  /** Una segunda línea bajo la etiqueta (qué hace el interruptor). */
  descripcion?: ReactNode;
  deshabilitado?: boolean;
  /** Por qué está apagado; lo apaga y va al tooltip. */
  motivoDeshabilitado?: string | null;
  /** Solo para el acomodo de la fila. */
  className?: string;
};

const Toggle: FC<ToggleProps> = ({
  etiqueta,
  descripcion,
  deshabilitado = false,
  motivoDeshabilitado,
  className,
  ...nativos
}) => {
  const apagado = deshabilitado || Boolean(motivoDeshabilitado);
  const interruptor = (
    <input
      {...nativos}
      type="checkbox"
      role="switch"
      disabled={apagado}
      className="ds-toggle"
    />
  );
  const fila = etiqueta ? (
    <label className={["ds-check-fila", className ?? ""].filter(Boolean).join(" ")}>
      {interruptor}
      <span className="flex min-w-0 flex-col">
        <span>{etiqueta}</span>
        {descripcion && <span className="ds-field-ayuda">{descripcion}</span>}
      </span>
    </label>
  ) : (
    interruptor
  );
  return <Tooltip texto={motivoDeshabilitado}>{fila}</Tooltip>;
};

export default Toggle;
