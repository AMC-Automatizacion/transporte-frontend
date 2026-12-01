/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Ventanas y parámetros
 * Archivo: BarraFranja24h.tsx
 * Responsabilidad: Pintar en una barra de medianoche a medianoche la franja en que un rol puede cargar y
 *                  la marca de «ahora».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-24
 *
 * GEOMETRÍA CALCULADA EN `style` (D8 del DS): la posición y el ancho de cada tramo, de cada marca y
 * de la línea de «ahora». Todo lo demás —el ancho mínimo, el rayado de «Sin restricción»
 * (`ds-franja-rayada`, en `styles/ui/ds-datos.css`), el centrado de las etiquetas— va en clases.
 * No depende del color (regla 6): el `aria-label` dice la franja y la hora con palabras, y la celda
 * de al lado repite el estado.
 *
 * AJUSTES (2026-10-24):
 *   · la pista es `bg-base-300`: con `bg-base-200` desaparecía en las filas sombreadas;
 *   · «Sin restricción» se pinta LLENA con un rayado gris claro y el tooltip «Todo el día»;
 *   · las etiquetas se CENTRAN sobre su hora (0, 25, 50, 75 y 100 %), con una rayita en la pista
 *     (desde el 2026-11-27 las de los extremos se apoyan hacia dentro: nada sale de la celda);
 *     el `px-3` del contenedor deja sitio a la primera y a la última.
 *   · desde el 2026-11-26 se leen en 12 h («12 AM, 6 AM, 12 PM, 6 PM, 12 AM», `horaRegla12`, D2);
 *     antes, «00H…24H».
 */

import type { FC } from "react";

import { horaRegla12 } from "../../utils/horario.util.ts";
import Tooltip from "../ui/Tooltip.tsx";

const MINUTOS_POR_DIA = 24 * 60;
// La última marca es la medianoche del final del día: se lee como la primera.
const MARCAS = [
  { hora: "00:00", en: 0 },
  { hora: "06:00", en: 25 },
  { hora: "12:00", en: 50 },
  { hora: "18:00", en: 75 },
  { hora: "00:00", en: 100 },
].map(({ hora, en }) => ({ texto: horaRegla12(hora), en }));

const porcentaje = (minutos: number): string =>
  `${(minutos / MINUTOS_POR_DIA) * 100}%`;

type BarraFranja24hProps = {
  /** Tramos permitidos, en minutos [inicio, fin). */
  franjas: [number, number][];
  /** Sin restricción: la barra va llena y rayada. */
  todoElDia?: boolean;
  /** Minutos del día en la zona de la ventana. */
  ahora: number;
  /** La franja y la hora en palabras, para el lector de pantalla. */
  descripcion: string;
};

const BarraFranja24h: FC<BarraFranja24hProps> = ({
  franjas,
  todoElDia = false,
  ahora,
  descripcion,
}) => {
  const barra = (
    <div
      className="flex w-full min-w-40 flex-col gap-1 px-3"
      role="img"
      aria-label={descripcion}
      tabIndex={todoElDia ? 0 : undefined}
    >
      <div
        className={`relative h-2 rounded-badge bg-base-300${todoElDia ? " ds-franja-rayada" : ""}`}
        data-todo-el-dia={todoElDia || undefined}
      >
        {!todoElDia &&
          franjas.map(([inicio, fin]) => (
            <span
              key={inicio}
              className="absolute inset-y-0 rounded-badge bg-primary/45"
              style={{ left: porcentaje(inicio), width: porcentaje(fin - inicio) }}
            />
          ))}
        {MARCAS.slice(1, -1).map((marca) => (
          <span
            key={marca.en}
            className="absolute inset-y-0 w-px bg-base-100"
            style={{ left: `${marca.en}%` }}
          />
        ))}
        <span
          className="absolute -inset-y-1 w-0.5 bg-error"
          style={{ left: porcentaje(ahora) }}
        />
      </div>
      <div className="relative h-4 text-xs text-ayuda" aria-hidden="true">
        {MARCAS.map((marca) => (
          <span
            key={marca.en}
            // Las marcas de los extremos se apoyan hacia dentro: así ninguna sale de la celda.
            className={`absolute ${marca.en === 0 ? "" : marca.en === 100 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: `${marca.en}%` }}
            data-marca={marca.en}
          >
            {marca.texto}
          </span>
        ))}
      </div>
    </div>
  );

  return todoElDia ? (
    <Tooltip texto="Todo el día" bloque>
      {barra}
    </Tooltip>
  ) : (
    barra
  );
};

export default BarraFranja24h;
