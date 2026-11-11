/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: FiltrosReporte.tsx
 * Responsabilidad: El panel «1 · Reporte y filtros»: tipo de reporte, periodo con sus atajos y su
 *                  validación, departamento, zonal y formulario, y el resumen de lo activo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * EL PERIODO SE VALIDA AL ESCRIBIR (2026-11-10, referencia del generador): «Hasta» antes de «Desde»
 * o más días que el tope ponen los dos campos en rojo con su mensaje debajo, y el botón de generar
 * queda bloqueado con el motivo. El servidor valida lo mismo.
 *
 * SOLO OFRECE LO QUE EL SERVIDOR DEVOLVIÓ EN `alcance`: el departamento, solo si ve toda la AMC
 * (la Dirección); el formulario, solo los suyos.
 */

import { useId, type FC } from "react";

import Boton from "../common/Boton.tsx";
import SelectorSegmentado from "../forms/SelectorSegmentado.tsx";
import type { Zonal } from "../../interfaces/Formulario.ts";
import type {
  AlcanceReporte,
  Departamento,
  FiltrosReporte as Filtros,
  TipoReporte,
} from "../../interfaces/Reportes.ts";
import {
  ATAJOS_PERIODO,
  DEPARTAMENTOS,
  NOMBRE_DEPARTAMENTO,
  NOMBRE_TIPO,
  atajoDelPeriodo,
  motivoDelPeriodo,
  periodoDeAtajo,
  resumenFiltros,
  textoDias,
  type AtajoPeriodo,
} from "../../utils/reportes.util.ts";

type Props = {
  tipo: TipoReporte;
  /** Los reportes que puede generar (los de su permiso). */
  tipos: readonly TipoReporte[];
  onTipo: (tipo: TipoReporte) => void;
  filtros: Filtros;
  onCambiar: (filtros: Filtros) => void;
  onLimpiar: () => void;
  alcance: AlcanceReporte | null;
  zonales: readonly Zonal[];
  maxDias: number;
};

const CLASE_ETIQUETA = "text-xs font-semibold uppercase tracking-[0.08em] text-app-label";

const FiltrosReporte: FC<Props> = ({
  tipo,
  tipos,
  onTipo,
  filtros,
  onCambiar,
  onLimpiar,
  alcance,
  zonales,
  maxDias,
}) => {
  const id = useId();
  const idError = `${id}-periodo-error`;
  const atajo = atajoDelPeriodo(filtros.desde, filtros.hasta);
  const motivo = motivoDelPeriodo(filtros.desde, filtros.hasta, maxDias);
  const fecha = (campo: "desde" | "hasta", valor: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) onCambiar({ ...filtros, [campo]: valor });
  };
  const entero = (valor: string) => (valor ? Number(valor) : undefined);

  return (
    <div className="flex flex-col gap-4">
      <SelectorSegmentado
        id={`${id}-tipo`}
        etiqueta="Tipo de reporte"
        opciones={tipos.map((t) => ({ valor: t, nombre: NOMBRE_TIPO[t] }))}
        valor={tipo}
        onCambiar={(valor) => onTipo(valor as TipoReporte)}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className={`${CLASE_ETIQUETA} mb-2`}>Período · máximo {maxDias} días</legend>
        <SelectorSegmentado
          id={`${id}-atajo`}
          etiqueta="Atajos del período"
          etiquetaOculta
          opciones={ATAJOS_PERIODO.map((a) => ({
            valor: a.id,
            nombre: a.nombre,
          }))}
          valor={atajo ?? ""}
          onCambiar={(valor) => onCambiar({ ...filtros, ...periodoDeAtajo(valor as AtajoPeriodo) })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`${id}-desde`}>
            Desde
          </label>
          <input
            id={`${id}-desde`}
            type="date"
            className={`input input-bordered input-sm h-9 text-[13px]${motivo ? " input-error" : ""}`}
            value={filtros.desde}
            aria-invalid={motivo ? true : undefined}
            aria-describedby={motivo ? idError : undefined}
            onChange={(evento) => fecha("desde", evento.target.value)}
          />
          <span aria-hidden="true">→</span>
          <label className="sr-only" htmlFor={`${id}-hasta`}>
            Hasta
          </label>
          <input
            id={`${id}-hasta`}
            type="date"
            className={`input input-bordered input-sm h-9 text-[13px]${motivo ? " input-error" : ""}`}
            value={filtros.hasta}
            aria-invalid={motivo ? true : undefined}
            aria-describedby={motivo ? idError : undefined}
            onChange={(evento) => fecha("hasta", evento.target.value)}
          />
          <span
            className={`text-[13px] font-semibold ${motivo ? "text-error" : "text-app-muted"}`}
            data-dias-periodo
          >
            {textoDias(filtros.desde, filtros.hasta, maxDias)}
          </span>
        </div>
        {motivo && (
          <p id={idError} className="text-[13px] text-error" role="alert">
            {motivo}
          </p>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        {alcance?.todaLaAmc && (
          <label className="flex flex-col gap-1">
            <span className={CLASE_ETIQUETA}>Departamento</span>
            <select
              className="select select-bordered select-sm h-9 min-h-9 w-full text-[13px]"
              value={filtros.departamento ?? ""}
              onChange={(evento) =>
                onCambiar({
                  ...filtros,
                  departamento: (evento.target.value || undefined) as Departamento | undefined,
                })
              }
            >
              <option value="">Todos</option>
              {DEPARTAMENTOS.map((d) => (
                <option key={d} value={d}>
                  {NOMBRE_DEPARTAMENTO[d]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1">
          <span className={CLASE_ETIQUETA}>Zonal</span>
          <select
            className="select select-bordered select-sm h-9 min-h-9 w-full text-[13px]"
            value={filtros.zonaId ?? ""}
            onChange={(evento) => onCambiar({ ...filtros, zonaId: entero(evento.target.value) })}
          >
            <option value="">Todas</option>
            {zonales.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={CLASE_ETIQUETA}>Formulario</span>
          <select
            className="select select-bordered select-sm h-9 min-h-9 w-full text-[13px]"
            value={filtros.formularioId ?? ""}
            onChange={(evento) =>
              onCambiar({
                ...filtros,
                formularioId: entero(evento.target.value),
              })
            }
          >
            <option value="">Todos</option>
            {(alcance?.formularios ?? []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.numero} · {f.codigo}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-[13px] text-app-muted" data-resumen-filtros>
        Filtros activos:{" "}
        <strong className="text-app-strong">
          {resumenFiltros(tipo, filtros, alcance, zonales)}
        </strong>
        {" · "}
        <Boton variante="enlace" tamano="sm" className="h-auto min-h-0 p-0" onClick={onLimpiar}>
          Limpiar filtros
        </Boton>
      </p>
    </div>
  );
};

export default FiltrosReporte;
