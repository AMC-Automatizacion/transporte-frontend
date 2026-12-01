/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Textarea.tsx
 * Responsabilidad: El área de texto nativa con el aspecto del DS (radio .5rem, 80 px de alto mínimo).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Es un `<textarea>` de daisyUI (`textarea`); `error` le pone el borde rojo y `aria-invalid`.
 */

import type { ComponentProps, FC } from "react";

export type TextareaProps = ComponentProps<"textarea"> & {
  error?: boolean;
};

const Textarea: FC<TextareaProps> = ({ error = false, className, rows = 3, ...nativos }) => (
  <textarea
    {...nativos}
    rows={rows}
    aria-invalid={nativos["aria-invalid"] ?? (error || undefined)}
    className={["textarea w-full", error ? "textarea-error" : "", className ?? ""]
      .filter(Boolean)
      .join(" ")}
  />
);

export default Textarea;
