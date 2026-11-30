/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Input.tsx
 * Responsabilidad: El campo de texto nativo con el aspecto del DS (2.5rem, radio .5rem, foco azul).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Es un `<input>` de daisyUI (`input`); `error` le pone el borde rojo y `aria-invalid`. El foco y
 * el borde de error salen de `styles/ui/ds-controles.css`. Va dentro de `Field`.
 */

import type { ComponentProps, FC } from "react";

export type InputProps = ComponentProps<"input"> & {
  error?: boolean;
  /** Compacto (2rem): filtros y filas. */
  compacto?: boolean;
};

const Input: FC<InputProps> = ({ error = false, compacto = false, className, ...nativos }) => (
  <input
    {...nativos}
    aria-invalid={nativos["aria-invalid"] ?? (error || undefined)}
    className={[
      "input w-full",
      compacto ? "input-sm" : "",
      error ? "input-error" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
  />
);

export default Input;
