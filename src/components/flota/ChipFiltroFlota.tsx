/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: ChipFiltroFlota.tsx
 * Responsabilidad: El chip naranja de un filtro de «Flota y garajes» («Sin fechas 17»), junto a
 *                  Activos / De baja / Todos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Prototipo de Flota (docs/PLAN-flota-garajes-prototipo.md): reemplaza a la ficha del indicador y
 * al enlace «Ver datos incompletos». Es un botón con `aria-pressed`; puesto, lleva el anillo azul y
 * «✕» para quitarlo. El número va en texto (regla 6), y el naranja es la familia «aviso» de la
 * paleta de estados.
 */

import type { FC } from "react";

type ChipFiltroFlotaProps = {
  texto: string;
  /** El número junto al texto; sin él (un filtro que solo pone una tarjeta) no se pinta. */
  cuenta?: number;
  activo: boolean;
  onClick: () => void;
};

const ChipFiltroFlota: FC<ChipFiltroFlotaProps> = ({ texto, cuenta, activo, onClick }) => (
  <button
    type="button"
    aria-pressed={activo}
    aria-label={`${activo ? "Quitar el filtro" : "Filtrar"} «${texto}»${cuenta !== undefined ? `: ${cuenta}` : ""}`}
    onClick={onClick}
    className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-badge border border-aviso-borde bg-aviso-fondo px-3 text-xs font-semibold text-aviso-texto transition-colors hover:brightness-95 ${
      activo ? "ring-2 ring-primary" : ""
    }`}
  >
    {texto}
    {cuenta !== undefined && <span className="tabular-nums">{cuenta}</span>}
    {activo && <span aria-hidden="true">✕</span>}
  </button>
);

export default ChipFiltroFlota;
