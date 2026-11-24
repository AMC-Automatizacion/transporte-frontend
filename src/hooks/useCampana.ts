/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Campana de notificaciones
 * Archivo: useCampana.ts
 * Responsabilidad: Leer el panel de la campana del usuario y marcar sus avisos leídos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-12
 *
 * Pregunta al montar y cada minuto mientras la pestaña está visible: los avisos de la aprobación
 * no son urgentes al segundo, y un sondeo más corto sería tráfico que nadie mira. Si la consulta
 * falla, la campana sigue como estaba —sin avisos— y no interrumpe nada: es un adorno de la barra,
 * no una pantalla.
 *
 * CICLO DE VIDA (2026-11-19, plan §6): el número de la campana es el `sinLeer` del servidor, no un
 * conteo local.
 *
 * PANEL COMPACTO (2026-11-23, plan `transporte-backend/docs/PLAN-notificaciones-panel-compacto.md`
 * §3, F13): guarda el panel en tres secciones tal como llega. Al marcar, ajusta el panel en el acto
 * (`descontarLeidos`) y vuelve a preguntar, porque marcar puede mover avisos entre secciones.
 */

import { useCallback, useEffect, useState } from "react";

import type { PanelCampana } from "../interfaces/Aprobacion.ts";
import { CampanaService } from "../services/campana.service.ts";
import { descontarLeidos } from "../utils/campana.util.ts";

const CADA_MS = 60_000;

export const PANEL_CAMPANA_VACIO: PanelCampana = {
  atencion: [],
  hoy: [],
  anteriores: { total: 0, sinLeer: 0, items: [] },
  masEnVerTodas: 0,
  sinLeer: 0,
};

export type ValorCampana = {
  panel: PanelCampana;
  /** El número de la campana, según el servidor. */
  noLeidos: number;
  /** La fila pulsada. */
  marcarLeida: (id: number) => Promise<void>;
  /** «Marcar todas como leídas». */
  marcarTodas: () => Promise<void>;
};

export const useCampana = (habilitada: boolean): ValorCampana => {
  const [panel, setPanel] = useState<PanelCampana>(PANEL_CAMPANA_VACIO);

  const consultar = useCallback(async () => {
    try {
      setPanel(await CampanaService.listar());
    } catch {
      // Sin avisos: la campana no es una pantalla y no debe interrumpir.
    }
  }, []);

  useEffect(() => {
    if (!habilitada) return undefined;
    // La primera consulta va en el siguiente turno, como las del sondeo: el efecto no escribe
    // estado en el mismo render que lo monta.
    const primera = window.setTimeout(() => void consultar(), 0);
    const temporizador = window.setInterval(() => {
      if (document.visibilityState === "visible") void consultar();
    }, CADA_MS);
    return () => {
      window.clearTimeout(primera);
      window.clearInterval(temporizador);
    };
  }, [habilitada, consultar]);

  const marcar = useCallback(
    async (id?: number) => {
      try {
        if (id === undefined) await CampanaService.marcarLeidas();
        else await CampanaService.marcarLeida(id);
        setPanel((actual) => descontarLeidos(actual, id, new Date()));
        void consultar();
      } catch {
        // Se reintenta al volver a abrir la campana.
      }
    },
    [consultar],
  );

  return {
    panel,
    noLeidos: panel.sinLeer,
    marcarLeida: useCallback((id: number) => marcar(id), [marcar]),
    marcarTodas: useCallback(() => marcar(), [marcar]),
  };
};
