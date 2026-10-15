/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Componentes comunes
 * Archivo: AvisoEfimero.tsx
 * Responsabilidad: Confirmar un guardado con un aviso breve que desaparece solo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * NO ES UNA CLASE NUEVA (regla 1). Usa `app-modules-feedback-region` y `app-modules-page-feedback`
 * (con su salida `is-leaving`), que ya vivían en `styles/administration/administration-feedback.css`
 * con su animación de entrada y salida y que ningún componente usaba. La primera pantalla que lo
 * usa es «Ventanas y parámetros» (2026-10-07). Desde el 2026-10-15 es el ÚNICO éxito de la
 * aplicación: `ModalExito` se retiró con el cajón estándar.
 *
 * ABAJO A LA DERECHA desde el 2026-10-08 (la región la fija la hoja): arriba tapaba el selector
 * «Fecha de la jornada» de «Planificar el día». La región no captura clics (`pointer-events: none`).
 *
 * CON ACCIÓN desde el 2026-10-13 («Ir a Catálogos» tras crear un formulario): el aviso se queda
 * más tiempo, la caja recibe clics (`pointer-events-auto`) y la cuenta se PAUSA mientras el ratón
 * o el foco están encima, para que dé tiempo a pulsarla.
 *
 * Quien lo monta le pasa `key={mensaje}`: un aviso nuevo vuelve a montarlo y arranca sin la
 * marca de salida del anterior.
 *
 * Se anuncia con `role="status"` (cortés: no interrumpe al lector de pantalla) y lleva el texto
 * completo, no solo el punto de color de la clase (regla 6).
 */

import { useEffect, useState, type FC } from "react";

/** Cuánto se ve el aviso antes de empezar a salir. */
const DURACION_MS = 4000;
/** Con una acción, el doble largo: hay que leerla y llegar a pulsarla. */
const DURACION_CON_ACCION_MS = 8000;
/** La duración de la animación de salida (`app-modules-feedback-exit`). */
const SALIDA_MS = 260;

type AccionAviso = {
  texto: string;
  onClick: () => void;
};

type AvisoEfimeroProps = {
  /** El texto del aviso. Con `null` no se pinta nada. */
  mensaje: string | null;
  /** Al terminar de salir: quien lo monta limpia su estado. */
  onTerminar: () => void;
  /** Un enlace opcional dentro del aviso (p. ej. «Ir a Catálogos»). */
  accion?: AccionAviso;
};

const AvisoEfimero: FC<AvisoEfimeroProps> = ({ mensaje, onTerminar, accion }) => {
  const [saliendo, setSaliendo] = useState(false);
  const [pausado, setPausado] = useState(false);
  // Solo cuenta SI hay acción: el objeto cambia en cada render de quien lo monta y reiniciaría la cuenta.
  const conAccion = accion !== undefined;

  useEffect(() => {
    if (!mensaje || pausado) return undefined;
    const duracion = conAccion ? DURACION_CON_ACCION_MS : DURACION_MS;
    const salir = window.setTimeout(() => setSaliendo(true), duracion);
    const terminar = window.setTimeout(onTerminar, duracion + SALIDA_MS);
    return () => {
      window.clearTimeout(salir);
      window.clearTimeout(terminar);
    };
  }, [mensaje, onTerminar, conAccion, pausado]);

  // Pausar también DESHACE una salida ya empezada: si no, el aviso quedaría a medio desvanecer.
  const pausar = () => {
    setPausado(true);
    setSaliendo(false);
  };

  if (!mensaje) return null;

  return (
    <div className="app-modules-feedback-region" role="status" aria-live="polite">
      <div
        className={`app-modules-page-feedback border-success bg-base-100 text-sm ${
          accion ? "pointer-events-auto" : ""
        } ${saliendo ? "is-leaving" : ""}`}
        onMouseEnter={accion ? pausar : undefined}
        onMouseLeave={accion ? () => setPausado(false) : undefined}
        onFocus={accion ? pausar : undefined}
        onBlur={accion ? () => setPausado(false) : undefined}
      >
        <span>{mensaje}</span>
        {accion && (
          <button
            type="button"
            className="link link-primary"
            onClick={accion.onClick}
          >
            {accion.texto}
          </button>
        )}
      </div>
    </div>
  );
};

export default AvisoEfimero;
