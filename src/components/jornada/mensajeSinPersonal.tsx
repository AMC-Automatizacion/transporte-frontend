/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día
 * Archivo: mensajeSinPersonal.tsx
 * Responsabilidad: El mensaje informativo que sale al pulsar «Enviar a aprobación» mientras algún
 *   operativo no tiene personal asignado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-10
 *
 * El botón queda activo (decisión del usuario, 2026-12-10): al pulsarlo, en lugar del modal de
 * envío, se dice qué operativos faltan. El servidor respondería 409 `OPERATIVO_SIN_PERSONAL`.
 */

import type { SinPersonal } from "../../interfaces/Aprobacion.ts";

/**
 * El mensaje informativo al pulsar «Enviar a aprobación» con operativos sin personal (2026-12-10):
 * el botón queda activo y, en lugar del modal de envío, se dice qué operativos faltan.
 */
export const mensajeSinPersonalAlEnviar = (sinPersonal: SinPersonal) => ({
  titulo: "Falta personal en los operativos",
  mensaje: (
    <div className="flex flex-col gap-2" data-mensaje-sin-personal="">
      <p>
        No puede enviar la jornada a aprobación:{" "}
        {sinPersonal.operativos.length === 1
          ? "este operativo no tiene personal asignado."
          : `estos ${sinPersonal.operativos.length} operativos no tienen personal asignado.`}
      </p>
      <ul className="list-disc pl-5">
        {sinPersonal.operativos.map((identificador) => (
          <li key={identificador}>
            <strong>{identificador}</strong>
          </li>
        ))}
      </ul>
      <p>Asigne al menos una persona a cada operativo y vuelva a enviar.</p>
    </div>
  ),
});
