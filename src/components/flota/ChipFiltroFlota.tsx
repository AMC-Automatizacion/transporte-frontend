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
 *
 * DS de Ejecución (2026-11-26): es un `ui/Badge` `warning` pulsable (`onClick` + `presionado`), no
 * un botón con clases propias. Mismo nombre accesible y misma conducta.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";

type ChipFiltroFlotaProps = {
  texto: string;
  /** El número junto al texto; sin él (un filtro que solo pone una tarjeta) no se pinta. */
  cuenta?: number;
  activo: boolean;
  onClick: () => void;
};

const ChipFiltroFlota: FC<ChipFiltroFlotaProps> = ({ texto, cuenta, activo, onClick }) => (
  <Badge
    variante="warning"
    presionado={activo}
    aria-label={`${activo ? "Quitar el filtro" : "Filtrar"} «${texto}»${cuenta !== undefined ? `: ${cuenta}` : ""}`}
    onClick={onClick}
    className="gap-1.5"
  >
    {texto}
    {cuenta !== undefined && <span className="tabular-nums">{cuenta}</span>}
    {activo && <span aria-hidden="true">✕</span>}
  </Badge>
);

export default ChipFiltroFlota;
