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
 * CICLO DE VIDA (2026-11-19, plan §6): guarda lo que dice el servidor —avisos de 7 días, `sinLeer` y
 * `masAntiguas`— y el número de la campana es `sinLeer`, no un conteo local (los sin leer de más de
 * 7 días no cuentan, decisión D3). Al marcar leídos ajusta el panel sin volver a preguntar
 * (`descontarLeidos`).
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan §3 A9): el pie del panel ya no cuenta las
 * más antiguas, así que el hook dejó de exponer `masAntiguas` (el panel del servidor lo sigue
 * trayendo; nadie lo pinta).
 */

import { useCallback, useEffect, useState } from "react";

import type { AvisoCampana, PanelCampana } from "../interfaces/Aprobacion.ts";
import { CampanaService } from "../services/campana.service.ts";
import { descontarLeidos } from "../utils/campana.util.ts";

const CADA_MS = 60_000;

const PANEL_VACIO: PanelCampana = { avisos: [], sinLeer: 0, masAntiguas: 0 };

export type ValorCampana = {
  avisos: AvisoCampana[];
  /** Sin leer de los últimos 7 días, según el servidor. */
  noLeidos: number;
  /** Sin `ids`, todos; con `ids`, solo esos (el aviso pulsado). */
  marcarLeidos: (ids?: readonly number[]) => Promise<void>;
};

export const useCampana = (habilitada: boolean): ValorCampana => {
  const [panel, setPanel] = useState<PanelCampana>(PANEL_VACIO);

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

  const marcarLeidos = useCallback(async (ids?: readonly number[]) => {
    try {
      await CampanaService.marcarLeidas(ids);
      setPanel((actual) => descontarLeidos(actual, ids, new Date()));
    } catch {
      // Se reintenta al volver a abrir la campana.
    }
  }, []);

  return {
    avisos: panel.avisos,
    noLeidos: panel.sinLeer,
    marcarLeidos,
  };
};
