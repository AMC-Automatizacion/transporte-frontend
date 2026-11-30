/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: BarraIndice.tsx
 * Responsabilidad: La barra del índice de carga de una persona con la marca de la cuota justa de su
 *   puesto. La comparten la lista del paso Personal, el cajón «Reparto de carga» y el aviso de carga
 *   alta, así las tres se leen con la MISMA escala.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Era tres copias del mismo marcado (una por sitio). El relleno es verde (`bg-success`) o, con carga
 * alta, naranja (`bg-warning`); la marca de la cuota, una línea neutra. El ancho del relleno y la
 * posición de la marca son geometría calculada (D8): van en `style`. La barra es decorativa: el índice
 * y la clase de carga se dicen en texto al lado.
 */

import type { FC } from "react";

import type { PersonaElegible } from "../../../interfaces/Personal.ts";

type BarraIndiceProps = {
  persona: PersonaElegible;
  /** El índice que llena la barra entera (`escalaDeIndice` de la lista). */
  escala: number;
  /** Carga alta: el relleno va en naranja. */
  alta?: boolean;
  /** Ancho y alto de la barra (por omisión, todo el ancho y 6 px). */
  className?: string;
};

/** El porcentaje de la escala, sin pasar del 100 %. */
const porcentaje = (valor: number, escala: number): number => Math.min(100, (valor / escala) * 100);

const BarraIndice: FC<BarraIndiceProps> = ({ persona, escala, alta = false, className = "h-1.5 w-full" }) => (
  <span className={`relative block shrink-0 rounded-full bg-base-200 ${className}`} aria-hidden="true">
    <i
      className={`absolute inset-y-0 left-0 rounded-full ${alta ? "bg-warning" : "bg-success"}`}
      style={{ width: `${persona.indiceCarga === undefined ? 0 : porcentaje(persona.indiceCarga, escala)}%` }}
    />
    {persona.cuotaJusta !== undefined && (
      <u
        className="absolute -inset-y-1 w-0.5 bg-neutro-texto"
        style={{ left: `${porcentaje(persona.cuotaJusta, escala)}%` }}
      />
    )}
  </span>
);

export default BarraIndice;
