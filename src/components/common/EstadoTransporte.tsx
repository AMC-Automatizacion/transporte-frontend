/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Sistema de diseño
 * Archivo: EstadoTransporte.tsx
 * Responsabilidad: Pintar el conductor o la placa de un operativo en una tarjeta, con su tono.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * La versión de TARJETA del criterio único (`utils/estadoTransporte.util.ts`): asignado en texto
 * normal, «Propios medios» / «No se activa» como insignia neutra y «Sin asignar» como insignia de
 * advertencia. En las TABLAS la misma regla va como celda (`CLASE_CELDA_SIN_ASIGNAR`).
 */

import type { FC } from "react";

import Insignia from "./Insignia.tsx";
import type { TonoTransporte } from "../../utils/estadoTransporte.util.ts";

type EstadoTransporteProps = {
  texto: string;
  tono: TonoTransporte;
  /** La placa va en monoespaciada. */
  mono?: boolean;
};

const EstadoTransporte: FC<EstadoTransporteProps> = ({ texto, tono, mono = false }) => {
  if (tono === "exito") {
    return <span className={mono ? "font-mono" : undefined}>{texto}</span>;
  }
  return (
    <Insignia variante={tono === "aviso" ? "aviso" : "neutro"} className="whitespace-nowrap">
      {texto}
    </Insignia>
  );
};

export default EstadoTransporte;
