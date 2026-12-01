/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Badge.tsx
 * Responsabilidad: La etiqueta corta que NO es un estado (un tipo, una marca, un conteo).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 12 del DS: badge sólido de daisyUI en píldora de 1.5rem, .78rem 600 (la medida la fija
 * `styles/ui/tipografia.plugin.js`). Un estado no va aquí: va en `StatusBadge`.
 *
 * Los nombres en español son los de `Insignia`, que aún escriben las pantallas:
 *   exito → success · aviso, avisoSuave → warning · error → error · info → info ·
 *   neutro → ghost · suave → outline
 * Sobre una barra azul (`BarraOscuraContexto`) toma el aspecto claro de la barra.
 *
 * CHIP DE FILTRO (2026-11-26, Flota y garajes): con `onClick` el badge es un `<button>` que se
 * prende y se apaga (`presionado` → `aria-pressed`, con anillo azul). El nombre accesible llega por
 * `aria-label` («Quitar el filtro «Sin fechas»: 17»). Sin `onClick` sigue siendo un `<span>`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useContext, type FC, type MouseEvent, type ReactNode } from "react";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import type { VarianteBadge } from "./estados.ts";

/** Los nombres de `Insignia` (fase 3 los retira). */
export type VarianteBadgeHeredada =
  | "exito"
  | "neutro"
  | "aviso"
  | "avisoSuave"
  | "suave";

export type VarianteBadgeTodas = VarianteBadge | VarianteBadgeHeredada;

const VARIANTE_DS: Record<VarianteBadgeTodas, VarianteBadge> = {
  success: "success",
  warning: "warning",
  info: "info",
  error: "error",
  primary: "primary",
  outline: "outline",
  ghost: "ghost",
  exito: "success",
  aviso: "warning",
  avisoSuave: "warning",
  neutro: "ghost",
  suave: "outline",
};

const CLASE: Record<VarianteBadge, string> = {
  success: "badge-success",
  warning: "badge-warning",
  info: "badge-info",
  error: "badge-error",
  primary: "badge-primary",
  outline: "badge-outline badge-primary",
  ghost: "badge-ghost",
};

export type BadgeProps = {
  variante: VarianteBadgeTodas;
  children: ReactNode;
  title?: string;
  /** Solo para el acomodo. */
  className?: string;
  /** Chip de filtro: el badge se pulsa (es un `<button>`). */
  onClick?: (evento: MouseEvent<HTMLButtonElement>) => void;
  /** Con `onClick`: el filtro está puesto (`aria-pressed`). */
  presionado?: boolean;
  /** Nombre accesible del chip pulsable. */
  "aria-label"?: string;
} & {
  /** Marcas `data-*` para las pruebas y los estilos de la pantalla (fase 3, área 3c). */
  [clave: `data-${string}`]: string | undefined;
};

const Badge: FC<BadgeProps> = ({
  variante,
  children,
  title,
  className,
  onClick,
  presionado,
  "aria-label": etiquetaAccesible,
  ...datos
}) => {
  const enBarra = useContext(BarraOscuraContexto);
  const clase = enBarra ? "app-insignia-barra" : CLASE[VARIANTE_DS[variante]];
  if (onClick) {
    return (
      <button
        {...datos}
        type="button"
        aria-pressed={presionado ?? false}
        aria-label={etiquetaAccesible}
        title={title}
        onClick={onClick}
        className={["badge ds-badge ds-badge-boton whitespace-nowrap", clase, className ?? ""]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </button>
    );
  }
  return (
    <span
      {...datos}
      className={["badge ds-badge whitespace-nowrap", clase, className ?? ""].filter(Boolean).join(" ")}
      title={title}
    >
      {children}
    </span>
  );
};

export default Badge;
