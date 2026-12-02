/**
 * App: Cuadro de Colores
 * Módulo: Pruebas
 * Feature: Ventanas de carga
 * Archivo: jornadaDePrueba.ts
 * Responsabilidad: El doble de `useVentanaJornada` para las pruebas de las pantallas: el registro
 *   de una jornada abierto o cerrado, sin servidor ni temporizadores.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Las pruebas de las pantallas no verifican la regla del cierre (eso es del servidor y de
 * `useVentanaJornada.spec.tsx`): solo necesitan decir «esta fecha admite registro» o «ya cerró».
 * Abierta, va SIN hora de cierre (como un departamento sin restricción): así no aparece el chip de
 * cierre en las pruebas que no hablan de él; quien lo necesita pasa `fechaCierre` y `horaCierre`.
 * Cerrada, cerró a las 13:46 del día anterior a la jornada.
 */

import type { EstadoJornadaRegistro } from "../interfaces/Formulario.ts";
import type { UsoVentanaJornada } from "../hooks/useVentanaJornada.ts";
import { diaYMes, fechaDeHoy, sumarDias } from "../utils/jornada.util.ts";

const HORA_CIERRE = "13:46";

/** La respuesta de `GET /ventanas/jornada` para esa fecha, abierta o cerrada. */
export const estadoDeJornadaDePrueba = (
  fecha: string,
  abierta = true,
  parcial: Partial<EstadoJornadaRegistro> = {},
): EstadoJornadaRegistro => {
  const hoy = parcial.hoy ?? fechaDeHoy();
  const fechaCierre = sumarDias(fecha, -1);
  const manana = sumarDias(hoy, 1);
  return {
    rol: "DMIP_OPERATIVOS",
    fecha,
    abierta,
    cierre: abierta ? null : `${fechaCierre}T18:46:00.000Z`,
    fechaCierre: abierta ? null : fechaCierre,
    horaCierre: abierta ? null : HORA_CIERRE,
    mensaje: abierta
      ? "El registro para esta jornada no tiene hora de cierre."
      : `La jornada del ${diaYMes(fecha)} cerró el ${diaYMes(fechaCierre)} a la 1:46 PM.`,
    hoy,
    manana: { fecha: manana, abierta: true },
    proximaAbierta: { fecha: manana, cierre: `${hoy}T18:46:00.000Z` },
    evaluadoEn: `${hoy}T15:00:00.000Z`,
    ...parcial,
  };
};

/** Lo que devuelve `useVentanaJornada` para esa fecha. Sin cuenta atrás: el chip no dice «quedan X». */
export const usoDeJornadaDePrueba = (
  fecha: string,
  abierta = true,
  parcial: Partial<EstadoJornadaRegistro> = {},
): UsoVentanaJornada => ({
  estado: estadoDeJornadaDePrueba(fecha, abierta, parcial),
  cargando: false,
  error: null,
  abierta,
  minutosRestantes: null,
  recargar: () => undefined,
});
