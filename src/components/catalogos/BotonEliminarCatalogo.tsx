/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Catálogos del cuadro
 * Archivo: BotonEliminarCatalogo.tsx
 * Responsabilidad: El «Eliminar» de un valor de catálogo, apagado con su motivo cuando no procede.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-12
 *
 * SE APAGA CON `aria-disabled`, NO CON `disabled` (2026-10-12). El motivo —«Ya se usó en
 * cuadros: solo puede desactivarse.»— va en el `title` y en el nombre accesible: un botón
 * `disabled` no muestra el `title` en todos los navegadores y el lector lo salta. El aspecto
 * apagado lo da la regla común de `.btn[aria-disabled="true"]`. El veredicto lo da el servidor.
 */

import type { FC } from "react";

type BotonEliminarCatalogoProps = {
  puede: boolean;
  motivo: string | null | undefined;
  procesando: boolean;
  nombre: string;
  onEliminar: () => void;
};

const BotonEliminarCatalogo: FC<BotonEliminarCatalogoProps> = ({
  puede,
  motivo,
  procesando,
  nombre,
  onEliminar,
}) => (
  <button
    type="button"
    className="btn btn-outline btn-error btn-xs"
    aria-disabled={!puede || procesando}
    title={puede ? `Eliminar ${nombre}` : (motivo ?? undefined)}
    aria-label={
      puede ? `Eliminar ${nombre}` : `Eliminar ${nombre}: ${motivo ?? "no disponible"}`
    }
    onClick={() => {
      if (puede && !procesando) onEliminar();
    }}
  >
    Eliminar
  </button>
);

export default BotonEliminarCatalogo;
