/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: KpiCard.tsx
 * Responsabilidad: La tarjeta KPI clicable que filtra la tabla de abajo (o abre su pestaña).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 07 del DS: tarjeta blanca de radio 1.25rem; icono en caja de 42 px con fondo tenue de
 * su tono; valor de 24 px en `secondary` y etiqueta de 12,5 px en muted; chevron a la derecha.
 * La activa lleva borde azul, anillo de 2 px y chevron azul; además es `aria-pressed`.
 *
 * Ajustes del 2026-11-27 (plan `PLAN-ajustes-design-system.md`): todas blancas y con «›». La
 * atención (true | "suave") ya no pinta la tarjeta: pasa el icono al tono de aviso y lo dice en el
 * nombre accesible. La barra (`extra`) va bajo el texto con `.ds-kpi-barra` (120 × 4 px).
 *
 * API de `TarjetaIndicador`, que reemplaza: `titulo` es la `etiqueta`; `accion` es el `title` y
 * abre el nombre accesible, seguida del dato. `valor` nulo se pinta «—».
 *
 * SIN `onClick` (2026-11-26, resumen de «Emitir hojas de ruta»): la tarjeta solo informa. Se pinta
 * como un `div` con `role="group"` y el mismo nombre accesible (sin la acción), sin chevron, sin
 * `aria-pressed` y sin el cursor ni el borde de «al pasar»: no promete un clic que no hace nada.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC, ReactNode } from "react";

import Iconos, { type NombreIcono } from "../common/Iconos.tsx";

export type TonoKpi = "primary" | "success" | "info" | "warning" | "error";

export type KpiCardProps = {
  /** El nombre del dato («Vehículos»). */
  etiqueta?: string;
  /** Sinónimo de `etiqueta` (API de `TarjetaIndicador`). */
  titulo?: string;
  /** `null` mientras no hay dato: se pinta «—». */
  valor: number | string | null;
  detalle?: string;
  /** Una segunda línea bajo el detalle. */
  nota?: string | null;
  icono?: NombreIcono;
  tono?: TonoKpi;
  /** Su filtro (o su pestaña) está puesto. */
  activa?: boolean;
  /** Pide atención: el icono pasa al tono de aviso; la tarjeta sigue blanca. */
  atencion?: boolean | "suave";
  /** Lo que hace la tarjeta («Ver vehículos»): `title` y comienzo del nombre accesible. */
  accion?: string;
  /** Algo más bajo el detalle (una barra); decorativo para el lector de pantalla. */
  extra?: ReactNode;
  /** Sin él la tarjeta es informativa: no es un botón ni lleva chevron. */
  onClick?: () => void;
};

const KpiCard: FC<KpiCardProps> = ({
  etiqueta,
  titulo,
  valor,
  detalle,
  nota = null,
  icono,
  tono = "primary",
  activa = false,
  atencion = false,
  accion,
  extra,
  onClick,
}) => {
  const nombre = etiqueta ?? titulo ?? "";
  const grado = atencion === "suave" ? "suave" : atencion ? "fuerte" : "ninguna";
  const textoAtencion =
    grado === "fuerte" ? ". Requiere atención" : grado === "suave" ? ". Requiere revisión" : "";
  const dato = `${nombre}: ${valor ?? "sin dato"}${detalle ? `. ${detalle}` : ""}${
    nota ? `. ${nota}` : ""
  }${textoAtencion}`;
  const nombreAccesible = `${accion ? `${accion}. ` : ""}${dato}`;

  const contenido = (
    <>
      {icono && (
        <span className="ds-kpi-icono" aria-hidden="true">
          <Iconos nombre={icono} />
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        {/* Una línea con «…» y el texto completo en el `title` (2026-11-27). */}
        <span className="ds-kpi-valor" title={valor === null ? undefined : String(valor)}>{valor ?? "—"}</span>
        <span className="ds-kpi-etiqueta" title={nombre}>{nombre}</span>
        {detalle && <span className="ds-kpi-detalle" title={detalle}>{detalle}</span>}
        {nota && <span className="ds-kpi-detalle" title={nota}>{nota}</span>}
        {extra && <span aria-hidden="true">{extra}</span>}
      </span>
    </>
  );

  if (!onClick) {
    return (
      <div
        role="group"
        aria-label={dato}
        data-atencion={grado}
        data-informativa
        className={`ds-kpi ds-kpi-${tono}`}
      >
        {contenido}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      aria-label={nombreAccesible}
      title={accion}
      data-atencion={grado}
      className={`ds-kpi ds-kpi-${tono}`}
    >
      {contenido}
      <span className="ds-kpi-chevron" aria-hidden="true" data-chevron>
        ›
      </span>
    </button>
  );
};

export default KpiCard;
