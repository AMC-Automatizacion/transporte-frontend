/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Horario de operativos en 24 h
 * Archivo: FormatoHoraContext.tsx
 * Responsabilidad: El formato de hora de un tramo de pantalla: 12 h (por omisión) o 24 h.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-03
 *
 * LOS FORMULARIOS DE CREAR Y EDITAR OPERATIVO VAN EN 24 H. `FormOperativo` y `PanelPersonalJornada`
 * envuelven su contenido en `<FormatoHora formato="24h">`: cada `TimePicker` sin prop `formato` y cada
 * resumen que usa `useTextoHora` lo toman de aquí. Fuera de ellos todo sigue en 12 h (`formatHora12`).
 * Desde el 2026-12-04, el 24 h de los operativos se lee con «H»: «08H00», «08H00 a 16H30».
 * Hacia el servidor la hora sigue en «HH:mm».
 */

import { createContext, useContext, type PropsWithChildren } from "react";

import { formatHora12, rangoHora12 } from "../utils/horario.util.ts";
import { formatHoraOperativo, formatHorarioOperativo } from "../utils/horarioOperativo.util.ts";

export type FormatoDeHora = "12h" | "24h";

const FormatoHoraContext = createContext<FormatoDeHora>("12h");

export const FormatoHora = ({ formato, children }: PropsWithChildren<{ formato: FormatoDeHora }>) => (
  <FormatoHoraContext.Provider value={formato}>{children}</FormatoHoraContext.Provider>
);

/** El formato del tramo de pantalla: «12h» fuera de los formularios de operativo. */
// eslint-disable-next-line react-refresh/only-export-components
export const useFormatoHora = (): FormatoDeHora => useContext(FormatoHoraContext);

/**
 * Los textos de hora del tramo: «8:00 AM – 4:00 PM» o, en los formularios de operativo, la notación del
 * cuadro «08H00 a 16H00» (2026-12-04, `horarioOperativo.util.ts`).
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useTextoHora = () => {
  const formato = useFormatoHora();
  return formato === "24h"
    ? { formato, hora: formatHoraOperativo, rango: formatHorarioOperativo }
    : { formato, hora: (valor: string) => formatHora12(valor), rango: rangoHora12 };
};
