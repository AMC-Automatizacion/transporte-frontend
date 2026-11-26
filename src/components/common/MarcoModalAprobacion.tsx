/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Modales de aprobación
 * Archivo: MarcoModalAprobacion.tsx
 * Responsabilidad: El marco de los modales de aprobación: cabecera azul con icono, antetítulo, título
 *   y aspa; cuerpo con su propio desplazamiento; pie con una nota a la izquierda y los botones a la
 *   derecha.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-23
 *
 * PROTOTIPO «APROBAR CUADRO» (2026-11-23, plan `transporte-backend/docs/PLAN-aprobar-cuadro-modal.md`
 * F1). 600 px de ancho (el ancho de la ventana menos 32 px en móvil), alto máximo `100vh − 32px`, y
 * solo el cuerpo se desplaza. El radio es `rounded-panel` (24, decisión D1: 18 px está fuera de la
 * escala). No reemplaza a `MensajeModal`, que usan decenas de pantallas: es el marco de los modales
 * de la aprobación, empezando por «Aprobar cuadro».
 *
 * La conducta modal es la de `MensajeModal`, por el mismo `usePanelAccesible`: foco atrapado y
 * devuelto, Escape y velo cierran solo si es la capa de arriba. Con `bloqueado` (mientras firma) no
 * cierran Escape ni el velo, y el aspa no se muestra (como el prototipo «Firmar órdenes»).
 */

import { useId, useRef, type FC, type ReactNode } from "react";
import { createPortal } from "react-dom";

import Boton from "./Boton.tsx";
import { BarraOscuraContexto } from "./barraOscura.ts";
import { usePanelAccesible } from "../../hooks/usePanelAccesible.ts";

/** Las clases de cada ancho, escritas enteras para que Tailwind las vea. */
const ANCHO = { 540: "w-[540px]", 600: "w-[600px]", 620: "w-[620px]", 820: "w-[820px]" } as const;

type MarcoModalAprobacionProps = {
  abierto: boolean;
  /** El símbolo de la caja translúcida: «✍», «✓». */
  icono: ReactNode;
  /** «APROBAR Y FIRMAR · 24/11/2026». */
  antetitulo: string;
  titulo: string;
  /** Escape, el velo y el aspa. Sin él no hay aspa. */
  onCerrar?: () => void;
  /** Mientras firma: no se cierra por ningún camino. */
  bloqueado?: boolean;
  /** A la izquierda del pie: «Esta acción no se puede deshacer». */
  nota?: ReactNode;
  /** Los botones del pie, a la derecha (el principal al final). */
  acciones: ReactNode;
  /** 600 por omisión; 620 la firma en lote, 540 la de una orden y 820 los vehículos del día. */
  ancho?: 540 | 600 | 620 | 820;
  children: ReactNode;
};

const MarcoModalAprobacion: FC<MarcoModalAprobacionProps> = ({
  abierto,
  icono,
  antetitulo,
  titulo,
  onCerrar,
  bloqueado = false,
  nota,
  acciones,
  ancho = 600,
  children,
}) => {
  const tarjeta = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const cerrar = bloqueado ? undefined : onCerrar;
  const { esCapaSuperior } = usePanelAccesible(abierto, cerrar, tarjeta);

  if (!abierto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[10003] flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        data-velo-modal=""
        onClick={() => {
          if (esCapaSuperior()) cerrar?.();
        }}
        className="app-mensaje-fondo absolute inset-0 bg-slate-950/50"
      />
      <div
        ref={tarjeta}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-busy={bloqueado || undefined}
        tabIndex={-1}
        className={`app-mensaje-caja relative flex max-h-[calc(100vh-32px)] ${ANCHO[ancho]} max-w-full flex-col overflow-hidden rounded-panel bg-base-100 text-left shadow-lg focus:outline-none`}
      >
        <BarraOscuraContexto.Provider value>
          <header className="app-cajon-barra flex shrink-0 items-start gap-3 bg-linear-135 from-secondary from-30% to-primary px-5 py-4">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-card bg-base-100/15 text-xl"
              data-icono-modal=""
            >
              {icono}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-11 font-bold uppercase tracking-[0.14em] text-app-muted">{antetitulo}</p>
              <h2 id={idTitulo} className="mt-0.5 text-xl font-bold text-app-strong">
                {titulo}
              </h2>
            </div>
            {onCerrar && !bloqueado && (
              <Boton
                variante="fantasma"
                tamano="md"
                icono="cerrar"
                aria-label="Cerrar"
                onClick={onCerrar}
              />
            )}
          </header>
        </BarraOscuraContexto.Provider>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 py-4" data-cuerpo-modal="">
          {children}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-base-200 px-5 py-3">
          {nota && (
            <p className="mr-auto min-w-0 flex-1 text-xs text-app-muted" data-nota-modal="">
              {nota}
            </p>
          )}
          {acciones}
        </footer>
      </div>
    </div>,
    document.body,
  );
};

export default MarcoModalAprobacion;
