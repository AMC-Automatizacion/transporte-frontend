/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: EmptyState.tsx
 * Responsabilidad: El vacío de una tabla o panel: icono, título, texto y, si hay, su acción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 14 del DS: centrado, icono en caja de 52 px sobre `base-200`, título de 15 px en
 * `secondary`. Nunca una tabla vacía sin mensaje. La acción es un `Button outline sm`
 * («Limpiar filtros») o el nodo que llegue.
 */

import { isValidElement, type FC, type ReactNode } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import Button from "./Button.tsx";

export type AccionVacio = { texto: string; onClick: () => void };

export type EmptyStateProps = {
  icono?: NombreIcono;
  /** Un texto; admite un nodo para quien ya lo compone (la tabla de operativos, fase 3). */
  titulo: ReactNode;
  texto?: ReactNode;
  accion?: AccionVacio | ReactNode;
  /** Solo para el acomodo. */
  className?: string;
};

const esAccionVacio = (valor: unknown): valor is AccionVacio =>
  typeof valor === "object" &&
  valor !== null &&
  !isValidElement(valor) &&
  "texto" in valor &&
  "onClick" in valor;

const EmptyState: FC<EmptyStateProps> = ({
  icono = "buscar",
  titulo,
  texto,
  accion,
  className,
}) => (
  <div role="status" className={["ds-vacio", className ?? ""].filter(Boolean).join(" ")}>
    <div className="ds-vacio-icono" aria-hidden="true">
      <Iconos nombre={icono} />
    </div>
    <b className="ds-vacio-titulo">{titulo}</b>
    {texto && <div>{texto}</div>}
    {accion && (
      <div className="mt-3">
        {esAccionVacio(accion) ? (
          <Button variante="outline" tamano="sm" onClick={accion.onClick}>
            {accion.texto}
          </Button>
        ) : (
          accion
        )}
      </div>
    )}
  </div>
);

export default EmptyState;
