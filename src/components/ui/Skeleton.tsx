/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Skeleton.tsx
 * Responsabilidad: Las barras que ocupan el sitio del contenido mientras carga.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 14 del DS: barras de 14 px, radio 6 px, brillo de 1,2 s (quieto si la persona redujo
 * el movimiento). `filas` × `columnas` (hasta 6); el ancho de las barras cambia de fila en fila para
 * que se lea como texto. Se anuncia una sola vez «Cargando…».
 */

import type { FC } from "react";

/** Anchos que se repiten por fila, para que no parezca una rejilla. */
const ANCHOS = ["w-full", "w-11/12", "w-4/5", "w-3/4", "w-2/3"];

/** La rejilla por número de columnas (clases enteras: Tailwind no ve las armadas). */
const REJILLA = ["grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4", "grid-cols-5", "grid-cols-6"];

export type SkeletonProps = {
  filas?: number;
  columnas?: number;
  /** Lo que lee el lector de pantalla. */
  etiqueta?: string;
  /** Solo para el acomodo. */
  className?: string;
};

const Skeleton: FC<SkeletonProps> = ({
  filas = 4,
  columnas = 1,
  etiqueta = "Cargando…",
  className,
}) => (
  <div
    role="status"
    aria-busy="true"
    className={["grid gap-3", REJILLA[Math.min(Math.max(columnas, 1), 6) - 1], className ?? ""]
      .filter(Boolean)
      .join(" ")}
  >
    <span className="sr-only">{etiqueta}</span>
    {Array.from({ length: filas * columnas }, (_, indice) => (
      <div
        key={indice}
        aria-hidden="true"
        data-skeleton
        className={`ds-skeleton ${ANCHOS[Math.floor(indice / columnas) % ANCHOS.length]}`}
      />
    ))}
  </div>
);

export default Skeleton;
