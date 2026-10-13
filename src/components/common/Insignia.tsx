/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Distintivos
 * Archivo: Insignia.tsx
 * Responsabilidad: Pintar un distintivo corto (estado, resumen o aviso) con un único estilo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-13
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL COMPONENTE ÚNICO DE BADGE que pidió el rediseño de «Formularios del cuadro» (2026-10-13):
 * Vigente / Inactivo, las etiquetas de comportamiento y «⚠ Sin áreas» salen todas de aquí, con la
 * misma estructura de clases, y solo cambia la variante. El tratamiento tenue de `badge-success` y
 * `badge-warning` lo da `ui/tipografia.plugin.js`; el neutro es `badge-ghost`. La variante `suave`
 * (2026-10-13: las etiquetas de comportamiento salían en azul sólido con `badge-info`) es azul
 * claro con texto azul oscuro a 11 px, con sus tokens claro/oscuro, también en el plugin.
 *
 * El texto es la señal (regla 6): el color acompaña. `title` es opcional, para ampliar lo que el
 * distintivo resume (p. ej. «N áreas» con la lista).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

export type VarianteInsignia = "exito" | "neutro" | "aviso" | "suave";

const CLASE_VARIANTE: Record<VarianteInsignia, string> = {
  exito: "badge-success badge-outline",
  neutro: "badge-ghost",
  aviso: "badge-warning",
  suave: "app-insignia-suave",
};

type InsigniaProps = {
  variante: VarianteInsignia;
  children: ReactNode;
  title?: string;
  /** Clases de más para un caso puntual (p. ej. el relleno de «Sin conductor»). */
  className?: string;
};

const Insignia: FC<InsigniaProps> = ({ variante, children, title, className }) => (
  <span
    className={`badge badge-sm ${CLASE_VARIANTE[variante]}${className ? ` ${className}` : ""}`}
    title={title}
  >
    {children}
  </span>
);

export default Insignia;
