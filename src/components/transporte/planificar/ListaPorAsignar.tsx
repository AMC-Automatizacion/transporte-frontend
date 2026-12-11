/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · paso 2 en vista dividida
 * Archivo: ListaPorAsignar.tsx
 * Responsabilidad: La columna «Por asignar»: los operativos sin conductor como tarjetas
 *                  seleccionables, agrupados según el orden elegido, con las tareas de taller y los
 *                  que se dejaron sin conductor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `transporte-backend/docs/PLAN-planificar-paso2-vista-dividida.md`. Es solo la vista: el orden
 * y los grupos salen de `gruposPorAsignar`, y cuántos conductores están libres en cada franja lo
 * calcula `PasoAsignar` con los turnos y los tramos (`libresEnGrupo`).
 *
 * CADA TARJETA ES UN BOTÓN (`aria-pressed`): clic la selecciona (borde primario y anillo) y su
 * horario se marca en la línea de tiempo. Lleva el identificador en monoespaciada, el formulario y
 * los chips de horario, personas y zona; lo que antes decía la fila «Sin conductor» (macrooperativo,
 * transporte liberado, lo que pidió quien registró, avisos del registro) sigue en la tarjeta, con su
 * texto (regla 6).
 *
 * AJUSTES (2026-11-30, plan `PLAN-planificar-paso2-ajustes.md`): sin la línea «N personas» (ya
 * está el chip «N pers.», que toma las personas del registro agrupado si el operativo no las trae) y
 * cada zona que el registro también atiende es un chip «+ Zonal» (`chipsTambienAtiende`), no una línea.
 *
 * «SIN CUBRIR» (flujo secuencial, 2026-12-11; antes «Sin conductor al cierre», solo de la pantalla):
 * los que la DAF dejó sin conductor con su motivo guardado en el servidor. «Quitar la marca» los
 * devuelve a la lista.
 */

import type { FC } from "react";

import Alert from "../../ui/Alert.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import Select from "../../ui/Select.tsx";
import type { OperativoJornada } from "../../../interfaces/JornadaDaf.ts";
import type { TramoPlanificado } from "../../../interfaces/Planificacion.ts";
import { estadoMismaUnidad, intencionParaLaDaf } from "../../../utils/compartirUnidad.util.ts";
import {
  OPCIONES_ORDEN,
  type GrupoPorAsignar,
  type OrdenPorAsignar,
} from "../../../utils/planificarDia.util.ts";
import { avisosDelRegistro, identificadorParaDaf } from "../../../utils/registroDaf.util.ts";
import {
  DESCRIPCION_MACROOPERATIVO,
  nombreTipoTransporte,
  TEXTO_PRIORITARIO,
} from "../../../utils/tipoTransporte.util.ts";
import { formatHorarioOperativo } from "../../../utils/horarioOperativo.util.ts";

type ListaPorAsignarProps = {
  grupos: GrupoPorAsignar[];
  total: number;
  orden: OrdenPorAsignar;
  onOrden: (orden: OrdenPorAsignar) => void;
  seleccionadoId: number | null;
  onSeleccionar: (operativoId: number) => void;
  /** Cuántos conductores están libres en la franja del grupo; `null` si no aplica (orden por zona). */
  libresEnGrupo: (grupo: GrupoPorAsignar) => number | null;
  tareasPendientes: TramoPlanificado[];
  onTarea: (tarea: TramoPlanificado) => void;
  dejados: OperativoJornada[];
  onVolverALista: (operativoId: number) => void;
  /** Por qué no se puede escribir (ventana o espera de la jornada); `undefined` si se puede. */
  bloqueo?: string;
  /** Ningún operativo sin conductor en el servidor. */
  todoCubierto: boolean;
};

const textoPersonas = (n: number) => `${n} pers.`;

/** «+ Zonal Eloy Alfaro» o «+ Calderón (AMC Calderón)»: cada zona que el registro también atiende. */
const chipsTambienAtiende = (operativo: OperativoJornada): string[] =>
  (operativo.registro?.tambienAtiende ?? []).map(
    (zona) => `+ ${zona.punto ? `${zona.zonal} (${zona.punto})` : zona.zonal}`,
  );

/** Lo que la tarjeta dice además de los chips, con su texto (regla 6). */
const extrasDe = (operativo: OperativoJornada): { texto: string; testid?: string }[] => {
  const intencion = intencionParaLaDaf(operativo);
  const mismaUnidad = estadoMismaUnidad(operativo);
  return [
    { texto: intencion, testid: `intencion-${operativo.id}` },
    {
      texto: mismaUnidad ?? (operativo.parcial ? "Algún tramo ya tiene conductor." : null),
      testid: mismaUnidad ? `misma-unidad-${operativo.id}` : undefined,
    },
    ...avisosDelRegistro(operativo.registro).map((aviso) => ({ texto: `Aviso: ${aviso}` })),
  ].filter((extra): extra is { texto: string; testid?: string } => Boolean(extra.texto));
};

export const Chip: FC<{ children: string; titulo?: string; zona?: boolean }> = ({ children, titulo, zona = false }) => (
  <span
    className={`inline-flex items-center rounded-badge border px-2 py-0.5 text-xs text-app-strong ${
      zona ? "border-primary/30 bg-info-fondo" : "border-base-300 bg-base-200"
    }`}
    title={titulo}
    data-chip-zona={zona ? "" : undefined}
  >
    {children}
  </span>
);

const TarjetaOperativo: FC<{
  operativo: OperativoJornada;
  seleccionado: boolean;
  onSeleccionar: () => void;
}> = ({ operativo, seleccionado, onSeleccionar }) => {
  const personas = operativo.personas > 0 ? operativo.personas : (operativo.registro?.personas ?? 0);
  return (
    <button
      type="button"
      aria-pressed={seleccionado}
      onClick={onSeleccionar}
      className={`flex w-full flex-col gap-1.5 rounded-card border bg-base-100 p-3 text-left transition-colors ${
        seleccionado
          ? "border-primary ring-2 ring-primary/30"
          : "border-base-300 hover:border-primary/60"
      }`}
      data-testid={`por-asignar-${operativo.id}`}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="app-id text-13 font-semibold text-app-strong">{identificadorParaDaf(operativo)}</span>
        {operativo.esMacrooperativo && (
          <Badge variante="primary" title={`${TEXTO_PRIORITARIO}. ${DESCRIPCION_MACROOPERATIVO}`}>
            MACRO
          </Badge>
        )}
        {operativo.transporteLiberado && <Badge variante="warning">Transporte liberado</Badge>}
      </span>
      <span className="text-xs text-app-muted">{operativo.formulario}</span>
      <span className="flex flex-wrap gap-1">
        <Chip titulo={nombreTipoTransporte(operativo.tipoTransporte)}>
          {formatHorarioOperativo(operativo.horaInicio, operativo.horaFin)}
        </Chip>
        {personas > 0 && <Chip>{textoPersonas(personas)}</Chip>}
        <Chip titulo={operativo.punto ?? undefined}>{operativo.zonal ?? "Sin zona"}</Chip>
        {chipsTambienAtiende(operativo).map((zona) => (
          <Chip key={zona} titulo="También atiende" zona>
            {zona}
          </Chip>
        ))}
      </span>
      {extrasDe(operativo).map((extra) => (
        <span key={extra.texto} className="text-xs text-app-strong" data-testid={extra.testid}>
          {extra.texto}
        </span>
      ))}
    </button>
  );
};

const ListaPorAsignar: FC<ListaPorAsignarProps> = ({
  grupos,
  total,
  orden,
  onOrden,
  seleccionadoId,
  onSeleccionar,
  libresEnGrupo,
  tareasPendientes,
  onTarea,
  dejados,
  onVolverALista,
  bloqueo,
  todoCubierto,
}) => (
  <section className="ds-columna-dividida" aria-labelledby="por-asignar-titulo">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="por-asignar-titulo" className="flex items-center gap-2 text-sm font-semibold text-secondary">
        Por asignar
        <Badge variante="warning" aria-label={`${total} por asignar`}>
          {String(total)}
        </Badge>
      </h3>
      <label className="flex items-center gap-2 text-xs text-app-label">
        <span className="sr-only">Ordenar</span>
        <Select
          compacto
          value={orden}
          aria-label="Ordenar los operativos por asignar"
          onChange={(evento) => onOrden(evento.target.value as OrdenPorAsignar)}
        >
          {OPCIONES_ORDEN.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.nombre}
            </option>
          ))}
        </Select>
      </label>
    </div>

    <div className="ds-columna-scroll flex flex-col gap-3 pr-1" data-lista-por-asignar>
      {todoCubierto && tareasPendientes.length === 0 && (
        <Alert variante="success">✓ Todos los operativos tienen conductor.</Alert>
      )}
      {!todoCubierto && total === 0 && dejados.length > 0 && (
        <Alert variante="info">Los pendientes quedaron sin conductor: puede continuar a Fin del día.</Alert>
      )}

      {grupos.map((grupo) => {
        const libres = libresEnGrupo(grupo);
        return (
          <div key={grupo.clave} className="flex flex-col gap-2" data-grupo={grupo.clave}>
            {grupo.titulo && (
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 px-0.5 text-xs">
                <span className="font-semibold text-app-strong">{grupo.titulo}</span>
                <span className="text-app-muted">
                  {grupo.operativos.length} {grupo.operativos.length === 1 ? "operativo" : "operativos"}
                  {libres !== null && (
                    <>
                      {" · "}
                      {libres > 0 ? (
                        <span className="font-semibold text-exito-texto" data-libres>
                          {libres} {libres === 1 ? "libre" : "libres"}
                        </span>
                      ) : (
                        <span className="font-semibold text-aviso-texto" data-libres>
                          0 conductores libres
                        </span>
                      )}
                    </>
                  )}
                </span>
              </div>
            )}
            <ul className="flex flex-col gap-2">
              {grupo.operativos.map((operativo) => (
                <li key={operativo.id}>
                  <TarjetaOperativo
                    operativo={operativo}
                    seleccionado={operativo.id === seleccionadoId}
                    onSeleccionar={() => onSeleccionar(operativo.id)}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      {tareasPendientes.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="px-0.5 text-xs font-semibold text-app-strong">
            Tareas de taller ({tareasPendientes.length})
          </span>
          <ul className="flex flex-col gap-2">
            {tareasPendientes.map((pendiente) => (
              <li
                key={`tarea-${pendiente.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-aviso-borde bg-aviso-fondo p-3"
              >
                <span className="flex flex-col text-xs">
                  <b className="text-13 text-app-strong">{pendiente.descripcion ?? "Llevar a taller"}</b>
                  <span className="text-app-muted">
                    Tarea de taller · {formatHorarioOperativo(pendiente.horaInicio, pendiente.horaFin)}
                  </span>
                </span>
                <Button variante="outline" tamano="sm" onClick={() => onTarea(pendiente)}>
                  Asignar conductor
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {dejados.length > 0 && (
        <details className="rounded-card border border-base-300 bg-base-100 p-2" data-dejados>
          <summary className="cursor-pointer text-xs font-semibold text-app-strong">
            Sin cubrir ({dejados.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {dejados.map((operativo) => (
              <li key={operativo.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex flex-col">
                  <span className="app-id font-semibold text-app-strong">{identificadorParaDaf(operativo)}</span>
                  <span className="text-app-muted">{formatHorarioOperativo(operativo.horaInicio, operativo.horaFin)}</span>
                  <span className="text-app-label" data-motivo-sin-cubrir="">
                    {operativo.sinCubrir}
                  </span>
                </span>
                <Button
                  variante="outline"
                  tamano="sm"
                  motivoDeshabilitado={bloqueo}
                  onClick={() => onVolverALista(operativo.id)}
                >
                  Quitar la marca
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  </section>
);

export default ListaPorAsignar;
