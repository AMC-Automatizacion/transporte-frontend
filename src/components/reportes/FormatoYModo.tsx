/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: FormatoYModo.tsx
 * Responsabilidad: El panel «Formato y envío»: PDF, Excel o CSV; descargar ahora o en segundo
 *                  plano; y el botón que genera, bloqueado con su motivo cuando algo no sirve.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * «DESCARGAR AHORA» SOLO HASTA 31 DÍAS (el tope llega de `/reportes/configuracion`): con un periodo
 * más largo esa opción se apaga, se elige sola «Generar en segundo plano» y se dice por qué. El
 * servidor rechaza lo mismo.
 *
 * DESIGN SYSTEM (2026-11-26): formato y modo son grupos de `ui/Radio` nativos (antes tarjetas con
 * `role="radio"` hechas a mano): las flechas los recorren como a cualquier radio y la opción elegida
 * se dice con su marca y su texto, no solo con el color. La opción apagada lleva su motivo en el
 * `Tooltip` de `Radio`. El botón de generar dice su bloqueo en su tooltip. `aviso` va bajo los
 * controles (el «Ya tiene este reporte listo»).
 */

import type { FC, ReactNode } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import Radio from "../ui/Radio.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
import type { FormatoExportacion } from "../../interfaces/Reportes.ts";
import { FORMATOS } from "../../utils/reportes.util.ts";

export type ModoEnvio = "ahora" | "fondo";

const VARIANTE_FORMATO: Record<FormatoExportacion, VarianteBadge> = {
  pdf: "error",
  xlsx: "success",
  csv: "info",
};

/** El texto de una opción: nombre y, debajo, su detalle. */
const TextoOpcion: FC<{ nombre: string; detalle: string }> = ({ nombre, detalle }) => (
  <span className="flex flex-col">
    <span className="text-sm font-semibold">{nombre}</span>
    <span className="text-13 text-ayuda">{detalle}</span>
  </span>
);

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
  const sigla = FORMATOS.find((f) => f.id === formato)?.sigla ?? "";
  const ayuda =
    bloqueo ??
    (modoEfectivo === "ahora"
      ? "Se descarga en unos segundos"
      : "Aparecerá en el Centro de descargas");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-end gap-5 lg:grid-cols-3">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="ds-field-label mb-1.5">Formato</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {FORMATOS.map((f) => (
              <Radio
                key={f.id}
                name="formato-reporte"
                value={f.id}
                checked={f.id === formato}
                onChange={() => onFormato(f.id)}
                etiqueta={
                  <span className="flex items-center gap-2">
                    <Badge variante={VARIANTE_FORMATO[f.id]}>{f.sigla}</Badge>
                    <TextoOpcion nombre={f.nombre} detalle={f.detalle} />
                  </span>
                }
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="ds-field-label mb-1.5">Modo</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Radio
              name="modo-reporte"
              value="ahora"
              checked={modoEfectivo === "ahora"}
              motivoDeshabilitado={
                forzarFondo
                  ? `Solo para periodos de hasta ${descargaDirectaMaxDias} días: este se genera en segundo plano.`
                  : null
              }
              onChange={() => onModo("ahora")}
              etiqueta={
                <TextoOpcion
                  nombre="Descargar ahora"
                  detalle={`Para reportes rápidos (hasta ${descargaDirectaMaxDias} días)`}
                />
              }
            />
            <Radio
              name="modo-reporte"
              value="fondo"
              checked={modoEfectivo === "fondo"}
              onChange={() => onModo("fondo")}
              etiqueta={
                <TextoOpcion
                  nombre="Generar en segundo plano"
                  detalle="Le avisamos en la campana cuando esté listo"
                />
              }
            />
          </div>
          {forzarFondo && !bloqueo && (
            <p className="text-13 text-ayuda" data-aviso-fondo>
              Más de {descargaDirectaMaxDias} días: se generará en segundo plano.
            </p>
          )}
        </fieldset>

        <div className="flex flex-col items-end gap-1.5">
          <Button
            variante="primary"
            icono={modoEfectivo === "ahora" ? "descargar" : "optimizar"}
            cargando={generando}
            motivoDeshabilitado={bloqueo}
            tooltip={bloqueo}
            onClick={onGenerar}
          >
            {modoEfectivo === "ahora" ? `Descargar ${sigla}` : "Generar en segundo plano"}
          </Button>
          <span className="text-13 text-ayuda">{ayuda}</span>
        </div>
      </div>
      {aviso}
    </div>
  );
};

export default FormatoYModo;
