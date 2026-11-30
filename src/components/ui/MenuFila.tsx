/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: MenuFila.tsx
 * Responsabilidad: El «⋮» de una fila o del pie de un cajón: un `Dropdown` con opciones que pueden
 *   estar apagadas con su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Salió de `common/AccionesFila.tsx` al retirar los puentes de la fase 3 (plan
 * `PLAN-design-system-ejecucion.md`): las acciones visibles van en `RowActions`; lo que no cabe, aquí.
 * Una opción apagada deja el menú abierto para que el motivo se lea.
 */

import type { FC, MouseEvent } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import Dropdown from "./Dropdown.tsx";

/** Una opción del menú. Con `motivo` se ve apagada y lo explica. */
export type OpcionMenu = {
  texto: string;
  onClick: () => void;
  motivo?: string | null;
  icono?: NombreIcono;
  /** El borrado definitivo: rojo y con la papelera. */
  peligro?: boolean;
  /** Línea divisoria antes de esta opción. */
  separadorAntes?: boolean;
};

export type MenuFilaProps = {
  nombre: string;
  opciones: OpcionMenu[];
  procesando?: boolean;
  /** Nombre accesible del «⋮»; por omisión, «Más acciones de <nombre>». */
  etiqueta?: string;
  /** Texto visible y tamaño del disparador («Más acciones» del pie del cajón). */
  texto?: string;
  tamano?: "sm" | "lg";
};

export const MenuFila: FC<MenuFilaProps> = ({ nombre, opciones, procesando = false, etiqueta, texto, tamano }) => (
  <Dropdown<OpcionMenu>
    disparador={{ etiqueta: etiqueta ?? `Más acciones de ${nombre}`, texto, tamano }}
    items={opciones}
    renderItem={(lista) =>
      lista.flatMap((opcion) => {
        const apagado = Boolean(opcion.motivo) || procesando;
        const item = (
          <li key={opcion.texto}>
            <button
              type="button"
              className={apagado ? "cursor-not-allowed text-app-disabled" : opcion.peligro ? "text-error" : undefined}
              aria-disabled={apagado || undefined}
              title={opcion.motivo ?? undefined}
              onClick={(evento: MouseEvent<HTMLButtonElement>) => {
                if (apagado) {
                  evento.stopPropagation();
                  return;
                }
                opcion.onClick();
              }}
            >
              <Iconos nombre={opcion.icono ?? (opcion.peligro ? "eliminar" : undefined)} />
              {opcion.texto}
            </button>
          </li>
        );
        return opcion.separadorAntes
          ? [<li key={`separador-${opcion.texto}`} role="separator" className="my-1 h-px bg-base-300 p-0" />, item]
          : [item];
      })
    }
  />
);

export default MenuFila;
