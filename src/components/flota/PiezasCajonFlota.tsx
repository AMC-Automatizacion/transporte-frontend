/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: PiezasCajonFlota.tsx
 * Responsabilidad: Las piezas comunes de los tres cajones de la flota: sección, campo con su
 *                  ayuda o error, y el pie con estado, Cancelar y Guardar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * MISMA COMPOSICIÓN QUE `DrawerFormulario` (sección con separador, etiqueta en negrita, el error
 * reemplaza a la ayuda, pie con el estado en `role="status"`), sin numerar las secciones: así lo
 * pide el prototipo de «Flota y garajes». Viven aquí porque las usan los tres cajones de la
 * flota y la ficha del conductor que abre «Planificar el día».
 */

import type { FC, ReactNode } from "react";

import type { EstadoPie } from "../../utils/formularioFlota.util.ts";

/** Una sección del cajón, con su separador desde la segunda. */
export const SeccionCajon: FC<{ titulo: string; primera?: boolean; children: ReactNode }> = ({
  titulo,
  primera = false,
  children,
}) => (
  <section
    aria-label={titulo}
    className={`flex flex-col gap-3 ${primera ? "" : "border-t border-base-300 pt-5"}`}
  >
    <h3 className="text-sm font-semibold text-app-strong">{titulo}</h3>
    {children}
  </section>
);

/** Un campo con su etiqueta, su ayuda y su error (que reemplaza a la ayuda). */
export const CampoCajon: FC<{
  id: string;
  etiqueta: string;
  obligatorio?: boolean;
  ayuda?: ReactNode;
  error?: string | null;
  /** Una señal propia, debajo del campo (p. ej. «Falta este dato» al abrir desde Planificar). */
  senal?: ReactNode;
  children: ReactNode;
}> = ({ id, etiqueta, obligatorio, ayuda, error, senal, children }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <label
      htmlFor={id}
      className="label-text font-semibold"
    >
      {etiqueta}
      {obligatorio && (
        <span
          className="text-error ml-1"
          aria-hidden="true"
        >
          *
        </span>
      )}
    </label>
    {children}
    {senal}
    {error ? (
      <span
        id={`${id}-error`}
        className="text-sm text-error"
      >
        {error}
      </span>
    ) : (
      ayuda && <span className="text-xs text-app-muted">{ayuda}</span>
    )}
  </div>
);

/**
 * El color de cada tono del pie (2026-10-15): gris mientras solo faltan obligatorios —todavía no
 * es un error—, rojo tras intentar guardar con algo pendiente, verde cuando está listo. El verde
 * es el token `--app-text-exito` y no `text-success`, que en claro da 1,84:1 (docs/estilos.md).
 */
const CLASE_ESTADO: Record<EstadoPie["tono"], string> = {
  pendiente: "text-sm text-app-muted",
  error: "text-sm text-error",
  aviso: "text-sm text-warning",
  listo: "text-sm font-semibold text-[var(--app-text-exito)]",
};

/** El pie: estado, error del servidor (tal cual, regla 7), Cancelar y Guardar. */
export const PieCajon: FC<{
  estado: EstadoPie;
  errorServidor: string | null;
  guardando: boolean;
  /** Editar sin cambios: «Guardar» apagado de verdad. */
  sinCambios: boolean;
  /** Con pendientes, «Guardar» se ve apagado pero al pulsarlo muestra qué falta. */
  conPendientes: boolean;
  onCancelar: () => void;
  onGuardar: () => void;
}> = ({ estado, errorServidor, guardando, sinCambios, conPendientes, onCancelar, onGuardar }) => (
  <div className="flex flex-col gap-2">
    {errorServidor && (
      <div
        className="alert alert-error alert-soft py-2 text-sm"
        role="alert"
      >
        <span>{errorServidor}</span>
      </div>
    )}
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="status"
        aria-live="polite"
      >
        <span className={CLASE_ESTADO[estado.tono]}>{estado.texto}</span>
      </div>
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={sinCambios}
          aria-disabled={!sinCambios && (conPendientes || guardando)}
          onClick={onGuardar}
        >
          {guardando ? (
            <>
              <span
                className="loading loading-spinner loading-sm"
                aria-hidden="true"
              />
              Guardando…
            </>
          ) : (
            "Guardar"
          )}
        </button>
      </div>
    </div>
  </div>
);
