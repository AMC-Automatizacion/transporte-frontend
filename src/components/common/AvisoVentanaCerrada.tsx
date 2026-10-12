/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: AvisoVentanaCerrada.tsx
 * Responsabilidad: El aviso que lee el funcionario cuando su ventana de carga está cerrada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * UN SOLO COMPONENTE PARA EL AVISO REAL Y PARA SU VISTA PREVIA. El modal «Editar ventana de
 * carga» muestra «Así lo verá el funcionario», y esa promesa solo se cumple si las dos cosas son la
 * misma pieza: el registro (P-01), Mis operativos (P-02) y el modal lo pintan desde aquí.
 *
 * Tarjeta blanca con borde izquierdo azul de 4 px, candado y texto oscuro. El candado acompaña
 * (regla 13): el texto dice lo mismo sin él.
 */

import type { FC, ReactNode } from "react";

import Iconos from "./Iconos.tsx";

type AvisoVentanaCerradaProps = {
  children: ReactNode;
};

const AvisoVentanaCerrada: FC<AvisoVentanaCerradaProps> = ({ children }) => (
  <div
    className="flex items-start gap-2 rounded-md border border-base-300 border-l-4 border-l-primary bg-base-100 p-3 text-sm text-base-content"
  >
    <span className="mt-0.5 text-primary">
      <Iconos nombre="candado" />
    </span>
    <span className="min-w-0 leading-normal">{children}</span>
  </div>
);

export default AvisoVentanaCerrada;
