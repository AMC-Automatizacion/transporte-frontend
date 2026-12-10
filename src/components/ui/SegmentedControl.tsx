/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: SegmentedControl.tsx
 * Responsabilidad: Elegir un valor en línea entre pocas opciones (Sale · No sale · Taller).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 11 del DS: caja con borde de radio .85rem y 3 px de aire; opciones de 2rem y radio
 * .6rem; la elegida en azul con letra blanca. API de `SelectorSegmentado`, que reemplaza.
 *
 * Un grupo (`role="group"` con el nombre de la etiqueta) de botones con `aria-pressed`: Tab
 * recorre las opciones y Espacio o Enter eligen, como cualquier botón. Una opción apagada lleva
 * `aria-disabled` (sigue enfocable) y su motivo en el `title`. «» = ninguna elegida.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

export type OpcionSegmentada = {
  valor: string;
  nombre: string;
  motivoDeshabilitado?: string | null;
};

export type SegmentedControlProps = {
  id: string;
  etiqueta: string;
  obligatorio?: boolean;
  opciones: OpcionSegmentada[];
  /** Valor elegido; "" = sin elegir. */
  valor: string;
  onCambiar: (valor: string) => void;
  ayuda?: string;
  error?: string;
  /** Rótulo solo para lectores de pantalla (el grupo conserva su nombre). */
  etiquetaOculta?: boolean;
  /** La elegida aún sin confirmar (2026-12-03): se resalta en tono suave (`data-pendiente`). */
  pendiente?: boolean;
};

const SegmentedControl: FC<SegmentedControlProps> = ({
  id,
  etiqueta,
  obligatorio = false,
  opciones,
  valor,
  onCambiar,
  ayuda,
  error,
  etiquetaOculta = false,
  pendiente = false,
}) => {
  const idError = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <span className={etiquetaOculta ? "sr-only" : "ds-field-label"}>
        {etiqueta}
        {obligatorio && (
          <span className="ds-field-obligatorio" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </span>

      <div
        className="ds-seg"
        role="group"
        aria-label={etiqueta}
        aria-invalid={error ? true : undefined}
        data-pendiente={pendiente || undefined}
      >
        {opciones.map((opcion) => {
          const activa = valor === opcion.valor;
          const apagada = Boolean(opcion.motivoDeshabilitado);
          return (
            <button
              key={opcion.valor}
              type="button"
              aria-pressed={activa}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? idError : undefined}
              aria-disabled={apagada || undefined}
              title={opcion.motivoDeshabilitado ?? undefined}
              onClick={() => {
                if (!apagada) onCambiar(opcion.valor);
              }}
              className="ds-seg-opcion"
            >
              {opcion.nombre}
            </button>
          );
        })}
      </div>

      {ayuda && !error && <span className="ds-field-ayuda">{ayuda}</span>}
      {error && (
        <span id={idError} role="alert" className="ds-field-error">
          {error}
        </span>
      )}
    </div>
  );
};

export default SegmentedControl;
