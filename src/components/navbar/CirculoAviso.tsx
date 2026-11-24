/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: CirculoAviso.tsx
 * Responsabilidad: El icono circular de un aviso con el color tenue de su tipo, para el panel de la
 *   campana y «Todas las notificaciones».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Salió de `ListaCampana` con el ciclo de vida (2026-11-19): lo usan el panel y la tabla de «Ver
 * todas». El símbolo es decorativo (`aria-hidden`): el título del aviso ya dice lo ocurrido (regla 6).
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan §3 A3): un solo tamaño, 30 px con el
 * símbolo a 13 px en negrita. Los anteriores plegados ya no llevan círculo: van con el símbolo en
 * línea, como en el prototipo.
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md` F3
 * y F4): dos tamaños. `md` (30 px, por omisión) en las tarjetas de «Requiere su atención» y en «Ver
 * todas»; `sm` (22 px, símbolo a 11 px) en las filas compactas y en los íconos apilados de «Anteriores».
 */

import type { FC } from "react";

import { clasesDelCirculo, ICONO_EVENTO, type TipoIcono } from "../../utils/iconoEvento.util.ts";

type CirculoAvisoProps = {
  tipo: TipoIcono;
  tamano?: "md" | "sm";
  /** Clases extra (el borde blanco de los íconos apilados). */
  className?: string;
};

const TAMANOS = {
  md: "size-7.5 text-13",
  sm: "size-5.5 text-11",
} as const;

const CirculoAviso: FC<CirculoAvisoProps> = ({ tipo, tamano = "md", className = "" }) => {
  const icono = ICONO_EVENTO[tipo];
  return (
    <span
      aria-hidden="true"
      data-tipo-aviso={tipo}
      data-tamano={tamano}
      className={`flex shrink-0 items-center justify-center rounded-badge border font-bold ${TAMANOS[tamano]} ${clasesDelCirculo(icono.familia)} ${className}`}
    >
      {icono.simbolo}
    </span>
  );
};

export default CirculoAviso;
