/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: ToastContainer.tsx
 * Responsabilidad: Los avisos breves (toasts) del servicio `utils/mensaje.ts`, con el aspecto de la
 *   sección 16 del DS: arriba a la derecha (`--app-toast-top`), tarjeta blanca de radio .85rem con el
 *   borde izquierdo del color de su familia, icono, título, texto opcional, acciones y ✕.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Lee el almacén con `useSyncExternalStore`; la API `toast.*` no cambia. Cada aviso se va solo a los
 * 3 s (los de error a los 5 s) y la cuenta se PAUSA mientras el ratón o el foco están encima. Como
 * mucho tres: el servicio saca al más viejo. Se anuncia con `role="status"` (el de error,
 * `role="alert"`) y lleva siempre su texto, no solo el color (regla 6). Lo monta `MensajeHost`.
 * `MuestraToast` es la misma tarjeta quieta, para el catálogo del sistema de diseño.
 */

import { useEffect, useRef, useState, useSyncExternalStore, type FC } from "react";
import { createPortal } from "react-dom";

import Button from "./Button.tsx";
import IconoMensaje from "../common/IconoMensaje.tsx";
import Iconos from "../common/Iconos.tsx";
import {
  DURACION_TOAST_ERROR_MS,
  DURACION_TOAST_MS,
  leerMensajes,
  quitarToast,
  suscribirMensajes,
  type EntradaToast,
  type FamiliaToast,
} from "../../utils/mensaje.ts";

const TarjetaToast: FC<{ entrada: EntradaToast }> = ({ entrada }) => {
  const [pausado, setPausado] = useState(false);
  /** Lo que le queda de tiempo; se descuenta al pausar. */
  const restante = useRef(entrada.familia === "error" ? DURACION_TOAST_ERROR_MS : DURACION_TOAST_MS);

  useEffect(() => {
    if (pausado) return undefined;
    const inicio = Date.now();
    const temporizador = window.setTimeout(() => quitarToast(entrada.id), restante.current);
    return () => {
      window.clearTimeout(temporizador);
      restante.current = Math.max(0, restante.current - (Date.now() - inicio));
    };
  }, [pausado, entrada.id]);

  return (
    <div
      role={entrada.familia === "error" ? "alert" : "status"}
      data-familia={entrada.familia}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) setPausado(false);
      }}
      className="ds-toast"
    >
      <span className="ds-toast-icono mt-0.5 flex shrink-0">
        <IconoMensaje familia={entrada.familia} tamano={18} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold text-app-strong">{entrada.titulo}</p>
        {entrada.texto && <p className="text-13 text-app-muted">{entrada.texto}</p>}
        {(entrada.accion || entrada.ver) && (
          <div className="mt-1 flex gap-3">
            {entrada.ver && (
              <Button variante="enlace" tamano="sm" onClick={entrada.ver}>
                Ver
              </Button>
            )}
            {entrada.accion && (
              <Button
                variante="enlace"
                tamano="sm"
                onClick={() => {
                  entrada.accion?.onClick();
                  quitarToast(entrada.id);
                }}
              >
                {entrada.accion.texto}
              </Button>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="Cerrar aviso"
        className="ds-toast-cerrar"
        onClick={() => quitarToast(entrada.id)}
      >
        <Iconos nombre="cerrar" />
      </button>
    </div>
  );
};

type MuestraToastProps = { familia: FamiliaToast; titulo: string; texto?: string };

/** Un aviso quieto, sin tiempo ni acciones: para el catálogo del sistema de diseño. */
export const MuestraToast: FC<MuestraToastProps> = ({ familia, titulo, texto }) => (
  <div className="ds-toast" data-familia={familia}>
    <span className="ds-toast-icono mt-0.5 flex shrink-0">
      <IconoMensaje familia={familia} tamano={18} />
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="text-sm font-semibold text-app-strong">{titulo}</p>
      {texto && <p className="text-13 text-app-muted">{texto}</p>}
    </div>
  </div>
);

const ToastContainer: FC = () => {
  const { toasts } = useSyncExternalStore(suscribirMensajes, leerMensajes, leerMensajes);
  if (toasts.length === 0) return null;
  return createPortal(
    <div role="region" aria-label="Avisos" className="ds-toasts">
      {toasts.map((entrada) => (
        <TarjetaToast key={entrada.id} entrada={entrada} />
      ))}
    </div>,
    document.body,
  );
};

export default ToastContainer;
