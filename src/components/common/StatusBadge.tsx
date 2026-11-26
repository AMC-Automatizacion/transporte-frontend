/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Sistema de diseño
 * Archivo: StatusBadge.tsx
 * Responsabilidad: Pintar un estado con su familia, su icono y su texto, del diccionario único.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * Reemplaza a `badge badge-sm ${colorEstado(...)}` en las tablas y los encabezados: el aspecto de
 * cada estado lo decide `estadoVisual` (`utils/estadoVisual.util.ts`), en un solo sitio. El icono
 * va aparte y oculto al lector de pantalla: el texto ya lo dice (regla 6).
 */

import type { FC } from "react";

import Insignia from "./Insignia.tsx";
import { estadoVisual } from "../../utils/estadoVisual.util.ts";

type StatusBadgeProps = {
  /** El estado en palabras, como lo lee la persona («Pendiente», «Aprobado y firmado»). */
  estado: string;
  title?: string;
  className?: string;
};

const StatusBadge: FC<StatusBadgeProps> = ({ estado, title, className }) => {
  const { variante, icono } = estadoVisual(estado);
  return (
    <Insignia
      variante={variante}
      title={title}
      className={`gap-1 whitespace-nowrap${className ? ` ${className}` : ""}`}
    >
      <span aria-hidden="true" data-icono-estado>
        {icono}
      </span>
      <span>{estado}</span>
    </Insignia>
  );
};

export default StatusBadge;
