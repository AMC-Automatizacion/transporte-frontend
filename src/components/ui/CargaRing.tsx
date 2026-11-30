/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · carga del personal
 * Archivo: CargaRing.tsx
 * Responsabilidad: El anillo de carga de una persona: un círculo que se llena según su índice, con
 *   el color de su nivel (baja · media · alta) y el índice con coma en el centro.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-carga-circular.md` (sección 12 de `docs/SIGOC_Design_System_Ejecucion.html`). 38 px en
 * las tarjetas y 46 px (`tamano="lg"`) en el cajón del reparto. El círculo es un `conic-gradient` del
 * color del nivel (`ds-carga-ring-<nivel>`, `ds-controles.css`); cuánto se llena es geometría
 * calculada (D8) y va en la variable `--relleno`. El nivel y el relleno los decide
 * `utils/cargaPersonal.util.ts`: este componente no calcula carga. El `title` y el nombre accesible
 * dicen «Índice 24,5 · Carga media» (regla 6: no depende del color).
 */

import type { CSSProperties, FC } from "react";

import { ayudaDeCarga, indiceConComa, rellenoDeCarga, type NivelCarga } from "../../utils/cargaPersonal.util.ts";

type CargaRingProps = {
  indice: number;
  nivel: NivelCarga;
  /** La cuota justa del puesto: la mitad del anillo (D3). */
  cuota?: number;
  /** `lg`: 46 px, en el cajón del reparto. */
  tamano?: "md" | "lg";
};

const CargaRing: FC<CargaRingProps> = ({ indice, nivel, cuota, tamano = "md" }) => {
  const ayuda = ayudaDeCarga(indice, nivel);
  // Geometría calculada (D8): el porcentaje que llena el anillo.
  const estilo = { "--relleno": `${rellenoDeCarga(indice, cuota)}%` } as CSSProperties;
  return (
    <span
      role="img"
      aria-label={ayuda}
      title={ayuda}
      data-carga={nivel}
      className={`ds-carga-ring ds-carga-ring-${nivel}${tamano === "lg" ? " ds-carga-ring-lg" : ""}`}
      style={estilo}
    >
      <span aria-hidden="true">{indiceConComa(indice)}</span>
    </span>
  );
};

export default CargaRing;
