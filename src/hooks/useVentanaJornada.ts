/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Ventanas de carga
 * Archivo: useVentanaJornada.ts
 * Responsabilidad: Decir si el registro de la jornada ELEGIDA está abierto, cuándo cierra y cuál
 *   es la próxima fecha abierta; y pasar a cerrado cuando llega la hora con la pantalla abierta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * RN-56 POR JORNADA (plan `transporte-backend/docs/PLAN-ventana-por-jornada.md`). La fecha D cierra
 * el día D − 1 a la hora de cierre del departamento, y el cierre de una fecha no toca a las demás.
 * Reemplaza a `useVentanaCarga` en las pantallas de los departamentos; la DAF sigue con aquél.
 *
 * LA REGLA NO SE REPITE AQUÍ. La calcula el servidor (`GET /ventanas/jornada?fecha=`) y este hook
 * solo compara el reloj con el instante de cierre que llegó. Si discrepan, manda el servidor: el
 * registro, la edición y el retiro responden 409 `JORNADA_CERRADA`.
 *
 *   · Se vuelve a pedir al cambiar la fecha o el rol, y cada minuto (la cuenta atrás del chip y
 *     un cambio de la hora en «Ventanas y parámetros»).
 *   · Un temporizador al instante del cierre pasa la fecha a cerrada sin esperar al minuto, avisa
 *     con `alCerrar` y relee.
 *   · Mientras no llega la respuesta DE ESA FECHA, `abierta` es falso: no se habilita un
 *     formulario sin saber si su jornada admite registro.
 */

import { useCallback, useEffect, useRef, useState } from "react";

import type { RolDepartamental } from "../config/env";
import type { EstadoJornadaRegistro } from "../interfaces/Formulario";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service";
import type { ErrorPresentado } from "../utils/errorApi.util";
import { useConsulta } from "./useConsulta";
import { useUser } from "./useUser";

/** Un minuto: el mismo pulso de `useVentanaCarga`. */
const INTERVALO_MS = 60_000;

/** `setTimeout` no admite más de 2^31 − 1 ms; un cierre más lejano lo alcanza el pulso del minuto. */
const ESPERA_MAXIMA_MS = 24 * 60 * 60_000;

export interface UsoVentanaJornada {
  /** La respuesta del servidor para la fecha elegida; `null` mientras no llega. */
  estado: EstadoJornadaRegistro | null;
  /** Solo la primera carga de ESA fecha: el refresco de fondo no lo enciende. */
  cargando: boolean;
  error: ErrorPresentado | null;
  /** Si el registro de esa jornada está abierto. Falso mientras carga. */
  abierta: boolean;
  /** Minutos hasta el cierre de esa jornada; `null` si no tiene hora de cierre o ya cerró. */
  minutosRestantes: number | null;
  recargar: () => void;
}

type Opciones = {
  /** El registro de esa fecha acaba de cerrar con la pantalla abierta. */
  alCerrar?: (fecha: string) => void;
};

/**
 * @param fecha la jornada elegida, `AAAA-MM-DD`.
 * @param rolesDeLaPantalla los roles bajo los que la pantalla escribe, en el orden del endpoint: se
 *   pregunta por el primero que la persona tenga (misma elección que `useVentanaCarga`).
 */
export const useVentanaJornada = (
  fecha: string,
  rolesDeLaPantalla?: readonly RolDepartamental[],
  { alCerrar }: Opciones = {},
): UsoVentanaJornada => {
  const { user } = useUser();
  const rol = rolesDeLaPantalla?.find((candidato) => user?.rolCodes.includes(candidato));

  const consulta = useCallback(
    () => CatalogoCuadroService.obtenerJornada(fecha, rol),
    [fecha, rol],
  );
  const { datos, error, recargar } = useConsulta<EstadoJornadaRegistro>(consulta);

  // La respuesta vale solo para SU fecha: al cambiar de día, la anterior no decide nada.
  const estado = datos?.fecha === fecha ? datos : null;

  // Cuánto adelanta o atrasa el reloj del navegador respecto del servidor, medido al recibir.
  const desfase = useRef(0);
  useEffect(() => {
    if (datos) desfase.current = new Date(datos.evaluadoEn).getTime() - Date.now();
  }, [datos]);

  // El pulso del minuto llama siempre a la consulta vigente (la fecha cambia entre renders).
  const releer = useRef(recargar);
  const avisar = useRef(alCerrar);
  useEffect(() => {
    releer.current = recargar;
    avisar.current = alCerrar;
  });

  useEffect(() => {
    const temporizador = window.setInterval(() => releer.current(), INTERVALO_MS);
    return () => window.clearInterval(temporizador);
  }, []);

  // La fecha que el temporizador ya dio por cerrada, hasta que el servidor lo confirme.
  const [cerradaAqui, setCerradaAqui] = useState<string | null>(null);
  const cierre = estado?.abierta ? estado.cierre : null;
  useEffect(() => {
    if (!cierre) return undefined;
    const falta = new Date(cierre).getTime() - (Date.now() + desfase.current);
    if (falta > ESPERA_MAXIMA_MS) return undefined;
    const temporizador = window.setTimeout(
      () => {
        setCerradaAqui(fecha);
        avisar.current?.(fecha);
        releer.current();
      },
      Math.max(0, falta),
    );
    return () => window.clearTimeout(temporizador);
  }, [cierre, fecha]);

  const abierta = estado !== null && estado.abierta && cerradaAqui !== fecha;
  // Con el reloj del servidor en el momento de la respuesta; el pulso del minuto la renueva.
  const minutosRestantes =
    abierta && estado.cierre
      ? Math.max(
          0,
          Math.ceil(
            (new Date(estado.cierre).getTime() - new Date(estado.evaluadoEn).getTime()) / 60_000,
          ),
        )
      : null;

  return {
    estado,
    cargando: estado === null && error === null,
    error,
    abierta,
    minutosRestantes,
    recargar,
  };
};
