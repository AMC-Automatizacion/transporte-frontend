/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ButtonLink.tsx
 * Responsabilidad: Un enlace de navegación con el aspecto de `Button` (misma variante y tamaño).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * NAVEGAR NO ES ACCIONAR: «Ver la Jornada del Día» lleva a otra ruta, así que sigue siendo un
 * `<Link>` (se abre en otra pestaña, el lector lo anuncia como enlace). Solo comparte el aspecto,
 * que toma de `clasesBoton`.
 */

import { useContext, type FC, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import { clasesBoton, type TamanoBoton, type VarianteBoton } from "./clasesBoton.ts";

export type ButtonLinkProps = {
  to: string;
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  icono?: NombreIcono;
  /** Dentro de una cabecera azul. */
  enBarraOscura?: boolean;
  title?: string;
  /** Solo para el acomodo, nunca para el aspecto. */
  className?: string;
  children: ReactNode;
};

const ButtonLink: FC<ButtonLinkProps> = ({
  to,
  variante = "outline",
  tamano = "md",
  icono,
  enBarraOscura = false,
  title,
  className,
  children,
}) => {
  const enBarra = useContext(BarraOscuraContexto) || enBarraOscura;
  return (
    <Link
      to={to}
      title={title}
      className={[clasesBoton(variante, tamano, enBarra), className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {icono && <Iconos nombre={icono} />}
      {children}
    </Link>
  );
};

export default ButtonLink;
