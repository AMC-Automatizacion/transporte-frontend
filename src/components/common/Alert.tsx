/**
 * Microservicio: resolucion
 * Módulo: N/A
 * Feature: Alert
 * Archivo: Alert.tsx
 * Responsabilidad: Renderizar alertas reutilizables con variantes parametrizables (error, warning, success, info)
 * Desarrollador: Johan Freire
 * Fecha: 2026-04-14
 */
import { type FC } from "react";
// import Iconos from "./Iconos";

export type AlertVariant = "error" | "warning" | "success" | "info";

type AlertProps = {
  variant: AlertVariant;
  message: string;
  className?: string;
  icon?: string;
};


// Mapeo de variantes a clases Tailwind DaisyUI
const VARIANT_CLASSES: Record<AlertVariant, string> = {
  error: "alert alert-error",
  warning: "alert alert-warning",
  success: "alert alert-success",
  info: "alert alert-info",
};

// // Mapeo de variantes a iconos predeterminados
// const VARIANT_ICONS: Record<AlertVariant, string> = {
//   error: "cerrar", // faCircleXmark
//   warning: "advertencia", // puedes cambiar a otro ícono disponible
//   success: "resolucion", // faFileCircleCheck
//   info: "informacion", // será mapeado a otro ícono si es necesario
// };

// const Alert: FC<AlertProps> = ({ variant, message, className, icon }) => {
const Alert: FC<AlertProps> = ({ variant, message, className }) => {
  const alertClass = className || VARIANT_CLASSES[variant];
  // const iconName = icon || VARIANT_ICONS[variant];

  return (
    <div
      role="alert"
      className={alertClass}
    >
      {/* <Iconos nombre={iconName} /> */}
      <span>{message}</span>
    </div>
  );
};

export default Alert;
