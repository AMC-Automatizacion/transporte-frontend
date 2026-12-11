/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: PanelEstadoJornada.tsx
 * Responsabilidad: El panel «Estado de la jornada» bajo la franja de fecha: estado del envío a la
 *   izquierda y pendientes agrupados por gravedad a la derecha, plegable.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * DESDE EL DS v4 (2026-12-11) lo pinta `ui/JornadaStatusPanel`: este componente solo le pone la
 * columna del envío (`EstadoEnvio`) y el distintivo y los botones que quedan a la vista plegado.
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`, prototipo
 * `Prototipo_Jornada_Estado_Alertas.html`. Reemplaza las franjas de ancho completo, la tarjeta de
 * estado y el popover de «N alertas». La lista llega hecha (`listaDeAlertas`): aquí solo se pinta.
 */

import { forwardRef, type ReactNode } from "react";

import JornadaStatusPanel from "../ui/JornadaStatusPanel.tsx";
import ColumnaEstadoEnvio, {
  BotonesEnvio,
  DistintivoEnvio,
  type AccionesEnvio,
  type CitaAprobador,
} from "./EstadoEnvio.tsx";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import type { AlertaJornada } from "../../utils/alertasJornada.util.ts";

type PanelEstadoJornadaProps = {
  alertas: readonly AlertaJornada[];
  plegado: boolean;
  onAlternar: () => void;
  /** El id de la alerta cuyo filtro está puesto en la tabla. */
  filtroActivo: string | null;
  onVer: (alerta: AlertaJornada) => void;
  onAsignar: () => void;
  /** Con aprobación: la columna de estado del envío. */
  envio:
    | (AccionesEnvio & {
        aprobacion: EstadoAprobacionVista;
        esAprobador: boolean;
        horaCierre: string | null;
        cita: CitaAprobador | null;
      })
    | null;
  /** Sin aprobación (departamento sin Aprobador): lo que va en la columna izquierda. */
  sinAprobacion: ReactNode;
};

const PanelEstadoJornada = forwardRef<HTMLElement, PanelEstadoJornadaProps>(
  ({ alertas, plegado, onAlternar, filtroActivo, onVer, onAsignar, envio, sinAprobacion }, ref) => (
    <JornadaStatusPanel
      ref={ref}
      pendientes={alertas}
      plegado={plegado}
      onAlternar={onAlternar}
      filtroActivo={filtroActivo}
      onVer={onVer}
      onAsignar={onAsignar}
      esAprobador={envio?.esAprobador ?? false}
      columnaEstado={envio ? <ColumnaEstadoEnvio {...envio} /> : sinAprobacion}
      distintivoPlegado={
        envio ? <DistintivoEnvio aprobacion={envio.aprobacion} esAprobador={envio.esAprobador} /> : undefined
      }
      accionesPlegado={envio ? <BotonesEnvio {...envio} /> : undefined}
    />
  ),
);

PanelEstadoJornada.displayName = "PanelEstadoJornada";

export default PanelEstadoJornada;
