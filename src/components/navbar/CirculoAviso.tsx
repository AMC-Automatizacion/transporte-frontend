/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: CirculoAviso.tsx
 * Responsabilidad: El icono circular de un aviso con el color tenue de su tipo, para el panel de la
 *   campana y «Todas las notificaciones».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Salió de `ListaCampana` con el ciclo de vida (2026-11-19): lo usan el panel y la tabla de «Ver
 * todas». El símbolo es decorativo (`aria-hidden`): el título del aviso ya dice lo ocurrido (regla 6).
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan §3 A3): un solo tamaño, 30 px con el
 * símbolo a 13 px en negrita. Los anteriores plegados ya no llevan círculo: van con el símbolo en
 * línea, como en el prototipo.
 */

import type { FC } from "react";

import { clasesDelCirculo, ICONO_EVENTO, type TipoIcono } from "../../utils/iconoEvento.util.ts";

type CirculoAvisoProps = {
  tipo: TipoIcono;
};

const CirculoAviso: FC<CirculoAvisoProps> = ({ tipo }) => {
  const icono = ICONO_EVENTO[tipo];
  return (
    <span
      aria-hidden="true"
      data-tipo-aviso={tipo}
      className={`flex size-7.5 shrink-0 items-center justify-center rounded-badge border text-13 font-bold ${clasesDelCirculo(icono.familia)}`}
    >
      {icono.simbolo}
    </span>
  );
};

export default CirculoAviso;
