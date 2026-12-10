/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Combobox.tsx
 * Responsabilidad: La lista desplegable propia del DS cuando cada opción tiene que explicarse: un
 *   botón `combobox` con su `listbox` en un portal y la explicación de la opción activa al lado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * NACE DE «TRANSPORTE REQUERIDO» (2026-10-07; pasa a `ui/` el 2026-11-26). Un `<select>` nativo no
 * puede mostrar la explicación de la opción que se recorre con el ratón o con ↑/↓. Sigue el patrón
 * ARIA de lista desplegable: el foco se queda en el botón (`role="combobox"`) y la opción activa se
 * anuncia con `aria-activedescendant`; cada opción (`role="option"`) se describe con su texto
 * (`aria-describedby`, oculto) y la explicación VISIBLE se abre al lado de la lista, a la altura de
 * la opción activa (a la derecha o, si no cabe, a la izquierda).
 *
 * TECLADO: ↓/↑ abren y recorren, Inicio y Fin van a los extremos, Enter o Espacio eligen (o abren),
 * Escape cierra sin cambiar y Tab cierra. Una opción con `motivoApagada` se ve apagada con su motivo
 * y no se elige.
 *
 * MEDIDAS: la lista tiene un ancho mínimo PROPIO (`anchoMinimoLista`, no hereda el del botón) y cada
 * opción va en una línea; la explicación, como mucho `anchoMaximoExplicacion`. Los dos anchos y la
 * posición calculada van en `style` (D8), como en `usePanelFlotante`. El botón tiene el aspecto del
 * `select` del DS; `className` es solo para su acomodo (`min-w-56 shrink-0`).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

import { usePanelFlotante } from "../../hooks/usePanelFlotante.ts";

export type OpcionCombobox<T extends string> = {
  valor: T;
  nombre: string;
  /** La explicación de la opción: va oculta en su descripción y visible al lado de la lista. */
  descripcion: string;
  /** Una marca corta tras el nombre, en el botón y en la lista («(sugerido)»). */
  marca?: string;
  /** Apagada: se ve con este motivo y no se elige. */
  motivoApagada?: string;
};

export type ComboboxProps<T extends string> = {
  opciones: OpcionCombobox<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  /** Id del rótulo visible que nombra al combo y a su lista. */
  idEtiqueta: string;
  /** Id de un texto que describe al combo (la línea con la explicación de lo elegido). */
  idDescripcion?: string;
  obligatorio?: boolean;
  deshabilitado?: boolean;
  /** Ancho mínimo de la lista, en px. */
  anchoMinimoLista?: number;
  /** Ancho máximo de la explicación que se abre al lado, en px. */
  anchoMaximoExplicacion?: number;
  /** Solo para el acomodo del botón. */
  className?: string;
};

const SEPARACION_EXPLICACION = 4;
const MARGEN_VENTANA = 8;

/** La lista y la explicación al lado: la superficie de los menús del DS. */
const CLASE_PANEL =
  "rounded-card border border-base-300 bg-base-100 p-2 text-sm text-base-content shadow-pop";

function Combobox<T extends string>({
  opciones,
  valor,
  onCambiar,
  idEtiqueta,
  idDescripcion,
  obligatorio = false,
  deshabilitado = false,
  anchoMinimoLista,
  anchoMaximoExplicacion = 320,
  className,
}: ComboboxProps<T>) {
  const base = useId();
  const idLista = `${base}-lista`;
  const idOpcion = (indice: number) => `${base}-opcion-${indice}`;
  const idTextoOpcion = (indice: number) => `${base}-descripcion-${indice}`;

  const indiceElegido = Math.max(
    0,
    opciones.findIndex((opcion) => opcion.valor === valor),
  );
  const elegida = opciones[indiceElegido];

  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(indiceElegido);

  const botonRef = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const explicacionRef = useRef<HTMLDivElement>(null);

  const cerrarLista = useCallback(() => setAbierto(false), []);
  const estiloLista = usePanelFlotante(abierto, botonRef, listaRef, cerrarLista, {
    anchoMinimo: anchoMinimoLista,
  });

  /** La explicación, fija, nace fuera de la vista hasta medirse. */
  const estiloExplicacion: CSSProperties = {
    position: "fixed",
    top: -9999,
    left: 0,
    zIndex: "var(--z-popover)",
    maxWidth: anchoMaximoExplicacion,
  };

  // La explicación de la opción activa se coloca AL LADO de la lista, a la altura de esa opción; si a
  // la derecha no cabe, a la izquierda. Se escribe en el elemento, como la posición de la lista.
  useLayoutEffect(() => {
    if (!abierto) return;
    const lista = listaRef.current;
    const explicacion = explicacionRef.current;
    const opcion = lista?.querySelector<HTMLElement>(`[data-indice="${activo}"]`);
    if (!lista || !explicacion || !opcion) return;
    const rl = lista.getBoundingClientRect();
    const ro = opcion.getBoundingClientRect();
    const ancho = Math.min(explicacion.offsetWidth || anchoMaximoExplicacion, anchoMaximoExplicacion);
    const cabeDerecha =
      rl.right + SEPARACION_EXPLICACION + ancho <= window.innerWidth - MARGEN_VENTANA;
    const left = cabeDerecha
      ? rl.right + SEPARACION_EXPLICACION
      : Math.max(MARGEN_VENTANA, rl.left - SEPARACION_EXPLICACION - ancho);
    Object.assign(explicacion.style, {
      top: `${Math.max(MARGEN_VENTANA, ro.top)}px`,
      left: `${left}px`,
    });
  }, [abierto, activo, anchoMaximoExplicacion]);

  const abrir = () => {
    if (deshabilitado) return;
    setActivo(indiceElegido);
    setAbierto(true);
  };

  const elegir = (indice: number) => {
    const opcion = opciones[indice];
    if (!opcion || opcion.motivoApagada) return;
    onCambiar(opcion.valor);
    setAbierto(false);
    botonRef.current?.focus();
  };

  const alTeclear = (evento: KeyboardEvent<HTMLButtonElement>) => {
    if (deshabilitado) return;
    const ultimo = opciones.length - 1;
    switch (evento.key) {
      case "ArrowDown":
        evento.preventDefault();
        if (!abierto) abrir();
        else setActivo((i) => Math.min(ultimo, i + 1));
        break;
      case "ArrowUp":
        evento.preventDefault();
        if (!abierto) abrir();
        else setActivo((i) => Math.max(0, i - 1));
        break;
      case "Home":
        if (abierto) {
          evento.preventDefault();
          setActivo(0);
        }
        break;
      case "End":
        if (abierto) {
          evento.preventDefault();
          setActivo(ultimo);
        }
        break;
      case "Enter":
      case " ":
        evento.preventDefault();
        if (abierto) elegir(activo);
        else abrir();
        break;
      case "Escape":
        if (abierto) {
          evento.preventDefault();
          setAbierto(false);
        }
        break;
      case "Tab":
        setAbierto(false);
        break;
      default:
        break;
    }
  };

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        role="combobox"
        className={["select text-left", className ?? ""].filter(Boolean).join(" ")}
        aria-labelledby={idEtiqueta}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-required={obligatorio || undefined}
        aria-describedby={idDescripcion}
        aria-activedescendant={abierto ? idOpcion(activo) : undefined}
        disabled={deshabilitado}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        onKeyDown={alTeclear}
      >
        <span className="whitespace-nowrap">
          {elegida?.nombre}
          {elegida?.marca && <span className="ml-1 text-xs text-app-muted">{elegida.marca}</span>}
        </span>
      </button>

      {abierto &&
        createPortal(
          <ul
            ref={listaRef}
            id={idLista}
            role="listbox"
            aria-labelledby={idEtiqueta}
            style={estiloLista}
            className={`${CLASE_PANEL} flex flex-col gap-1`}
          >
            {opciones.map((opcion, indice) => {
              const esActiva = indice === activo;
              const esElegida = indice === indiceElegido;
              const apagada = opcion.motivoApagada;
              return (
                <li
                  key={opcion.valor}
                  id={idOpcion(indice)}
                  data-indice={indice}
                  role="option"
                  aria-selected={esElegida}
                  aria-disabled={apagada ? true : undefined}
                  aria-describedby={idTextoOpcion(indice)}
                  className={`rounded-field px-2 py-1 ${apagada ? "cursor-not-allowed text-app-disabled" : "cursor-pointer"} ${esActiva ? "bg-primary/10" : ""}`}
                  onMouseEnter={() => setActivo(indice)}
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={() => elegir(indice)}
                >
                  <span className={`whitespace-nowrap ${esElegida ? "font-semibold" : ""}`}>
                    {opcion.nombre}
                    {opcion.marca && (
                      <span className="ml-1 text-xs font-normal text-app-muted">{opcion.marca}</span>
                    )}
                    {apagada && <span className="ml-1 text-xs font-normal">· {apagada}</span>}
                  </span>
                  {/* Para el lector de pantalla; la que se VE va al lado de la lista. */}
                  <span id={idTextoOpcion(indice)} className="sr-only">
                    {opcion.descripcion}
                  </span>
                </li>
              );
            })}
          </ul>,
          document.body,
        )}

      {/* La explicación de la opción activa (ratón y ↑/↓), al lado de la lista. */}
      {abierto &&
        createPortal(
          <div
            ref={explicacionRef}
            aria-hidden="true"
            data-explicacion-opcion=""
            style={estiloExplicacion}
            className={`${CLASE_PANEL} text-xs`}
          >
            {opciones[activo]?.descripcion}
          </div>,
          document.body,
        )}
    </>
  );
}

export default Combobox;
