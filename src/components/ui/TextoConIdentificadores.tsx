/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · devolver con observaciones
 * Archivo: TextoConIdentificadores.tsx
 * Responsabilidad: Pintar un renglón del motivo sin partir los identificadores de operativo en el
 *   guion («OCECU-» / «001»), que el navegador toma como punto de corte.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 */

import type { FC } from "react";

/** «OCF-001», «OCECU-001», «IGNECU-012», con o sin la fecha. */
const IDENTIFICADOR = /([A-Z]{2,}-\d{3}(?:-\d{2}-[A-Z]{3}-\d{4})?)/;

const TextoConIdentificadores: FC<{ texto: string }> = ({ texto }) => (
  <>
    {texto.split(IDENTIFICADOR).map((parte, indice) =>
      indice % 2 === 1 ? (
        <span key={indice} className="whitespace-nowrap">
          {parte}
        </span>
      ) : (
        parte
      ),
    )}
  </>
);

export default TextoConIdentificadores;
