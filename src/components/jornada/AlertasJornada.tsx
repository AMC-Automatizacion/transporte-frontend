/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: AlertasJornada.tsx
 * Responsabilidad: El chip «N alertas» de la franja: cuenta lo que bloquea o depende de otros y, al
 *   pulsarlo, lleva al panel «Estado de la jornada» y lo despliega.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Desde el 2026-12-08 (plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`) ya no abre un
 * popover: la lista vive en el panel. El número son las LÍNEAS que bloquean o dependen de otros (D3);
 * lo informativo no suma. Sin ninguna, «✓ Sin bloqueos», que también lleva al panel.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import { pendientesDelChip, type AlertaJornada } from "../../utils/alertasJornada.util.ts";

type AlertasJornadaProps = {
  alertas: readonly AlertaJornada[];
  /** Lleva al panel y lo despliega. */
  onIrAlPanel: () => void;
};

const AlertasJornada: FC<AlertasJornadaProps> = ({ alertas, onIrAlPanel }) => {
  const total = pendientesDelChip(alertas);
  const texto = total === 1 ? "1 alerta" : `${total} alertas`;
  return (
    <span data-alertas-jornada={total}>
      <Badge
        variante={total > 0 ? "warning" : "ghost"}
        aria-label={total > 0 ? `${texto}: ver el estado de la jornada` : "Sin bloqueos: ver el estado de la jornada"}
        onClick={onIrAlPanel}
      >
        {total > 0 ? `⚠ ${texto}` : "✓ Sin bloqueos"}
      </Badge>
    </span>
  );
};

export default AlertasJornada;
