/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Field.tsx
 * Responsabilidad: El envoltorio de todo campo: etiqueta, obligatorio, control, ayuda o error.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 09 del DS: etiqueta arriba en mayúsculas (12 px, 700, muted) con el `*` rojo; el error
 * reemplaza a la ayuda, en rojo de 12 px con su icono. Reemplaza a `CampoDrawer`, `CampoCajon` y
 * a la envoltura de `FormikField`.
 *
 * EL CONTROL SE VINCULA SOLO. Si `children` es UN elemento, recibe `id`, `aria-describedby`,
 * `aria-invalid` y `aria-required` (los que traiga el control mandan). Si es una función, se le
 * entregan esos mismos atributos. Con `vincular={false}` el control llega tal cual: lo usa quien
 * ya los pone a mano (los cajones de Flota).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  cloneElement,
  isValidElement,
  useId,
  type FC,
  type ReactElement,
  type ReactNode,
} from "react";

import Iconos from "../common/Iconos.tsx";

/** Lo que el campo entrega a su control. */
export type PropsControlCampo = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
};

export type FieldProps = {
  etiqueta: ReactNode;
  obligatorio?: boolean;
  /** Sinónimo de `obligatorio` (API de `CampoDrawer`). */
  requerido?: boolean;
  ayuda?: ReactNode;
  error?: string | null;
  /** El `id` del control; si no se da, se genera. */
  htmlFor?: string;
  /** Sinónimo de `htmlFor` (API de `CampoDrawer` y `CampoCajon`). */
  id?: string;
  /** Ocupa las dos columnas de su rejilla. */
  ancha?: boolean;
  /** La etiqueta solo para el lector de pantalla. */
  etiquetaOculta?: boolean;
  /** Una señal propia bajo el control («Falta este dato»). */
  senal?: ReactNode;
  /** El error con `role="alert"` (se anuncia al aparecer). */
  anunciarError?: boolean;
  /** Si el campo vincula su control (por omisión, sí). */
  vincular?: boolean;
  /** Solo para el acomodo. */
  className?: string;
  children:
    | ReactElement<Partial<PropsControlCampo>>
    | ((props: PropsControlCampo) => ReactNode)
    | ReactNode;
};

const Field: FC<FieldProps> = ({
  etiqueta,
  obligatorio = false,
  requerido = false,
  ayuda,
  error,
  htmlFor,
  id,
  ancha = false,
  etiquetaOculta = false,
  senal,
  anunciarError = false,
  vincular = true,
  className,
  children,
}) => {
  const generado = useId();
  const idControl = htmlFor ?? id ?? generado;
  const idAyuda = `${idControl}-ayuda`;
  const idError = `${idControl}-error`;
  const esObligatorio = obligatorio || requerido;

  const describe = error ? idError : ayuda ? idAyuda : "";
  const props: PropsControlCampo = {
    id: idControl,
    "aria-describedby": describe || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-required": esObligatorio || undefined,
  };

  let control: ReactNode;
  if (typeof children === "function") {
    control = children(props);
  } else if (vincular && isValidElement<Partial<PropsControlCampo>>(children)) {
    const propios = children.props;
    control = cloneElement(children, {
      id: propios.id ?? props.id,
      "aria-describedby": propios["aria-describedby"] ?? props["aria-describedby"],
      "aria-invalid": propios["aria-invalid"] ?? props["aria-invalid"],
      "aria-required": propios["aria-required"] ?? props["aria-required"],
    });
  } else {
    control = children;
  }

  return (
    <div
      className={[
        "flex min-w-0 flex-col gap-1.5",
        ancha ? "md:col-span-2" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <label
        htmlFor={idControl}
        className={etiquetaOculta ? "sr-only" : "ds-field-label"}
      >
        {etiqueta}
        {esObligatorio && (
          <span className="ds-field-obligatorio" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {control}
      {senal}
      {error ? (
        <p
          id={idError}
          role={anunciarError ? "alert" : undefined}
          className="ds-field-error flex items-start gap-1"
        >
          <span className="mt-px shrink-0">
            <Iconos nombre="alerta" />
          </span>
          <span className="min-w-0">{error}</span>
        </p>
      ) : (
        ayuda && (
          <p id={idAyuda} className="ds-field-ayuda">
            {ayuda}
          </p>
        )
      )}
    </div>
  );
};

export default Field;
