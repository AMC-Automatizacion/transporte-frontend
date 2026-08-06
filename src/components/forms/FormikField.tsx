/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Componentes helper para campos de formulario con Formik
 * Archivo: FormikField.tsx
 * Responsabilidad: Proporcionar componentes reutilizables para inputs, selects y textareas
 * Desarrollador: Johan Freire
 * Fecha: 2026-04-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REFACTORIZADO EN M-22 · requisito D-01 de `MODULE_REVIEW.md`.
 *
 * Había **seis componentes casi idénticos** —texto, número, correo, teléfono, fecha y
 * área de texto—: la misma etiqueta, el mismo asterisco de obligatorio, la misma lectura
 * de `touched`/`errors` y el mismo pie de error, copiados uno tras otro. Cambiar cómo se
 * muestra un error exigía tocar seis sitios y acertar en los seis.
 *
 * Ahora hay **una envoltura** —`CampoEnvoltura`— y **un campo de texto** parametrizado
 * por su `type`. Los seis nombres exportados se conservan: son el contrato que heredarán
 * los campos de las nueve pantallas, y cambiarlos obligaría a reescribirlas.
 *
 * Se hizo ahora porque **todavía no tiene consumidores**. Después lo heredarían nueve
 * pantallas, y entonces ya no sería una refactorización sino una migración.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { type FieldProps } from "formik";
import React from "react";

interface BaseFieldProps extends FieldProps {
  label: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

interface SelectInputProps extends BaseFieldProps {
  options: Array<{ value: number | string; label: string }>;
  onCustomChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

interface CheckboxInputProps extends FieldProps {
  label: string;
  disabled?: boolean;
}

interface RatioInputProps extends FieldProps {
  label: string;
  disabled?: boolean;
  value?: string | number;
}

interface FileInputProps extends BaseFieldProps {
  accept?: string;
}

/**
 * Mensaje de error visible del campo, o cadena vacía.
 *
 * Un error solo se muestra si el campo fue tocado: avisar antes de que la persona haya
 * escrito nada convierte un formulario recién abierto en una pantalla llena de rojo.
 */
const errorVisible = (form: FieldProps["form"], nombre: string): string => {
  const tocado = Boolean(form.touched[nombre]);
  const error = form.errors[nombre];

  return tocado && typeof error === "string" ? error : "";
};

/** Clases del control, con su variante de error. */
const clasesDeControl = (
  base: string,
  hayError: boolean,
  extra: string,
): string =>
  `app-modules-modal-input ${base} w-full transition-all ${
    hayError ? `${base}-error` : `focus:${base}-primary`
  } ${extra}`;

type EnvolturaProps = {
  label: string;
  required?: boolean;
  error: string;
  children: React.ReactNode;
};

/**
 * La etiqueta, el asterisco de obligatorio y el pie de error.
 *
 * Es la parte que se repetía seis veces. Tenerla una sola vez significa que el día que
 * cambie la forma de mostrar un error —o el criterio de accesibilidad del asterisco—
 * cambia en un sitio y los seis campos lo heredan.
 */
export const CampoEnvoltura: React.FC<EnvolturaProps> = ({
  label,
  required = false,
  error,
  children,
}) => (
  <div className="app-modules-modal-field form-control w-full">
    <label className="label">
      <span className="app-modules-modal-label label-text font-medium">
        {label}
        {required && <span className="text-error ml-1">*</span>}
      </span>
    </label>
    {children}
    {error && (
      <label className="label">
        <span className="label-text-alt text-error">{error}</span>
      </label>
    )}
  </div>
);

/** Los cinco tipos de entrada de texto que comparten implementación. */
type TipoTexto = "text" | "number" | "email" | "tel";

/**
 * Campo de entrada de texto, parametrizado por su tipo.
 *
 * `TextInput`, `NumberInput`, `EmailInput` y `PhoneInput` son este mismo componente con
 * un `type` distinto: era la única diferencia entre los cuatro originales.
 */
const CampoTexto: React.FC<BaseFieldProps & { tipo: TipoTexto }> = ({
  field,
  form,
  label,
  placeholder,
  required = false,
  disabled = false,
  className = "",
  tipo,
}) => {
  const error = errorVisible(form, field.name);

  return (
    <CampoEnvoltura
      label={label}
      required={required}
      error={error}
    >
      <input
        {...field}
        type={tipo}
        placeholder={placeholder}
        disabled={disabled}
        className={clasesDeControl("input", Boolean(error), className)}
      />
    </CampoEnvoltura>
  );
};

/** Campo de texto reutilizable. Incluye validación visual y mensaje de error. */
export const TextInput: React.FC<BaseFieldProps> = (props) => (
  <CampoTexto
    {...props}
    tipo="text"
  />
);

/** Campo numérico. */
export const NumberInput: React.FC<BaseFieldProps> = (props) => (
  <CampoTexto
    {...props}
    tipo="number"
  />
);

/** Campo de correo. */
export const EmailInput: React.FC<BaseFieldProps> = (props) => (
  <CampoTexto
    {...props}
    tipo="email"
  />
);

/** Campo de teléfono. */
export const PhoneInput: React.FC<BaseFieldProps> = (props) => (
  <CampoTexto
    {...props}
    tipo="tel"
  />
);

/**
 * Campo de fecha.
 *
 * No comparte implementación con los anteriores porque **convierte**: acepta un `Date` y
 * devuelve un `Date`, mientras el control nativo trabaja con texto. Esa conversión es su
 * razón de existir, y meterla en el campo genérico obligaría a que los otros cuatro
 * supieran de fechas.
 */
export const DateInput: React.FC<BaseFieldProps> = ({
  field,
  form,
  label,
  required = false,
  disabled = false,
  className = "",
}) => {
  const error = errorVisible(form, field.name);
  const valor =
    field.value instanceof Date
      ? field.value.toISOString().split("T")[0]
      : (field.value as string) || "";

  return (
    <CampoEnvoltura
      label={label}
      required={required}
      error={error}
    >
      <input
        {...field}
        type="date"
        disabled={disabled}
        value={valor}
        onChange={(e) => {
          const fecha = e.target.value ? new Date(e.target.value) : null;
          void form.setFieldValue(field.name, fecha);
        }}
        className={clasesDeControl("input", Boolean(error), className)}
      />
    </CampoEnvoltura>
  );
};

/** Campo de selección. */
export const SelectInput: React.FC<SelectInputProps> = ({
  field,
  form,
  label,
  required = false,
  disabled = false,
  options,
  className = "",
  onCustomChange,
}) => {
  const error = errorVisible(form, field.name);

  return (
    <CampoEnvoltura
      label={label}
      required={required}
      error={error}
    >
      <select
        name={field.name}
        id={field.name}
        value={(field.value as string) || ""}
        onChange={(e) => {
          field.onChange(e);
          if (typeof onCustomChange === "function") onCustomChange(e);
        }}
        onBlur={() => void form.setFieldTouched(field.name, true)}
        disabled={disabled}
        className={clasesDeControl("select", Boolean(error), className)}
      >
        <option value="">Seleccionar...</option>
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </CampoEnvoltura>
  );
};

/** Campo de área de texto. */
export const TextAreaInput: React.FC<BaseFieldProps> = ({
  field,
  form,
  label,
  placeholder,
  required = false,
  disabled = false,
  className = "",
}) => {
  const error = errorVisible(form, field.name);

  return (
    <CampoEnvoltura
      label={label}
      required={required}
      error={error}
    >
      <textarea
        {...field}
        placeholder={placeholder}
        disabled={disabled}
        className={clasesDeControl("textarea", Boolean(error), className)}
        rows={3}
      />
    </CampoEnvoltura>
  );
};

/**
 * Campo de casilla.
 *
 * No usa `CampoEnvoltura`: su etiqueta va **a la derecha del control** y no encima, que
 * es la disposición propia de una casilla. Forzarla dentro de la envoltura produciría una
 * etiqueta duplicada.
 */
export const CheckboxInput: React.FC<CheckboxInputProps> = ({
  field,
  label,
  disabled = false,
}) => (
  <div className="form-control">
    <label className="label cursor-pointer">
      <input
        {...field}
        type="checkbox"
        disabled={disabled}
        checked={Boolean(field.value)}
        className="checkbox checkbox-primary"
      />
      <span className="label-text font-semibold ml-2">{label}</span>
    </label>
  </div>
);

/** Campo de opción única. Misma disposición que la casilla. */
export const RatioInput: React.FC<RatioInputProps> = ({
  field,
  label,
  disabled = false,
  value,
}) => (
  <div className="form-control">
    <label className="label cursor-pointer">
      <input
        {...field}
        type="radio"
        disabled={disabled}
        value={value}
        checked={field.value === value}
        className="radio radio-primary"
      />
      <span className="label-text font-semibold ml-2">{label}</span>
    </label>
  </div>
);

/** Campo de archivo. */
export const FileInput: React.FC<FileInputProps> = ({
  field,
  form,
  label,
  required = false,
  disabled = false,
  accept = ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.png",
  className = "",
}) => {
  const error = errorVisible(form, field.name);
  const seleccionado = (form.values as Record<string, unknown>)[field.name];
  const nombreArchivo = seleccionado instanceof File ? seleccionado.name : "";

  return (
    <CampoEnvoltura
      label={label}
      required={required}
      error={error}
    >
      <input
        type="file"
        disabled={disabled}
        accept={accept}
        onChange={(e) => {
          void form.setFieldValue(field.name, e.target.files?.[0] ?? null);
        }}
        onBlur={() => void form.setFieldTouched(field.name, true)}
        className={`${clasesDeControl("file-input", Boolean(error), className)} file-input-sm`}
      />
      {nombreArchivo && (
        <label className="label py-1">
          <span className="label-text-alt text-success text-xs">
            ✓{" "}
            {nombreArchivo.length > 40
              ? `${nombreArchivo.substring(0, 40)}...`
              : nombreArchivo}
          </span>
        </label>
      )}
    </CampoEnvoltura>
  );
};
