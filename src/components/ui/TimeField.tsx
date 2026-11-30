/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: TimeField.tsx
 * Responsabilidad: El campo de hora: se escribe y se guarda en «HH:mm», y debajo se lee en 12 h.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * D2 del plan: toda hora que se MUESTRA va en 12 h («1:49 PM», `formatHora12`); lo que se envía
 * al servidor sigue en «HH:mm». El control es un texto de cinco caracteres con teclado numérico
 * (el `type="time"` nativo pinta la hora según el navegador). `lista` ofrece las horas en punto y
 * a la media (`horasSeleccionables`) en un `<datalist>`: se teclea «14» y sugiere 14:00 y 14:30.
 * Con `etiqueta` se envuelve en `Field`; sin ella, el control y su hora en 12 h van solos (en una
 * fila de tabla) y el nombre accesible llega por `aria-label`.
 *
 * OPCIONES DEL SELECTOR DE PERSONAL (2026-11-26, todas opcionales y compatibles):
 * · `tecleoLibre`: lo tecleado llega tal cual a `onCambio` (sin tope de cinco caracteres ni dos
 *   puntos automáticos). Es el contrato de los cajones de edición y adicional, donde la página
 *   valida el horario por persona y explica el error bajo ella.
 * · `idLista`: usa un `<datalist>` que ya pinta la pantalla (uno compartido por treinta campos) en
 *   lugar del propio.
 * · `compacto`: 2rem de alto, para las filas de personas.
 * · `sinHora12`: sin la línea en 12 h debajo, donde la fila es densa y la lista ya dice la hora en
 *   12 h en cada opción.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useId, type FC } from "react";

import { formatHora12, horasSeleccionables } from "../../utils/horario.util.ts";
import Field from "./Field.tsx";

export type TimeFieldProps = {
  /** La hora en «HH:mm»; vacía mientras no se escribe. */
  valor: string;
  onCambio: (valor: string) => void;
  etiqueta?: string;
  /** Nombre accesible cuando no hay etiqueta visible. */
  "aria-label"?: string;
  /**
   * Un texto de ayuda propio que describe el control (la línea común bajo dos horas, el rango de un
   * parámetro). Se usa cuando no hay error ni `ayuda` del campo (2026-11-26, opcional).
   */
  "aria-describedby"?: string;
  id?: string;
  obligatorio?: boolean;
  ayuda?: string;
  /** Mensaje de error, o `true` para solo marcar el borde. */
  error?: string | boolean | null;
  deshabilitado?: boolean;
  /** Ofrece las horas :00 y :30 en una lista. */
  lista?: boolean;
  placeholder?: string;
  onBlur?: () => void;
  /** Solo para el acomodo del control. */
  className?: string;
  /** Entrega lo tecleado tal cual, sin tope de largo ni dos puntos automáticos. */
  tecleoLibre?: boolean;
  /** Id de un `<datalist>` de la pantalla, en lugar del propio de `lista`. */
  idLista?: string;
  /** Compacto (2rem): filas de personas. */
  compacto?: boolean;
  /** Sin la hora en 12 h debajo del control. */
  sinHora12?: boolean;
};

/** Una hora de reloj completa, «HH:mm» (cualquier minuto: la granularidad la valida quien la usa). */
const PATRON_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Deja solo dígitos y pone los dos puntos al tercer carácter: «1430» → «14:30». */
const comoHoraTecleada = (texto: string): string => {
  if (texto.includes(":")) return texto.slice(0, 5);
  const digitos = texto.replace(/\D/g, "").slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : digitos;
};

const TimeField: FC<TimeFieldProps> = ({
  valor,
  onCambio,
  etiqueta,
  "aria-label": etiquetaAccesible,
  "aria-describedby": describePropio,
  id,
  obligatorio = false,
  ayuda,
  error,
  deshabilitado = false,
  lista = false,
  placeholder = "HH:MM",
  onBlur,
  className,
  tecleoLibre = false,
  idLista: idListaExterna,
  compacto = false,
  sinHora12 = false,
}) => {
  const generado = useId();
  const idControl = id ?? generado;
  const idLista = idListaExterna ?? `${idControl}-horas`;
  const valida = PATRON_HORA.test(valor);
  const hayError = Boolean(error);

  const control = (
    <div className="flex flex-col gap-1">
      <input
        id={idControl}
        type="text"
        inputMode={tecleoLibre ? undefined : "numeric"}
        maxLength={tecleoLibre ? undefined : 5}
        autoComplete="off"
        placeholder={placeholder}
        aria-label={etiqueta ? undefined : etiquetaAccesible}
        aria-required={obligatorio || undefined}
        aria-invalid={hayError || undefined}
        aria-describedby={
          typeof error === "string" && error
            ? `${idControl}-error`
            : ayuda && etiqueta
              ? `${idControl}-ayuda`
              : describePropio
        }
        list={lista || idListaExterna ? idLista : undefined}
        disabled={deshabilitado}
        value={valor}
        onChange={(evento) =>
          onCambio(tecleoLibre ? evento.target.value : comoHoraTecleada(evento.target.value))
        }
        onBlur={onBlur}
        className={[
          "input w-full font-mono",
          compacto ? "input-sm" : "",
          hayError ? "input-error" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      />
      {lista && !idListaExterna && (
        <datalist id={idLista}>
          {horasSeleccionables().map((hora) => (
            <option key={hora} value={hora} />
          ))}
        </datalist>
      )}
      {valida && !sinHora12 && (
        <span className="ds-hora-12" aria-hidden="true">
          {formatHora12(valor)}
        </span>
      )}
    </div>
  );

  if (!etiqueta) return control;
  return (
    <Field
      etiqueta={etiqueta}
      htmlFor={idControl}
      obligatorio={obligatorio}
      ayuda={ayuda}
      error={typeof error === "string" ? error : null}
      vincular={false}
    >
      {control}
    </Field>
  );
};

export default TimeField;
