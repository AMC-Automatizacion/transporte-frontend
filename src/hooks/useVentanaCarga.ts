/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: useVentanaCarga.ts
 * Responsabilidad: Exponer si el rol activo puede escribir ahora, y hasta cuándo.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * RN-56. La ventana no es una preferencia: a las 15H00 el departamento deja de cargar.
 * Este hook permite **avisar antes** de que el funcionario capture un operativo entero
 * para recibir un `423` al guardar.
 *
 * NO SUSTITUYE A LA GUARDA. `VentanaCargaGuard` sigue rechazando en el servidor, y debe
 * seguir haciéndolo: esto adelanta el aviso, no lo decide. Si alguna vez discrepan
 * —porque el reloj del navegador va adelantado, o porque el administrador acaba de
 * cambiar el horario— **manda el servidor**.
 *
 * SE REEVALÚA CADA MINUTO. Una ventana que vence mientras la pantalla está abierta tiene
 * que reflejarse sola: quien está escribiendo a las 14H59 no va a recargar la página
 * para enterarse de que ya no puede guardar.
 */

import { useCallback, useEffect } from "react";

import { CatalogoCuadroService } from "../services/catalogoCuadro.service";
import type { EstadoVentana } from "../interfaces/Formulario";
import { useConsulta } from "./useConsulta";
import { comoHoraInstitucional } from "../utils/horario.util";
import type { ErrorPresentado } from "../utils/errorApi.util";

/** Un minuto. La ventana se mide en horas y medias horas: no hace falta más fino. */
const INTERVALO_MS = 60_000;

export interface UsoVentanaCarga {
  ventana: EstadoVentana | null;
  cargando: boolean;
  error: ErrorPresentado | null;
  /** Falso mientras carga: no se habilita un formulario sin saber si la ventana está abierta. */
  puedeEscribir: boolean;
  /** El texto del servidor, redactado para el funcionario. */
  mensaje: string;
  /** `15H00`, para el aviso de bloqueo. Nulo si la ventana no tiene cierre. */
  horaCierre: string | null;
  recargar: () => void;
}

export const useVentanaCarga = (): UsoVentanaCarga => {
  const consulta = useCallback(
    () => CatalogoCuadroService.obtenerMiVentana(),
    [],
  );

  const { datos, cargando, error, recargar } =
    useConsulta<EstadoVentana>(consulta);

  useEffect(() => {
    const temporizador = window.setInterval(recargar, INTERVALO_MS);
    return () => window.clearInterval(temporizador);
    // `recargar` cambia en cada render del hook base; incluirla reiniciaría el
    // temporizador continuamente. La consulta no depende de nada más, así que basta con
    // programarlo una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    ventana: datos,
    cargando,
    error,
    puedeEscribir: !cargando && (datos?.abierta ?? false),
    mensaje: datos?.mensaje ?? "",
    horaCierre: datos?.horaCierre
      ? comoHoraInstitucional(datos.horaCierre)
      : null,
    recargar,
  };
};
