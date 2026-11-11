/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Barra superior
 * Archivo: RutaActualProvider.tsx
 * Responsabilidad: Guardar la ruta que publica la pantalla abierta para que la barra superior la
 *                  muestre en lugar de «SIGOC».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 */

import { useMemo, useState, type FC, type ReactNode } from "react";

import { RutaActualContext, type RutaActual } from "../context/RutaActualContext.tsx";

export const RutaActualProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [ruta, setRuta] = useState<RutaActual>(null);
  const valor = useMemo(() => ({ ruta, publicar: setRuta }), [ruta]);
  return <RutaActualContext.Provider value={valor}>{children}</RutaActualContext.Provider>;
};
