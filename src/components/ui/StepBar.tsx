/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: StepBar.tsx
 * Responsabilidad: La barra de pasos de los formularios largos (sección 20 del DS): fija abajo, blanca,
 *   con los pasos (hechos con ✓), el aviso «Falta: …» y, a la derecha, Cancelar y la acción principal,
 *   que queda apagada con el motivo mientras falte algo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Reemplaza a las barras propias (`BarraAccionesRegistro`, `BarraCambiosParametros`). Un paso con
 * `onIr` es un botón que lleva a su bloque; sin él, solo se lee. El actual es el primero sin completar
 * (`aria-current="step"`). Las acciones pueden venir hechas (`acciones`) o pedirse con `onCancelar` y
 * `principal`: el botón principal se apaga con «Falta: …» (o «Complete los pasos») hasta que todo esté
 * completo. El aviso va en `role="status"` y lleva su texto, no solo el color (regla 6).
 *
 * `resumen` (2026-11-26, opcional): lo que dice la barra cuando no hay pasos que recorrer («2 cambios
 * sin guardar» del guardado único de Parámetros); va a la izquierda, en lugar de la lista vacía.
 */

import type { FC, ReactNode } from "react";

import { BotonCapa, type AccionBotonCapa } from "./Modal.tsx";

export type PasoBarra = {
  id: string;
  etiqueta: string;
  completo: boolean;
  /** Llevar al bloque del paso (el foco o el desplazamiento los pone quien llama). */
  onIr?: () => void;
};

type PrincipalBarra = {
  texto: string;
  onClick: () => void;
  /** «guardar» por omisión. */
  accion?: AccionBotonCapa;
  cargando?: boolean;
};

export type StepBarProps = {
  pasos: PasoBarra[];
  /** Lo que falta, en palabras («punto de encuentro»): sale como «Falta: …». */
  falta?: string | null;
  /** Acciones propias a la derecha (si no se usan `onCancelar` y `principal`). */
  acciones?: ReactNode;
  onCancelar?: () => void;
  /** La acción principal, apagada hasta que no falte nada. */
  principal?: PrincipalBarra;
  /** El nombre accesible de la barra. */
  etiqueta?: string;
  /** Sin pasos: el texto de la izquierda («N cambios sin guardar»). */
  resumen?: ReactNode;
};

const StepBar: FC<StepBarProps> = ({
  pasos,
  falta,
  acciones,
  onCancelar,
  principal,
  etiqueta = "Avance del formulario",
  resumen,
}) => {
  const indiceActual = pasos.findIndex((paso) => !paso.completo);
  const completo = indiceActual === -1 && !falta;
  const motivo = completo
    ? null
    : falta
      ? `Falta: ${falta}`
      : "Complete los pasos";

  return (
    <div role="region" aria-label={etiqueta} className="ds-stepbar">
      {resumen}
      {pasos.length > 0 && (
        <ol className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {pasos.map((paso, indice) => {
            const estado = paso.completo
              ? "hecho"
              : indice === indiceActual
                ? "actual"
                : "pendiente";
            const contenido = (
              <>
                <span
                  className="ds-paso-punto ds-paso-punto-chico"
                  data-estado={estado}
                  aria-hidden="true"
                >
                  {paso.completo ? "✓" : indice + 1}
                </span>
                {paso.etiqueta}
                {paso.completo && <span className="sr-only"> (completo)</span>}
              </>
            );
            const actual = indice === indiceActual ? "step" : undefined;
            return (
              <li key={paso.id}>
                {paso.onIr ? (
                  <button
                    type="button"
                    className="ds-stepbar-paso"
                    aria-current={actual}
                    onClick={paso.onIr}
                  >
                    {contenido}
                  </button>
                ) : (
                  <span className="ds-stepbar-paso" aria-current={actual}>
                    {contenido}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div role="status" aria-live="polite">
        {falta && (
          <span className="inline-flex items-center rounded-badge border border-aviso-borde bg-aviso-fondo px-2.5 py-0.5 text-xs font-bold text-aviso-texto">
            Falta: {falta}
          </span>
        )}
      </div>
      {(acciones || onCancelar || principal) && (
        <div className="ds-stepbar-acciones">
          {acciones}
          {onCancelar && (
            <BotonCapa accion="cancelar" onClick={onCancelar}>
              Cancelar
            </BotonCapa>
          )}
          {principal && (
            <BotonCapa
              accion={principal.accion ?? "guardar"}
              cargando={principal.cargando}
              motivoDeshabilitado={motivo}
              onClick={principal.onClick}
            >
              {principal.texto}
            </BotonCapa>
          )}
        </div>
      )}
    </div>
  );
};

export default StepBar;
