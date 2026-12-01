/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Button.tsx
 * Responsabilidad: El botón único de la aplicación: variante, tamaño, icono, carga, tooltip y
 *                  apagado con su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Las clases las decide `clasesBoton` (`ui/clasesBoton.ts`); aquí solo la conducta.
 *
 * APAGADO CON `aria-disabled`, NUNCA CON `disabled`. Un `:disabled` pierde el puntero y su motivo
 * no se vería nunca. Con `aria-disabled` el botón queda al 45 %, con el cursor «no permitido», y el
 * clic (y el envío del formulario) se descarta aquí. Mientras `cargando`, igual, con el giro junto
 * al texto. `onClickApagado` se llama en lugar de `onClick` cuando está apagado (no cargando): el
 * «Guardar» de un cajón con pendientes lleva al primer error.
 *
 * TOOLTIP. Con `tooltip`, o con `cuadrado` + `etiqueta` (solo icono), el botón va dentro de
 * `Tooltip` y el motivo de apagado se lee ahí. Sin ninguno de los dos, el motivo va al `title`
 * (lo que hacía el botón anterior; fase 3 lo lleva al tooltip pantalla por pantalla).
 *
 * BARRA AZUL. `enBarraOscura`, o `BarraOscuraContexto`, le dan el aspecto claro de la cabecera del
 * cajón heredado. Se retira cuando el cajón pase a la cabecera blanca del DS.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useContext,
  type ButtonHTMLAttributes,
  type FC,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import { clasesBoton, type TamanoBoton, type VarianteBoton } from "./clasesBoton.ts";
import Tooltip from "./Tooltip.tsx";

type Nativos = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "style" | "disabled" | "type" | "onClick" | "children"
>;

export type ButtonProps = Nativos & {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  /** Icono a la izquierda del texto. */
  icono?: NombreIcono;
  /** Solo icono: cuadrado, con `etiqueta` como nombre accesible y tooltip. */
  cuadrado?: boolean;
  /** Nombre accesible del botón de solo icono (y texto de su tooltip). */
  etiqueta?: string;
  /** Texto del tooltip; si el botón está apagado, manda el motivo. */
  tooltip?: string | null;
  cargando?: boolean;
  deshabilitado?: boolean;
  /** Por qué está apagado; lo apaga aunque `deshabilitado` no venga. */
  motivoDeshabilitado?: string | null;
  /** Dentro de una cabecera azul. */
  enBarraOscura?: boolean;
  type?: "button" | "submit";
  onClick?: (evento: MouseEvent<HTMLButtonElement>) => void;
  /** Se llama en lugar de `onClick` cuando el botón está apagado (no mientras carga). */
  onClickApagado?: () => void;
  children?: ReactNode;
  /** Solo para el acomodo (`w-full`, `flex-1`…), nunca para el aspecto. */
  className?: string;
  /** Disparador de un menú: anuncia que abre una lista y si está abierta. */
  expandido?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

const Button: FC<ButtonProps> = ({
  variante = "outline",
  tamano = "md",
  icono,
  cuadrado = false,
  etiqueta,
  tooltip,
  cargando = false,
  deshabilitado = false,
  motivoDeshabilitado,
  enBarraOscura = false,
  type = "button",
  onClick,
  onClickApagado,
  children,
  className,
  expandido,
  title,
  ref,
  ...nativos
}) => {
  const enBarra = useContext(BarraOscuraContexto) || enBarraOscura;
  const apagado = deshabilitado || Boolean(motivoDeshabilitado) || cargando;
  const sinTexto = children === undefined || children === null || children === "";
  const textoTooltip = tooltip ?? (cuadrado || sinTexto ? etiqueta : undefined);
  const conTooltip = Boolean(textoTooltip);
  const clases = [
    clasesBoton(variante, tamano, enBarra),
    cuadrado || sinTexto ? "btn-square" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const boton = (
    <button
      {...nativos}
      ref={ref}
      type={type}
      className={clases}
      aria-label={nativos["aria-label"] ?? (sinTexto ? etiqueta : undefined)}
      title={conTooltip ? title : motivoDeshabilitado || title}
      aria-disabled={apagado || undefined}
      aria-busy={cargando || undefined}
      aria-haspopup={expandido === undefined ? nativos["aria-haspopup"] : "menu"}
      aria-expanded={expandido ?? nativos["aria-expanded"]}
      onClick={(evento) => {
        if (apagado) {
          evento.preventDefault();
          if (!cargando) onClickApagado?.();
          return;
        }
        onClick?.(evento);
      }}
    >
      {cargando ? (
        <span className="loading loading-spinner loading-sm" aria-hidden="true" />
      ) : (
        icono && <Iconos nombre={icono} />
      )}
      {children}
    </button>
  );

  if (!conTooltip) return boton;
  return <Tooltip texto={motivoDeshabilitado || textoTooltip}>{boton}</Tooltip>;
};

export default Button;
