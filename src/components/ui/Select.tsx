/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Select.tsx
 * Responsabilidad: La lista desplegable nativa con el aspecto del DS (2.5rem, radio .5rem).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Es un `<select>` de daisyUI (`select`); `error` le pone el borde rojo y `aria-invalid`.
 */

import type { ComponentProps, FC } from "react";

export type SelectProps = ComponentProps<"select"> & {
  error?: boolean;
  /** Compacto (2rem): filtros y filas. */
  compacto?: boolean;
};

const Select: FC<SelectProps> = ({
  error = false,
  compacto = false,
  className,
  children,
  ...nativos
}) => (
  <select
    {...nativos}
    aria-invalid={nativos["aria-invalid"] ?? (error || undefined)}
    className={[
      "select w-full",
      compacto ? "select-sm" : "",
      error ? "select-error" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    {children}
  </select>
);

export default Select;
