/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · tablas completas
 * Archivo: Celda.tsx
 * Responsabilidad: Las partes de las celdas de las tablas: el dato principal y, debajo, sus líneas
 *   secundarias (12,5 px muted), sin recortar nada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-tablas-completas.md` (referencia `docs/Prototipo_Tabla_Completa.html`): para que la
 * tabla entre en el panel sin scroll, los datos relacionados van en la misma celda, uno debajo del
 * otro. Nada se acorta: las celdas van en varias líneas y la fila crece. El aspecto vive en
 * `tables.css`.
 *
 * | Parte | Cómo se ve |
 * |---|---|
 * | `CeldaId` | Monoespaciada, una línea |
 * | `LineaSecundaria` | 12,5 px muted, debajo del dato; con `rotulo` («Tel.») en versalita |
 * | `CeldaHorario` | «08H00 a 16H30» en una línea (operativos, 2026-12-04); el 12 h, en dos líneas |
 * | `CeldaPersona` | El nombre y, debajo, el cargo |
 * | `CeldaNumero` | Cifras tabulares |
 * | `PuntoDeColor` | El punto del color del formulario (lo manda el servidor, D8) |
 */

import type { FC, ReactNode } from "react";

/** Monoespaciada, una línea. */
export const CeldaId: FC<{ children: ReactNode; className?: string }> = ({ children, className }) => (
  <span className={["ds-celda-id", className ?? ""].filter(Boolean).join(" ")}>{children}</span>
);

/** Una línea secundaria (12,5 px muted) debajo del dato principal; con `rotulo`, «TEL. 0989…». */
export const LineaSecundaria: FC<{ children: ReactNode; rotulo?: string; className?: string }> = ({
  children,
  rotulo,
  className,
}) => (
  <span className={["ds-celda-sub", className ?? ""].filter(Boolean).join(" ")}>
    {rotulo && <span className="ds-celda-rotulo">{rotulo}</span>}
    {children}
  </span>
);

/**
 * El horario de la celda, sin partirse (`ds-sin-salto`). El de los operativos («08H00 a 16H30»,
 * 2026-12-04) va en una línea; el texto en 12 h con raya («8:00 AM – 4:00 PM», Órdenes) sigue en dos
 * líneas fijas: «8:00 AM –» / «4:00 PM».
 */
export const CeldaHorario: FC<{ horario: string; className?: string }> = ({ horario, className }) => {
  const [inicio, fin] = horario.split(" – ");
  return (
    <span className={["ds-celda-num ds-sin-salto block", className ?? ""].filter(Boolean).join(" ")}>
      {fin === undefined ? (
        horario
      ) : (
        <>
          <span className="block">{inicio} –</span>
          <span className="block">{fin}</span>
        </>
      )}
    </span>
  );
};

/** El nombre y, debajo, el cargo (sin cargo, solo el nombre). */
export const CeldaPersona: FC<{
  nombre: string;
  cargo?: string | null;
  /** Lo que se pinta en lugar del nombre (un enlace, un botón, la negrita). */
  children?: ReactNode;
}> = ({ nombre, cargo, children }) => (
  <span className="block">
    <span className="block">{children ?? nombre}</span>
    {cargo && <LineaSecundaria>{cargo}</LineaSecundaria>}
  </span>
);

/** Teléfono, hora o cantidad, con cifras tabulares. */
export const CeldaNumero: FC<{ children: ReactNode; className?: string }> = ({ children, className }) => (
  <span className={["ds-celda-num", className ?? ""].filter(Boolean).join(" ")}>{children}</span>
);

/** El punto del color del formulario; el color lo manda el servidor (D8, regla 3). */
export const PuntoDeColor: FC<{ color: string }> = ({ color }) => (
  <span aria-hidden="true" className="ds-celda-punto" style={{ backgroundColor: color }} />
);
