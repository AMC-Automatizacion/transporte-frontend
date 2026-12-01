/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: ChipPlazo.tsx
 * Responsabilidad: El chip de plazo o ventana: abierto, por cerrar (o por abrir) y cerrado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 12 del DS: píldora de 1.75rem, 700. Abierto en verde («Abierto hasta 1:49 PM»), por
 * cerrar en el tono del plazo («Cierra 1:49 PM · quedan 28 min») y cerrado en rojo sólido. Va en
 * la zona de acciones de `HeaderPage`. Las horas del texto las escribe quien lo usa con
 * `formatHora12`. El reloj es decorativo: el texto dice el estado (regla 6).
 */

import type { FC, HTMLAttributes, ReactNode } from "react";

import Iconos from "../common/Iconos.tsx";

export type EstadoPlazo = "abierto" | "porCerrar" | "cerrado";

const CLASE: Record<EstadoPlazo, string> = {
  abierto: "ds-plazo-abierto",
  porCerrar: "",
  cerrado: "ds-plazo-cerrado",
};

export type ChipPlazoProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  estado: EstadoPlazo;
  /** El texto del chip; si no llega, `children`. */
  texto?: ReactNode;
  children?: ReactNode;
  /** Sin el reloj. */
  sinIcono?: boolean;
};

const ChipPlazo: FC<ChipPlazoProps> = ({
  estado,
  texto,
  children,
  sinIcono = false,
  className,
  ...atributos
}) => (
  <span
    {...atributos}
    data-plazo={estado}
    className={["ds-plazo", CLASE[estado], className ?? ""].filter(Boolean).join(" ")}
  >
    {!sinIcono && <Iconos nombre={estado === "abierto" ? "check" : "horario"} />}
    {texto ?? children}
  </span>
);

export default ChipPlazo;
