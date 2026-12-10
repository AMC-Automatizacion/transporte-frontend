/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: RowActions.tsx
 * Responsabilidad: Las acciones de una fila: botones soft cuadrados de 2rem con su tooltip, con
 *                  texto donde hay espacio, «Eliminar» en soft de error y la acción apagada con su
 *                  motivo en el tooltip.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 13 del DS. Reemplaza el aspecto de `common/AccionesFila` (que queda como adaptador y
 * conserva su orden y sus verbos) y de su `BotonIcono`. Cada botón es un `ui/Button` sm:
 *   · APAGADA = `aria-disabled`, nunca `disabled`: el puntero llega y el tooltip dice por qué.
 *   · El nombre accesible es acción + registro («Editar PBA-1235») cuando se da `nombreAccesible`.
 *   · Sin texto, el tooltip dice la acción (o el motivo); con texto, solo el motivo si está apagada.
 *
 * ACCIONES CON TEXTO EN TABLAS (2026-12-02, plan `PLAN-flota-acciones-texto-panel-turnos.md`, D1):
 * `conTexto` en el grupo pone TODAS las acciones con icono y rótulo, en una fila alineada a la
 * derecha. Por debajo de 1366 px vuelven a los cuadrados con tooltip, también en fila.
 */

import type { FC, ReactNode } from "react";

import type { NombreIcono } from "../common/Iconos.tsx";
import { useAnchoMinimo } from "../../hooks/useAnchoMinimo.ts";
import Button from "./Button.tsx";
import type { VarianteBotonDs } from "./clasesBoton.ts";

/** El tono del botón: primario (por omisión), peligro (sacar de uso, eliminar) o éxito (reactivar). */
export type TonoAccion = "primario" | "peligro" | "exito";

export type AccionFila = {
  icono: NombreIcono;
  /** El nombre de la acción: rótulo visible con `conTexto`, si no, el tooltip. */
  etiqueta: string;
  onClick: () => void;
  deshabilitado?: boolean;
  /** Por qué está apagada: la apaga y va al tooltip. */
  motivo?: string | null;
  /** Atajo de `tono="peligro"`: el borrado. */
  peligro?: boolean;
  tono?: TonoAccion;
  /** Icono y rótulo visible (tablas con espacio); sin él, cuadrado con tooltip. */
  conTexto?: boolean;
  /** Nombre accesible completo («Editar PBA-1235»); por omisión, la etiqueta. */
  nombreAccesible?: string;
  /** Texto del tooltip, si no es la etiqueta. */
  tooltip?: string;
};

const VARIANTE_TONO: Record<TonoAccion, VarianteBotonDs> = {
  primario: "soft",
  peligro: "softError",
  exito: "success",
};

/** Un botón de acción de fila. Se exporta para quien compone sus propios casilleros. */
export const BotonAccionFila: FC<AccionFila> = ({
  icono,
  etiqueta,
  onClick,
  deshabilitado = false,
  motivo,
  peligro = false,
  tono,
  conTexto = false,
  nombreAccesible,
  tooltip,
}) => (
  <Button
    variante={VARIANTE_TONO[tono ?? (peligro ? "peligro" : "primario")]}
    tamano="sm"
    icono={icono}
    cuadrado={!conTexto}
    etiqueta={etiqueta}
    aria-label={nombreAccesible ?? etiqueta}
    tooltip={conTexto ? (motivo ?? null) : (tooltip ?? etiqueta)}
    deshabilitado={deshabilitado}
    motivoDeshabilitado={motivo}
    onClick={onClick}
  >
    {conTexto ? etiqueta : undefined}
  </Button>
);

type RowActionsProps = {
  acciones: AccionFila[];
  /** El «⋮» con el resto, al final. */
  menu?: ReactNode;
  /** Apaga todas mientras la fila se procesa. */
  procesando?: boolean;
  /** Clase de acomodo del grupo. */
  className?: string;
  /**
   * `grilla` (por omisión, en las tablas): dos columnas de botones de 2rem (2026-11-27, plan
   * `PLAN-tablas-completas.md`). `linea`: en fila, para las acciones con texto fuera de una tabla.
   */
  disposicion?: "grilla" | "linea";
  /** Todas con icono y rótulo, en fila; bajo `ANCHO_CON_TEXTO` vuelven a iconos con tooltip. */
  conTexto?: boolean;
  /** Desde qué ancho de ventana `conTexto` muestra los rótulos; por omisión, 1366 px. */
  anchoConTexto?: number;
};

/** Desde este ancho de ventana, `conTexto` muestra los rótulos (2026-12-02). */
const ANCHO_CON_TEXTO = 1366;

const RowActions: FC<RowActionsProps> = ({
  acciones,
  menu,
  procesando = false,
  className,
  disposicion = "grilla",
  conTexto = false,
  anchoConTexto = ANCHO_CON_TEXTO,
}) => {
  const hayAncho = useAnchoMinimo(anchoConTexto);
  const enLinea = conTexto || disposicion === "linea";
  return (
    <div className={["ds-acciones-fila", enLinea ? "ds-acciones-linea" : "", className ?? ""].filter(Boolean).join(" ")}>
      {acciones.map((accion) => (
        <BotonAccionFila
          key={accion.nombreAccesible ?? accion.etiqueta}
          {...accion}
          conTexto={conTexto ? hayAncho : accion.conTexto}
          deshabilitado={accion.deshabilitado || procesando}
        />
      ))}
      {menu}
    </div>
  );
};

export default RowActions;
