/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: FormatoYModo.tsx
 * Responsabilidad: El panel «3 · Formato y envío»: PDF, Excel o CSV; descargar ahora o en segundo
 *                  plano; y el botón que genera, bloqueado con su motivo cuando algo no sirve.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * «DESCARGAR AHORA» SOLO HASTA 31 DÍAS (el tope llega de `/reportes/configuracion`): con un periodo
 * más largo esa tarjeta se apaga, se elige sola «Generar en segundo plano» y se dice por qué. El
 * servidor rechaza lo mismo.
 *
 * Formato y modo son grupos de opción única (`radiogroup`): se recorren con las flechas como
 * cualquier radio, y la opción elegida se dice con su marca y su texto, no solo con el color.
 *
 * AJUSTES VISUALES (2026-11-10): la tarjeta apagada lleva `aria-disabled` y su motivo en el
 * `Tooltip` común (se ve también con el teclado); textos a 13 px; `aviso` va bajo los controles
 * (el «Ya tiene este reporte listo»).
 */

import type { FC, KeyboardEvent, ReactNode } from "react";

import Boton from "../common/Boton.tsx";
import Tooltip from "../common/Tooltip.tsx";
import Insignia, { type VarianteInsignia } from "../common/Insignia.tsx";
import type { FormatoExportacion } from "../../interfaces/Reportes.ts";
import { FORMATOS } from "../../utils/reportes.util.ts";

export type ModoEnvio = "ahora" | "fondo";

const VARIANTE_FORMATO: Record<FormatoExportacion, VarianteInsignia> = {
  pdf: "error",
  xlsx: "exito",
  csv: "info",
};

const CLASE_ETIQUETA = "text-xs font-semibold uppercase tracking-[0.08em] text-app-label";

const claseTarjeta = (elegida: boolean, apagada = false) =>
  `flex min-w-[10.5rem] flex-1 cursor-pointer items-center gap-2.5 rounded-box border p-3 text-left transition-colors ${
    elegida
      ? "border-primary bg-primary/5 ring-1 ring-inset ring-primary"
      : "border-base-300 bg-base-100"
  }${apagada ? " cursor-not-allowed text-app-disabled" : ""}`;

/** Flechas izquierda/derecha (o arriba/abajo) dentro de un grupo de radios. */
const alTeclear =
  <T,>(opciones: readonly T[], actual: T, elegir: (valor: T) => void) =>
  (evento: KeyboardEvent<HTMLDivElement>) => {
    const delta =
      evento.key === "ArrowRight" || evento.key === "ArrowDown"
        ? 1
        : evento.key === "ArrowLeft" || evento.key === "ArrowUp"
          ? -1
          : 0;
    if (!delta) return;
    evento.preventDefault();
    const indice = (opciones.indexOf(actual) + delta + opciones.length) % opciones.length;
    elegir(opciones[indice]);
  };

type Props = {
  formato: FormatoExportacion;
  onFormato: (formato: FormatoExportacion) => void;
  modo: ModoEnvio;
  onModo: (modo: ModoEnvio) => void;
  /** Con el periodo más largo que el tope de la descarga directa. */
  forzarFondo: boolean;
  descargaDirectaMaxDias: number;
  /** Por qué no se puede generar (periodo, columnas); `null` si se puede. */
  bloqueo: string | null;
  generando: boolean;
  onGenerar: () => void;
  /** Un aviso bajo los controles (el de duplicado). */
  aviso?: ReactNode;
};

const FormatoYModo: FC<Props> = ({
  formato,
  onFormato,
  modo,
  onModo,
  forzarFondo,
  descargaDirectaMaxDias,
  bloqueo,
  generando,
  onGenerar,
  aviso,
}) => {
  const modoEfectivo: ModoEnvio = forzarFondo ? "fondo" : modo;
  const elegirModo = (valor: ModoEnvio) => {
    if (valor === "ahora" && forzarFondo) return;
    onModo(valor);
  };
  const sigla = FORMATOS.find((f) => f.id === formato)?.sigla ?? "";
  const ayuda =
    bloqueo ??
    (modoEfectivo === "ahora"
      ? "Se descarga en unos segundos"
      : "Aparecerá en el Centro de descargas");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-end gap-5 lg:grid-cols-[1fr_1.2fr_auto]">
        <div className="flex flex-col gap-1.5">
          <span id="formato-etiqueta" className={CLASE_ETIQUETA}>
            Formato
          </span>
          <div
            role="radiogroup"
            aria-labelledby="formato-etiqueta"
            className="flex flex-wrap gap-2"
            onKeyDown={alTeclear(
              FORMATOS.map((f) => f.id),
              formato,
              onFormato,
            )}
          >
            {FORMATOS.map((f) => {
              const elegida = f.id === formato;
              return (
                <div
                  key={f.id}
                  role="radio"
                  aria-checked={elegida}
                  tabIndex={elegida ? 0 : -1}
                  className={claseTarjeta(elegida)}
                  onClick={() => onFormato(f.id)}
                >
                  <Insignia variante={VARIANTE_FORMATO[f.id]}>{f.sigla}</Insignia>
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold">{f.nombre}</span>
                    <span className="text-[13px] text-app-muted">{f.detalle}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span id="modo-etiqueta" className={CLASE_ETIQUETA}>
            Modo
          </span>
          <div
            role="radiogroup"
            aria-labelledby="modo-etiqueta"
            className="flex flex-wrap gap-2"
            onKeyDown={alTeclear<ModoEnvio>(["ahora", "fondo"], modoEfectivo, elegirModo)}
          >
            <Tooltip
              texto={
                forzarFondo
                  ? `Solo para periodos de hasta ${descargaDirectaMaxDias} días: este se genera en segundo plano.`
                  : null
              }
            >
              <div
                role="radio"
                aria-checked={modoEfectivo === "ahora"}
                aria-disabled={forzarFondo || undefined}
                tabIndex={modoEfectivo === "ahora" || forzarFondo ? 0 : -1}
                className={claseTarjeta(modoEfectivo === "ahora", forzarFondo)}
                onClick={() => elegirModo("ahora")}
              >
                <span className="flex flex-col">
                  <span className="text-sm font-semibold">Descargar ahora</span>
                  <span className="text-[13px] text-app-muted">
                    Para reportes rápidos (hasta {descargaDirectaMaxDias} días)
                  </span>
                </span>
              </div>
            </Tooltip>
            <div
              role="radio"
              aria-checked={modoEfectivo === "fondo"}
              tabIndex={modoEfectivo === "fondo" ? 0 : -1}
              className={claseTarjeta(modoEfectivo === "fondo")}
              onClick={() => elegirModo("fondo")}
            >
              <span className="flex flex-col">
                <span className="text-sm font-semibold">Generar en segundo plano</span>
                <span className="text-[13px] text-app-muted">
                  Le avisamos en la campana cuando esté listo
                </span>
              </span>
            </div>
          </div>
          {forzarFondo && !bloqueo && (
            <p className="text-[13px] text-app-label" data-aviso-fondo>
              Más de {descargaDirectaMaxDias} días: se generará en segundo plano.
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <Boton
            variante="primario"
            icono={modoEfectivo === "ahora" ? "descargar" : "optimizar"}
            cargando={generando}
            motivoDeshabilitado={bloqueo}
            onClick={onGenerar}
          >
            {modoEfectivo === "ahora" ? `Descargar ${sigla}` : "Generar en segundo plano"}
          </Boton>
          <span className="text-[13px] text-app-muted">{ayuda}</span>
        </div>
      </div>
      {aviso}
    </div>
  );
};

export default FormatoYModo;
