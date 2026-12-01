/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Checkbox.tsx
 * Responsabilidad: La casilla con su texto: toda la fila la marca y el apagado dice su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 09 del DS: casilla nativa de 18 px en el azul del tema. La fila es un `<label>`, así que
 * el texto también la marca. Apagada, el motivo va al `Tooltip`.
 */

import type { ComponentProps, FC, ReactNode } from "react";

import Tooltip from "./Tooltip.tsx";

export type CheckboxProps = Omit<ComponentProps<"input">, "type" | "disabled" | "className"> & {
  etiqueta?: ReactNode;
  deshabilitado?: boolean;
  /** Por qué está apagada; la apaga y va al tooltip. */
  motivoDeshabilitado?: string | null;
  /** Solo para el acomodo de la fila. */
  className?: string;
};

const Checkbox: FC<CheckboxProps> = ({
  etiqueta,
  deshabilitado = false,
  motivoDeshabilitado,
  className,
  ...nativos
}) => {
  const apagada = deshabilitado || Boolean(motivoDeshabilitado);
  const casilla = <input {...nativos} type="checkbox" disabled={apagada} className="ds-check" />;
  const fila = etiqueta ? (
    <label className={["ds-check-fila", className ?? ""].filter(Boolean).join(" ")}>
      {casilla}
      <span>{etiqueta}</span>
    </label>
  ) : (
    casilla
  );
  return <Tooltip texto={motivoDeshabilitado}>{fila}</Tooltip>;
};

export default Checkbox;
