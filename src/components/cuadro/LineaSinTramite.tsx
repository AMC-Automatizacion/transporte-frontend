/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Trámite por identificador (formulario 8)
 * Archivo: LineaSinTramite.tsx
 * Responsabilidad: La línea «Sin trámite - <memorando> - <motivo>» bajo el identificador de un id
 *   sin trámite de Inspección, en la Jornada del Día y la Matriz. Nada si la fila no la trae.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 */

import type { FC } from "react";

import { lineaSinTramite } from "../../utils/tramitePorIdentificador.util.ts";

type LineaSinTramiteProps = {
  sinTramite?: { memorando: string; motivo: string } | null;
};

const LineaSinTramite: FC<LineaSinTramiteProps> = ({ sinTramite }) => {
  const texto = lineaSinTramite(sinTramite);
  if (!texto) return null;
  // La celda del id no salta de línea (`ds-sin-salto`); esta sí, y en la letra del cuerpo.
  return (
    <span className="mt-0.5 block whitespace-normal font-sans text-xs font-normal text-app-muted" data-sin-tramite>
      {texto}
    </span>
  );
};

export default LineaSinTramite;
