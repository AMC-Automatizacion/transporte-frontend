/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Buscadores del registro de operativo
 * Archivo: TextoResaltado.tsx
 * Responsabilidad: Pintar un texto con lo que coincide con la búsqueda resaltado (`<mark>`).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 *
 * Lo usan el buscador de punto de encuentro y el de hora en 24 h. Recibe las partes ya calculadas
 * (`partesResaltadas` o `partesPorPosiciones`, `utils/busqueda.util.ts`).
 */

import type { FC } from "react";

import type { ParteResaltada } from "../../utils/busqueda.util.ts";

const TextoResaltado: FC<{ partes: readonly ParteResaltada[] }> = ({ partes }) => (
  <>
    {partes.map((parte, indice) =>
      parte.coincide ? (
        <mark key={indice} className="ds-coincidencia">
          {parte.texto}
        </mark>
      ) : (
        <span key={indice}>{parte.texto}</span>
      ),
    )}
  </>
);

export default TextoResaltado;
