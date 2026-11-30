/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: Card.tsx
 * Responsabilidad: La tarjeta interna de modales y cajones (sección 18 del DS): filete de la línea,
 *   radio 1rem, fondo casi blanco y la etiqueta del bloque en versalitas. Admite la acción del bloque,
 *   la marca de obligatoria, el borde rojo de lo que falta y la variante abierta (sin recuadro).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Reemplaza a `SeccionDrawer`, que queda como adaptador con su rejilla por omisión. El título es un
 * `h3` (el nombre de la sección para el lector de pantalla y para `pruebas/resumenCajon.ts`).
 *
 *   · `rejilla`: los hijos en una columna y en dos desde `md` (un campo ancho lleva `ancha`).
 *   · `obligatoria`: `*` rojo junto al título; `conFalta`: borde rojo tras intentar guardar.
 *   · `abierta`: sin recuadro ni título visible (el grupo conserva su nombre con `role="group"`);
 *     `separada` le pone el filete de arriba cuando no es el primer grupo.
 */

import { useId, type FC, type ReactNode } from "react";

export type CardProps = {
  /** La etiqueta del bloque («Resumen», «Personal y horario»). */
  titulo?: string;
  /** Una línea de contexto bajo el título. */
  descripcion?: ReactNode;
  /** Acción propia del bloque, a la derecha del título («+ Agregar»). */
  accion?: ReactNode;
  /** Rejilla de 1/2 columnas para campos. Sin ella, columna simple. */
  rejilla?: boolean;
  /** El bloque es obligatorio: `*` rojo junto al título. */
  obligatoria?: boolean;
  /** Tras intentar guardar le falta algo: borde rojo. */
  conFalta?: boolean;
  /** Sin recuadro ni título: los campos directos (el título queda como nombre del grupo). */
  abierta?: boolean;
  /** Solo con `abierta`: filete arriba (no es el primer grupo). */
  separada?: boolean;
  children: ReactNode;
};

const Card: FC<CardProps> = ({
  titulo,
  descripcion,
  accion,
  rejilla = false,
  obligatoria = false,
  conFalta = false,
  abierta = false,
  separada = false,
  children,
}) => {
  const idTitulo = useId();
  const claseRejilla = rejilla ? "grid grid-cols-1 gap-4 md:grid-cols-2" : "flex flex-col gap-3";

  if (abierta) {
    return (
      <div
        role="group"
        aria-label={titulo}
        className={`flex flex-col gap-3 ${separada ? "border-t border-[var(--app-line)] pt-3.5" : ""}`}
        data-con-falta={conFalta || undefined}
      >
        <div className={claseRejilla}>{children}</div>
      </div>
    );
  }

  const conCabecera = Boolean(titulo || descripcion || accion);

  return (
    <section
      aria-labelledby={titulo ? idTitulo : undefined}
      className="ds-card"
      data-con-falta={conFalta || undefined}
    >
      {conCabecera && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            {titulo && (
              <h3 id={idTitulo} className="ds-card-titulo">
                {titulo}
                {obligatoria && (
                  <span className="ml-1 text-error" aria-hidden="true">
                    *
                  </span>
                )}
              </h3>
            )}
            {descripcion && <p className="text-xs text-app-muted">{descripcion}</p>}
          </div>
          {accion}
        </div>
      )}
      <div className={claseRejilla}>{children}</div>
    </section>
  );
};

export default Card;
