/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Cajón lateral
 * Archivo: SeccionDrawer.tsx
 * Responsabilidad: La tarjeta de sección del cajón estándar: título legible, sin número, y una
 *                  rejilla de dos columnas desde `md` para sus campos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-15
 *
 * Los cajones titulaban sus secciones de cinco maneras —«1 · Identificación», `h3`, `h4`, versalita
 * de 12 px— y la de «Editar operativo» con `app-section-heading`, que es para cabeceras AZULES y
 * sobre el panel blanco salía casi blanca. Aquí hay una sola: `h3` de 14 px en `text-app-strong`.
 *
 * `rejilla` (por omisión) pone los hijos en una o dos columnas; un campo que debe ocupar las dos
 * lleva `ancha` en `CampoDrawer`. Sin rejilla, los hijos van en columna (listas, tablas).
 */

import { useId, type FC, type ReactNode } from "react";

type SeccionDrawerProps = {
  titulo: string;
  /** Una línea de contexto bajo el título. */
  descripcion?: ReactNode;
  /** Acción propia de la sección, a la derecha del título («Registrar», «+ Agregar»). */
  accion?: ReactNode;
  /** Rejilla de 1/2 columnas para campos (por omisión). Sin ella, columna simple. */
  rejilla?: boolean;
  children: ReactNode;
};

const SeccionDrawer: FC<SeccionDrawerProps> = ({
  titulo,
  descripcion,
  accion,
  rejilla = true,
  children,
}) => {
  const idTitulo = useId();

  return (
    <section
      aria-labelledby={idTitulo}
      className="flex flex-col gap-3 rounded-xl border border-base-300 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id={idTitulo} className="text-sm font-semibold text-app-strong">
            {titulo}
          </h3>
          {descripcion && <p className="text-xs text-app-muted">{descripcion}</p>}
        </div>
        {accion}
      </div>
      <div
        className={rejilla ? "grid grid-cols-1 gap-4 md:grid-cols-2" : "flex flex-col gap-3"}
      >
        {children}
      </div>
    </section>
  );
};

export default SeccionDrawer;
