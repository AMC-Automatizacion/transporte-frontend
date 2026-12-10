/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: Popover.tsx
 * Responsabilidad: El popover del sistema de diseño (sección 19): 330 px que nunca pasan del ancho de
 *   la ventana, la misma cabecera, cuerpo y botones de capa que el modal en versión compacta, en un
 *   portal fijo junto a su ancla. Escape y el clic afuera lo cierran.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * POSICIÓN: la de `usePanelFlotante` (bajo el ancla o encima si abajo no cabe, desplazado para quedar
 * dentro de la ventana; con `seguir`, se recoloca al desplazar). El pie reparte la fila entre sus
 * botones con `box-sizing` y `min-width: 0`: nunca desborda (el defecto del popover del horario).
 *
 * ESCAPE (2026-12-03): lo atiende el propio popover y no lo deja pasar. Dentro de un modal, el evento
 * sube por el árbol de React hasta el modal (el portal no lo corta) y lo cerraba entero.
 *
 * FOCO: al abrir entra en el primer control del cuerpo (o del popover, o en él mismo); al cerrarse,
 * si el foco se quedó sin dueño, vuelve al ancla.
 */

import { useEffect, useId, useRef, type FC, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

import { BotonCerrarCapa } from "./Modal.tsx";
import { usePanelFlotante } from "../../hooks/usePanelFlotante.ts";

/** Lo que se puede enfocar dentro del popover. */
const ENFOCABLE =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([aria-disabled="true"]), [href], [tabindex]:not([tabindex="-1"])';

export type PopoverProps = {
  /** El elemento junto al que se abre (y al que vuelve el foco). */
  ancla: RefObject<HTMLElement | null>;
  abierto: boolean;
  /** Escape, el clic afuera y el aspa. */
  onCerrar: () => void;
  titulo: string;
  /** El texto completo del `title` cuando el título va abreviado (por omisión, el título). */
  tituloCompleto?: string;
  /** La versalita sobre el título («Horario»). */
  kicker?: string;
  /** Los botones del pie: se reparten la fila. */
  pie?: ReactNode;
  /** Recolocar al desplazar o redimensionar en vez de cerrar. */
  seguir?: boolean;
  /** Sin aspa (cuando el pie ya tiene «Cancelar»). Por omisión, con aspa. */
  conAspa?: boolean;
  /** 360 px en lugar de 330 (las áreas de Catálogos, 2026-12-01). */
  amplio?: boolean;
  /** 380 px (2026-12-03): un selector con buscador y lista. */
  selector?: boolean;
  /** «fin»: alineado al borde derecho del ancla, hacia abajo y a la izquierda (2026-12-01). */
  alinear?: "inicio" | "fin";
  children?: ReactNode;
};

const Popover: FC<PopoverProps> = ({
  ancla,
  abierto,
  onCerrar,
  titulo,
  tituloCompleto,
  kicker,
  pie,
  seguir = false,
  conAspa = true,
  amplio = false,
  selector = false,
  alinear = "inicio",
  children,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const estilo = usePanelFlotante(abierto, ancla, panel, onCerrar, { seguir, medida: children, alinear });

  // Al abrir, el foco entra; al cerrarse, si quedó sin dueño (el control desapareció), vuelve al ancla.
  useEffect(() => {
    if (!abierto) return undefined;
    const destino =
      panel.current?.querySelector<HTMLElement>(`.ds-capa-cuerpo :is(${ENFOCABLE})`) ??
      panel.current?.querySelector<HTMLElement>(ENFOCABLE) ??
      panel.current;
    destino?.focus();
    const disparador = ancla.current;
    return () => {
      const activo = document.activeElement;
      if (!activo || activo === document.body) disparador?.focus();
    };
  }, [abierto, ancla]);

  if (!abierto) return null;

  const alPulsar = (evento: KeyboardEvent) => {
    if (evento.key !== "Escape") return;
    evento.stopPropagation();
    onCerrar();
  };

  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-labelledby={idTitulo}
      tabIndex={-1}
      style={estilo}
      onKeyDown={alPulsar}
      className={
        selector
          ? "ds-popover ds-popover-selector"
          : amplio
            ? "ds-popover ds-popover-amplio"
            : "ds-popover"
      }
    >
      <div className="ds-capa-cabecera">
        <div className="flex min-w-0 flex-1 flex-col">
          {kicker && <p className="ds-capa-kicker">{kicker}</p>}
          <h3 id={idTitulo} className="ds-capa-titulo truncate" title={tituloCompleto ?? titulo}>
            {titulo}
          </h3>
        </div>
        {conAspa && <BotonCerrarCapa onClick={onCerrar} />}
      </div>
      <div className="ds-capa-cuerpo">{children}</div>
      {pie && <div className="ds-capa-pie">{pie}</div>}
    </div>,
    document.body,
  );
};

export default Popover;
