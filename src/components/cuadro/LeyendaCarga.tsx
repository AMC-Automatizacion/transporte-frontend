/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Carga del personal
 * Archivo: LeyendaCarga.tsx
 * Responsabilidad: La leyenda bajo la lista de personal: los tres niveles con su color y qué dice el
 *   número del círculo, con la cuota justa del puesto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-carga-circular.md`. Desde el 2026-11-30 el nivel lo decide la API por los OPERATIVOS de
 * la semana (`nivelCarga`, umbrales `CARGA_OP_MEDIA` / `CARGA_OP_ALTA` del servidor): la leyenda lo
 * dice sin números, porque los umbrales son parámetros. Sigue «Número del círculo = índice de carga
 * de la semana · cuota justa del puesto 25,8»; con varios puestos, «cuota justa: la de cada puesto».
 */

import type { FC } from "react";

import { CLASE_FONDO_CARGA, CLASE_TEXTO_CARGA, type NivelCarga } from "../../utils/cargaPersonal.util.ts";
import { conUnDecimal } from "../../utils/listaPersonal.util.ts";

const NIVELES: { nivel: NivelCarga; texto: string }[] = [
  { nivel: "baja", texto: "Baja" },
  { nivel: "media", texto: "Media" },
  { nivel: "alta", texto: "Alta" },
];

const LeyendaCarga: FC<{ cuota: number | undefined }> = ({ cuota }) => (
  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ayuda" data-leyenda-carga="">
    {NIVELES.map(({ nivel, texto }) => (
      <span key={nivel} className="inline-flex items-center gap-1.5">
        <i className={`inline-block h-2.5 w-2.5 rounded-full ${CLASE_FONDO_CARGA[nivel]}`} aria-hidden="true" />
        <b className={CLASE_TEXTO_CARGA[nivel]}>{texto}</b>
      </span>
    ))}
    <span>· según los operativos de la semana</span>
    <span>
      Número del círculo = índice de carga de la semana ·{" "}
      {cuota === undefined ? "cuota justa: la de cada puesto" : `cuota justa del puesto ${conUnDecimal(cuota)}`}
    </span>
  </div>
);

export default LeyendaCarga;
