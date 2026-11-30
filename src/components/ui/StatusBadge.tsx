/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: StatusBadge.tsx
 * Responsabilidad: Pintar un estado con su símbolo y su palabra, en la variante del diccionario único.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * La variante sale de `ui/estados.ts`; ninguna pantalla elige el color de un estado. El símbolo
 * es decorativo (el texto ya lo dice). Un estado nunca tiene aspecto de enlace.
 */

import type { FC } from "react";

import Badge from "./Badge.tsx";
import { estadoVisual } from "./estados.ts";

export type StatusBadgeProps = {
  /** El estado en palabras, como lo lee la persona («Pendiente», «Aprobado y firmado»). */
  estado: string;
  title?: string;
  /** Solo para el acomodo. */
  className?: string;
};

const StatusBadge: FC<StatusBadgeProps> = ({ estado, title, className }) => {
  const { variante, icono } = estadoVisual(estado);
  return (
    <Badge variante={variante} title={title} className={className}>
      <span aria-hidden="true" data-icono-estado>
        {icono}
      </span>
      <span>{estado}</span>
    </Badge>
  );
};

export default StatusBadge;
