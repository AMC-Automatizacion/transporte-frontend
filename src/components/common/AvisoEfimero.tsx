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
 * usa es «Ventanas y parámetros» (2026-10-07); `ModalExito` sigue siendo el éxito del resto.
 *
 * ABAJO A LA DERECHA desde el 2026-10-08 (la región la fija la hoja): arriba tapaba el selector
 * «Fecha de la jornada» de «Planificar el día». La región no captura clics (`pointer-events: none`).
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
/** La duración de la animación de salida (`app-modules-feedback-exit`). */
const SALIDA_MS = 260;

type AvisoEfimeroProps = {
  /** El texto del aviso. Con `null` no se pinta nada. */
  mensaje: string | null;
  /** Al terminar de salir: quien lo monta limpia su estado. */
  onTerminar: () => void;
};

const AvisoEfimero: FC<AvisoEfimeroProps> = ({ mensaje, onTerminar }) => {
  const [saliendo, setSaliendo] = useState(false);

  useEffect(() => {
    if (!mensaje) return undefined;
    const salir = window.setTimeout(() => setSaliendo(true), DURACION_MS);
    const terminar = window.setTimeout(onTerminar, DURACION_MS + SALIDA_MS);
    return () => {
      window.clearTimeout(salir);
      window.clearTimeout(terminar);
    };
  }, [mensaje, onTerminar]);

  if (!mensaje) return null;

  return (
    <div className="app-modules-feedback-region" role="status" aria-live="polite">
      <div
        className={`app-modules-page-feedback border-success bg-base-100 text-sm ${
          saliendo ? "is-leaving" : ""
        }`}
      >
        {mensaje}
      </div>
    </div>
  );
};

export default AvisoEfimero;
