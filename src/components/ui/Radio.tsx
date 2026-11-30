/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Radio.tsx
 * Responsabilidad: La opción única con su texto: toda la fila la elige y el apagado dice su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 09 del DS: opción nativa de 18 px en el azul del tema. Las flechas recorren el grupo
 * (mismo `name`) como en cualquier `radio` nativo.
 */

import type { ComponentProps, FC, ReactNode } from "react";

import Tooltip from "./Tooltip.tsx";

export type RadioProps = Omit<ComponentProps<"input">, "type" | "disabled" | "className"> & {
  etiqueta?: ReactNode;
  deshabilitado?: boolean;
  /** Por qué está apagada; la apaga y va al tooltip. */
  motivoDeshabilitado?: string | null;
  /** Solo para el acomodo de la fila. */
  className?: string;
};

const Radio: FC<RadioProps> = ({
  etiqueta,
  deshabilitado = false,
  motivoDeshabilitado,
  className,
  ...nativos
}) => {
  const apagada = deshabilitado || Boolean(motivoDeshabilitado);
  const opcion = <input {...nativos} type="radio" disabled={apagada} className="ds-check" />;
  const fila = etiqueta ? (
    <label className={["ds-check-fila", className ?? ""].filter(Boolean).join(" ")}>
      {opcion}
      <span>{etiqueta}</span>
    </label>
  ) : (
    opcion
  );
  return <Tooltip texto={motivoDeshabilitado}>{fila}</Tooltip>;
};

export default Radio;
