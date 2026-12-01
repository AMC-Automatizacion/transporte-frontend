/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: VerSoloPuesto.tsx
 * Responsabilidad: El filtro «Ver solo:» por puesto del paso Personal y del cajón «Reparto de carga»:
 *   un botón por puesto con su conteo; pulsado de nuevo, vuelve a todos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Eran dos copias de unas píldoras hechas a mano. Ahora cada puesto es un `Button` pequeño del DS
 * que dice su estado con `aria-pressed` (y «✕» al estar activo), no solo con el color (regla 6).
 */

import type { FC } from "react";

import type { AreaPersonal, GrupoPersonal } from "../../../interfaces/Formulario.ts";
import Button from "../../ui/Button.tsx";

type VerSoloPuestoProps = {
  grupos: readonly GrupoPersonal[];
  /** El puesto que se ve solo, o `null` (todos). */
  activo: AreaPersonal | null;
  onCambiar: (area: AreaPersonal | null) => void;
  /** Cuántas personas tiene cada puesto en el alcance. */
  cuantos: (area: AreaPersonal) => number;
};

const VerSoloPuesto: FC<VerSoloPuestoProps> = ({ grupos, activo, onCambiar, cuantos }) => (
  <div className="flex flex-wrap items-center gap-1.5" aria-label="Ver solo un puesto">
    <span className="text-xs text-ayuda">Ver solo:</span>
    {grupos.map((grupo) => {
      const elegido = activo === grupo.area;
      return (
        <Button
          key={grupo.area}
          tamano="sm"
          variante={elegido ? "secondary" : "outline"}
          aria-pressed={elegido}
          title={elegido ? "Mostrar todos los puestos" : `Mostrar solo ${grupo.etiqueta}`}
          onClick={() => onCambiar(elegido ? null : grupo.area)}
        >
          {grupo.etiqueta} <span className="font-medium">{cuantos(grupo.area)}</span>
          {elegido && " ✕"}
        </Button>
      );
    })}
  </div>
);

export default VerSoloPuesto;
