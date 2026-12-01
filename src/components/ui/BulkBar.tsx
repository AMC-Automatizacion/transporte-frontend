/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: BulkBar.tsx
 * Responsabilidad: La barra de acciones en lote: «N seleccionados», las acciones en blanco y
 *                  «Quitar selección», sobre secondary.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 13 del DS. Las acciones van dentro de `BarraOscuraContexto`: los `Boton` toman solos su
 * aspecto claro de barra azul (y «Quitar selección», `ghost`, el suyo). Sin selección no se pinta.
 */

import type { FC, ReactNode } from "react";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import Button from "./Button.tsx";

type BulkBarProps = {
  cantidad: number;
  /** Las acciones del lote. */
  children?: ReactNode;
  onQuitarSeleccion: () => void;
  /** «seleccionado» / «seleccionados» por omisión. */
  singular?: string;
  plural?: string;
};

const BulkBar: FC<BulkBarProps> = ({
  cantidad,
  children,
  onQuitarSeleccion,
  singular = "seleccionado",
  plural = "seleccionados",
}) => {
  if (cantidad <= 0) return null;
  return (
    <div role="region" aria-label="Acciones en lote" className="ds-lote">
      <span aria-live="polite">
        <b>{cantidad}</b> {cantidad === 1 ? singular : plural}
      </span>
      <BarraOscuraContexto.Provider value>
        <div className="ds-lote-acciones">
          {children}
          <Button variante="ghost" tamano="sm" onClick={onQuitarSeleccion}>
            Quitar selección
          </Button>
        </div>
      </BarraOscuraContexto.Provider>
    </div>
  );
};

export default BulkBar;
