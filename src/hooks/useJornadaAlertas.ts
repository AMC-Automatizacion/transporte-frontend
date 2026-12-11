/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: useJornadaAlertas.ts
 * Responsabilidad: La lista única de alertas de la jornada (memorizada) y el plegado del panel
 *   «Estado de la jornada» (`ui/JornadaStatusPanel`), recordado por usuario y pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`. La regla vive en
 * `listaDeAlertas` (`utils/alertasJornada.util.ts`, pura); aquí solo se memoriza.
 *
 * EL PLEGADO (D4). Sin bloqueos, el panel arranca plegado salvo que el usuario lo haya dejado
 * abierto; con bloqueos, SIEMPRE abre desplegado. Lo que el usuario elige con la cabecera se guarda;
 * lo que abre el chip del encabezado vale solo para la sesión.
 */

import { useMemo, useState } from "react";

import { listaDeAlertas, type AlertaJornada, type EntradaAlertas } from "../utils/alertasJornada.util.ts";

/** La lista única, recalculada solo cuando cambia algo de la entrada. */
export const useJornadaAlertas = (entrada: EntradaAlertas): AlertaJornada[] => {
  const {
    secciones,
    sinPersonal,
    aporteFaltante,
    propiosVacios,
    aportesVacios,
    leidosSinCarga,
    sinAprobador,
    puedeAsignar,
    aprobadorEnRevision,
    observacion,
    tiposObservados,
    jornadaAprobada,
  } = entrada;
  // `sinAprobador` llega como arreglo nuevo en cada render: se compara por su texto.
  const claveSinAprobador = sinAprobador.join("|");
  // Lo mismo con los tipos incluidos al devolver (2026-12-09).
  const claveObservados = (tiposObservados ?? []).join("|");
  return useMemo(
    () =>
      listaDeAlertas({
        secciones,
        sinPersonal,
        aporteFaltante,
        propiosVacios,
        aportesVacios,
        leidosSinCarga,
        sinAprobador: claveSinAprobador ? claveSinAprobador.split("|") : [],
        puedeAsignar,
        aprobadorEnRevision,
        observacion,
        tiposObservados: claveObservados ? claveObservados.split("|") : [],
        jornadaAprobada,
      }),
    [
      secciones,
      sinPersonal,
      aporteFaltante,
      propiosVacios,
      aportesVacios,
      leidosSinCarga,
      claveSinAprobador,
      puedeAsignar,
      aprobadorEnRevision,
      observacion,
      claveObservados,
      jornadaAprobada,
    ],
  );
};

/** Dónde está el panel: cada pantalla recuerda su propio plegado. */
export type AmbitoPanelEstado = "jornada" | "matriz";

/** La clave de `localStorage` del plegado: una por usuario y pantalla. */
export const clavePanelEstado = (usuarioId: number | null | undefined, ambito: AmbitoPanelEstado = "jornada"): string =>
  `sigoc.${ambito}.panelEstado.${usuarioId ?? "sin-sesion"}`;

/** Lo guardado: "1" plegado, "0" desplegado, `null` nunca lo eligió (o no hay almacenamiento). */
const leerGuardado = (clave: string): string | null => {
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
};

const guardar = (clave: string, plegado: boolean): void => {
  try {
    window.localStorage.setItem(clave, plegado ? "1" : "0");
  } catch {
    // Sin almacenamiento (modo privado, cuota): el plegado vale solo para esta visita.
  }
};

/** Cómo arranca el panel (pura, D4): con bloqueos, desplegado; sin ellos, lo guardado o plegado. */
export const plegadoInicial = (hayBloqueos: boolean, guardado: string | null): boolean =>
  hayBloqueos ? false : guardado !== "0";

/** El plegado del panel y sus dos gestos: la cabecera (se guarda) y el chip (solo despliega). */
export const usePanelEstadoPlegado = (
  usuarioId: number | null | undefined,
  hayBloqueos: boolean,
  ambito: AmbitoPanelEstado = "jornada",
): {
  plegado: boolean;
  alternar: () => void;
  desplegar: () => void;
  plegar: () => void;
} => {
  const clave = clavePanelEstado(usuarioId, ambito);
  const [eleccion, setEleccion] = useState<boolean | null>(null);
  /*
    Si aparecen (o desaparecen) bloqueos, vuelve a mandar la regla de arranque: un bloqueo nuevo no
    puede quedar escondido por un plegado de hace un rato. Se ajusta durante el render, sin efecto.
  */
  const [bloqueosAntes, setBloqueosAntes] = useState(hayBloqueos);
  if (bloqueosAntes !== hayBloqueos) {
    setBloqueosAntes(hayBloqueos);
    setEleccion(null);
  }
  const plegado = eleccion ?? plegadoInicial(hayBloqueos, leerGuardado(clave));
  return {
    plegado,
    alternar: () => {
      setEleccion(!plegado);
      guardar(clave, !plegado);
    },
    desplegar: () => setEleccion(false),
    /*
      «Ver» pliega el panel para dejar sitio a la tabla (2026-12-09). No se guarda: es efecto de una
      acción, no una preferencia de quien mira.
    */
    plegar: () => setEleccion(true),
  };
};
