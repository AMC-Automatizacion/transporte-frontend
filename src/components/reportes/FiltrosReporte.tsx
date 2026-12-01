/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: FiltrosReporte.tsx
 * Responsabilidad: El panel «Reporte y filtros»: tipo de reporte, periodo con sus atajos y su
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

import Button from "../ui/Button.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import SegmentedControl from "../ui/SegmentedControl.tsx";
import Select from "../ui/Select.tsx";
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
      <SegmentedControl
        id={`${id}-tipo`}
        etiqueta="Tipo de reporte"
        opciones={tipos.map((t) => ({ valor: t, nombre: NOMBRE_TIPO[t] }))}
        valor={tipo}
        onCambiar={(valor) => onTipo(valor as TipoReporte)}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="ds-field-label mb-2">Período · máximo {maxDias} días</legend>
        <SegmentedControl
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
        <div className="flex flex-wrap items-end gap-2">
          <Field etiqueta="Desde" htmlFor={`${id}-desde`}>
            <Input
              type="date"
              value={filtros.desde}
              error={Boolean(motivo)}
              aria-describedby={motivo ? idError : undefined}
              onChange={(evento) => fecha("desde", evento.target.value)}
            />
          </Field>
          <span aria-hidden="true" className="pb-2.5">
            →
          </span>
          <Field etiqueta="Hasta" htmlFor={`${id}-hasta`}>
            <Input
              type="date"
              value={filtros.hasta}
              error={Boolean(motivo)}
              aria-describedby={motivo ? idError : undefined}
              onChange={(evento) => fecha("hasta", evento.target.value)}
            />
          </Field>
          <span
            className={`pb-2.5 text-13 font-semibold ${motivo ? "text-error" : "text-ayuda"}`}
            data-dias-periodo
          >
            {textoDias(filtros.desde, filtros.hasta, maxDias)}
          </span>
        </div>
        {motivo && (
          <p id={idError} className="ds-field-error" role="alert">
            {motivo}
          </p>
        )}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        {alcance?.todaLaAmc && (
          <Field etiqueta="Departamento" htmlFor={`${id}-departamento`}>
            <Select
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
            </Select>
          </Field>
        )}
        <Field etiqueta="Zonal" htmlFor={`${id}-zonal`}>
          <Select
            value={filtros.zonaId ?? ""}
            onChange={(evento) => onCambiar({ ...filtros, zonaId: entero(evento.target.value) })}
          >
            <option value="">Todas</option>
            {zonales.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <Field etiqueta="Formulario" htmlFor={`${id}-formulario`}>
          <Select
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
          </Select>
        </Field>
      </div>

      <p className="text-13 text-ayuda" data-resumen-filtros>
        Filtros activos:{" "}
        <strong className="text-app-strong">
          {resumenFiltros(tipo, filtros, alcance, zonales)}
        </strong>
        {" · "}
        <Button variante="ghost" tamano="sm" onClick={onLimpiar}>
          Limpiar filtros
        </Button>
      </p>
    </div>
  );
};

export default FiltrosReporte;
