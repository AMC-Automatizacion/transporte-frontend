/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Alert.tsx
 * Responsabilidad: El aviso en línea sobre el contenido que afecta, con su acción si la hay.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 15 del DS: alerta SÓLIDA del color de su familia (warning, info, error, success), radio
 * .75rem, icono, texto y, si hay solución, su botón a la derecha. Dentro de modales, la misma.
 * No hay alerta gris (2026-11-27, plan `PLAN-ajustes-design-system.md`): lo que solo informa va en
 * `info`.
 *
 * Reemplaza a `AvisoEnLinea`: sus variantes en español siguen valiendo (advertencia → warning,
 * exito → success, neutro → info) y `data-variante` conserva el nombre que llegó, que es el que
 * leen las pruebas. Rol: `alert` para el error, `status` para el resto, salvo `rol`.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { isValidElement, type FC, type ReactNode } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";

export type VarianteAlertaDs = "warning" | "info" | "error" | "success";

/** Los nombres de `AvisoEnLinea` (fase 3 los retira). */
export type VarianteAlertaHeredada = "advertencia" | "exito" | "neutro";

export type VarianteAlerta = VarianteAlertaDs | VarianteAlertaHeredada;

const VARIANTE_DS: Record<VarianteAlerta, VarianteAlertaDs> = {
  warning: "warning",
  info: "info",
  error: "error",
  success: "success",
  advertencia: "warning",
  exito: "success",
  neutro: "info",
};

const ICONO: Record<VarianteAlertaDs, NombreIcono> = {
  warning: "alerta",
  info: "informacion",
  error: "alerta",
  success: "check",
};

/** El botón de la alerta: su color lo pone la familia (`ds-controles.css`). */
const CLASE_BOTON_ACCION = "btn btn-sm ds-btn ds-alerta-boton";

export type AccionAlerta = { texto: string; onClick: () => void };

export type AlertProps = {
  variante: VarianteAlerta;
  /** Una primera línea en negrita, opcional. */
  titulo?: string;
  children?: ReactNode;
  /** Un botón a la derecha («Reintentar»): `{ texto, onClick }` o el nodo que llegue. */
  accion?: AccionAlerta | ReactNode;
  /** Fuerza el rol accesible; por omisión, `alert` para el error y `status` para el resto. */
  rol?: "alert" | "status";
  /** Menos relleno y texto de 13 px, para avisos dentro de una barra (2026-11-30). */
  compacto?: boolean;
  /** Solo para el acomodo (`mt-2`), nunca para el aspecto. */
  className?: string;
};

const esAccionAlerta = (valor: unknown): valor is AccionAlerta =>
  typeof valor === "object" &&
  valor !== null &&
  !isValidElement(valor) &&
  "texto" in valor &&
  "onClick" in valor;

const Alert: FC<AlertProps> = ({ variante, titulo, children, accion, rol, compacto = false, className }) => {
  const ds = VARIANTE_DS[variante];
  return (
    <div
      role={rol ?? (ds === "error" ? "alert" : "status")}
      data-variante={variante}
      className={["ds-alerta", `ds-alerta-${ds}`, compacto ? "ds-alerta-compacta" : "", className ?? ""].filter(Boolean).join(" ")}
    >
      <span className="shrink-0 text-base leading-none" aria-hidden="true" data-icono={ds}>
        <Iconos nombre={ICONO[ds]} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div>{children}</div>}
      </div>
      {accion && (
        <div className="ds-alerta-accion">
          {esAccionAlerta(accion) ? (
            <button
              type="button"
              className={CLASE_BOTON_ACCION}
              onClick={accion.onClick}
            >
              {accion.texto}
            </button>
          ) : (
            accion
          )}
        </div>
      )}
    </div>
  );
};

export default Alert;
