/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: EncabezadoPaso.tsx
 * Responsabilidad: El círculo numerado de un paso (azul) que pasa a ✓ verde cuando el paso está
 *   completo, con su título. La señal no depende solo del color: el ✓ reemplaza al número.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 */

import type { FC, ReactNode } from "react";

type NumeroPasoProps = {
  numero: number;
  completo: boolean;
  /** El paso opcional (Observaciones) va en gris y nunca se marca. */
  opcional?: boolean;
};

/** Solo el círculo: la fila 1 lleva dos («1 Horario · 2 Datos del operativo»). */
export const NumeroPaso: FC<NumeroPasoProps> = ({ numero, completo, opcional = false }) => (
  <span
    aria-hidden="true"
    data-paso-numero={numero}
    data-completo={completo || undefined}
    className={`inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
      opcional
        ? "bg-[var(--color-ayuda)]"
        : completo
          ? "bg-[var(--app-exito-relleno)]"
          : "bg-secondary"
    }`}
  >
    {completo && !opcional ? "✓" : numero}
  </span>
);

type EncabezadoPasoProps = NumeroPasoProps & {
  titulo: string;
  /** Lo que va a la derecha del título (contadores, insignias, botones). */
  children?: ReactNode;
};

const EncabezadoPaso: FC<EncabezadoPasoProps> = ({ titulo, children, ...numero }) => (
  <div className="flex flex-wrap items-center gap-2.5 rounded-t-card border-b border-base-200 bg-base-200/40 px-3 py-2">
    <NumeroPaso {...numero} />
    <h3 className="text-sm font-semibold text-secondary">
      {titulo}
      {/* Para el lector de pantalla: el ✓ del círculo es solo visual. */}
      <span className="sr-only">{numero.completo && !numero.opcional ? " (completo)" : ""}</span>
    </h3>
    {children}
  </div>
);

export default EncabezadoPaso;
