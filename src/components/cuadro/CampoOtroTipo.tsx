/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: CampoOtroTipo.tsx
 * Responsabilidad: El campo separado «Otro tipo (adicional)» del tipo de control (RN-20).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * SE EXTRAJO DE `SelectorTipoControl` (2026-10-07) para poder ponerlo como CELDA PROPIA de la
 * rejilla de P-01, a la derecha de «Transporte requerido». `SelectorTipoControl` lo sigue
 * pintando por omisión, así que `SelectorZonalPunto` y sus pruebas no cambian.
 */

import type { FC } from "react";

import { PieDeError } from "./PieDeError.tsx";

type CampoOtroTipoProps = {
  tipoLibre: string;
  onTipoLibreChange: (texto: string) => void;
  deshabilitado: boolean;
  errorTipoLibre?: string;
  /** Separación superior cuando va bajo el tipo de control, en la misma celda. */
  conSeparacion?: boolean;
};

const CampoOtroTipo: FC<CampoOtroTipoProps> = ({
  tipoLibre,
  onTipoLibreChange,
  deshabilitado,
  errorTipoLibre,
  conSeparacion = false,
}) => (
  <>
    <label
      className={`label ${conSeparacion ? "mt-2" : ""}`}
      htmlFor="tipoLibre"
    >
      <span className="label-text font-medium">Otro tipo (adicional)</span>
    </label>
    <input
      id="tipoLibre"
      type="text"
      className="input input-bordered w-full"
      placeholder="Escriba un tipo de control adicional (opcional)"
      aria-label="Tipo de control adicional"
      maxLength={220}
      value={tipoLibre}
      disabled={deshabilitado}
      aria-invalid={Boolean(errorTipoLibre)}
      aria-describedby={errorTipoLibre ? "tipoLibre-error" : undefined}
      onChange={(e) => onTipoLibreChange(e.target.value)}
    />
    <PieDeError
      id="tipoLibre-error"
      mensaje={errorTipoLibre}
    />
  </>
);

export default CampoOtroTipo;
