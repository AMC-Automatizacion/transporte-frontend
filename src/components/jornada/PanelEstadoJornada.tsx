/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día
 * Archivo: PanelEstadoJornada.tsx
 * Responsabilidad: El panel «Estado de la jornada» bajo la franja de fecha: estado del envío a la
 *   izquierda y pendientes agrupados por gravedad a la derecha, plegable.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-08
 *
 * Plan `transporte-backend/docs/PLAN-jornada-estado-alertas.md`, prototipo
 * `Prototipo_Jornada_Estado_Alertas.html`. Reemplaza las franjas de ancho completo, la tarjeta de
 * estado y el popover de «N alertas». La lista llega hecha (`listaDeAlertas`): aquí solo se pinta.
 *
 * TRES GRUPOS (regla 6: cada uno dice su nombre, no solo su color): «Bloquean el envío» (rojo),
 * «Dependen de otros» (naranja) e «Informativo» (gris, plegado). Una línea por alerta con su número y
 * «Ver», que filtra la tabla por los operativos afectados.
 *
 * SIN SELECCIÓN DE TEXTO (2026-12-09): los rótulos de grupo, la cabecera y los botones «Ver»,
 * «Mostrar» y «Ocultar» llevan `select-none`; un doble clic mientras la página se desplaza
 * seleccionaba «BLOQUEAN EL ENVÍO».
 *
 * PLEGADO: sin bloqueos, una sola línea «Sin bloqueos · N avisos». Los botones del estado siguen en
 * esa línea: plegar el panel no puede esconder «Enviar a aprobación».
 */

import { forwardRef, useState, type ReactNode } from "react";

import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import ColumnaEstadoEnvio, {
  BotonesEnvio,
  DistintivoEnvio,
  type AccionesEnvio,
  type CitaAprobador,
} from "./EstadoEnvio.tsx";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import { alertasDe, type AlertaJornada, type GravedadAlerta } from "../../utils/alertasJornada.util.ts";

/** El rótulo de cada grupo. El del Aprobador dice qué bloquea: la aprobación, no el envío. */
const ROTULO_GRUPO = (gravedad: GravedadAlerta, esAprobador: boolean): string =>
  gravedad === "bloquea"
    ? esAprobador
      ? "Bloquean la aprobación"
      : "Bloquean el envío"
    : gravedad === "depende_de_otros"
      ? "Dependen de otros"
      : "Informativo";

const VARIANTE_GRUPO: Record<GravedadAlerta, "error" | "warning" | "ghost"> = {
  bloquea: "error",
  depende_de_otros: "warning",
  info: "ghost",
};

/** El fondo tenue de cada línea, de la familia del grupo (tokens del DS, sin colores nuevos). */
const CLASE_LINEA: Record<GravedadAlerta, string> = {
  bloquea: "border-error-borde bg-error-fondo",
  depende_de_otros: "border-aviso-borde bg-aviso-fondo",
  info: "border-neutro-borde bg-neutro-fondo",
};

type LineaAlertaProps = {
  alerta: AlertaJornada;
  activa: boolean;
  onVer: (alerta: AlertaJornada) => void;
  onAsignar: () => void;
};

const LineaAlerta = ({ alerta, activa, onVer, onAsignar }: LineaAlertaProps) => (
  <li
    className={`flex items-center gap-3 rounded-field border px-3 py-2 ${CLASE_LINEA[alerta.gravedad]} ${
      activa ? "ring-2 ring-primary" : ""
    }`}
    data-alerta={alerta.id}
    data-gravedad={alerta.gravedad}
    data-activa={activa ? "" : undefined}
  >
    <Badge variante={VARIANTE_GRUPO[alerta.gravedad]} data-contador-alerta="">
      {alerta.contador}
    </Badge>
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="flex flex-wrap items-center gap-x-2 text-13 font-semibold text-secondary">
        {alerta.mensaje}
        {alerta.observada && (
          <Badge variante="outline" data-observada="">
            observado por el aprobador
          </Badge>
        )}
      </span>
      {alerta.detalle && <span className="text-xs text-app-muted">{alerta.detalle}</span>}
    </span>
    {alerta.accion === "ver" && (
      <Button
        variante="outline"
        tamano="sm"
        className="select-none"
        onClick={() => onVer(alerta)}
        aria-label={`Ver en la tabla: ${alerta.mensaje}`}
      >
        Ver
      </Button>
    )}
    {alerta.accion === "asignar" && (
      <Button variante="outline" tamano="sm" onClick={onAsignar}>
        Asignar aprobador
      </Button>
    )}
  </li>
);

type GrupoProps = {
  gravedad: GravedadAlerta;
  alertas: readonly AlertaJornada[];
  esAprobador: boolean;
  filtroActivo: string | null;
  onVer: (alerta: AlertaJornada) => void;
  onAsignar: () => void;
};

const GrupoAlertas = ({ gravedad, alertas, esAprobador, filtroActivo, onVer, onAsignar }: GrupoProps) => {
  // El informativo arranca plegado; si su alerta es la del filtro activo, se ve.
  const [abierto, setAbierto] = useState(
    gravedad !== "info" || alertas.some((alerta) => alerta.id === filtroActivo),
  );
  const rotulo = ROTULO_GRUPO(gravedad, esAprobador);
  const idLista = `alertas-${gravedad}`;
  return (
    <div className="flex flex-col gap-1.5" data-grupo-alertas={gravedad}>
      <div className="flex select-none items-center gap-2 py-1 text-xs font-bold uppercase tracking-wide text-app-muted">
        <Badge variante={VARIANTE_GRUPO[gravedad]}>{alertas.length}</Badge>
        <span id={`${idLista}-titulo`}>{rotulo}</span>
        {gravedad === "info" && (
          <button
            type="button"
            className="ml-auto select-none text-xs font-bold normal-case tracking-normal text-primary"
            aria-expanded={abierto}
            aria-controls={idLista}
            onClick={() => setAbierto((antes) => !antes)}
          >
            {abierto ? "Ocultar ▾" : "Mostrar ▸"}
          </button>
        )}
      </div>
      {abierto && (
        <ul id={idLista} aria-labelledby={`${idLista}-titulo`} className="flex flex-col gap-1.5">
          {alertas.map((alerta) => (
            <LineaAlerta
              key={alerta.id}
              alerta={alerta}
              activa={alerta.id === filtroActivo}
              onVer={onVer}
              onAsignar={onAsignar}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

type PanelEstadoJornadaProps = {
  alertas: readonly AlertaJornada[];
  plegado: boolean;
  onAlternar: () => void;
  /** El id de la alerta cuyo filtro está puesto en la tabla. */
  filtroActivo: string | null;
  onVer: (alerta: AlertaJornada) => void;
  onAsignar: () => void;
  /** Con aprobación: la columna de estado del envío. */
  envio:
    | (AccionesEnvio & {
        aprobacion: EstadoAprobacionVista;
        esAprobador: boolean;
        horaCierre: string | null;
        cita: CitaAprobador | null;
      })
    | null;
  /** Sin aprobación (departamento sin Aprobador): lo que va en la columna izquierda. */
  sinAprobacion: ReactNode;
};

const PanelEstadoJornada = forwardRef<HTMLElement, PanelEstadoJornadaProps>(
  ({ alertas, plegado, onAlternar, filtroActivo, onVer, onAsignar, envio, sinAprobacion }, ref) => {
    const bloquean = alertasDe(alertas, "bloquea");
    const dependen = alertasDe(alertas, "depende_de_otros");
    const avisos = alertas.length - bloquean.length;
    const esAprobador = envio?.esAprobador ?? false;
    const columnaIzquierda = envio ? (
      <ColumnaEstadoEnvio {...envio} />
    ) : (
      sinAprobacion
    );

    return (
      <section
        ref={ref}
        aria-label="Estado de la jornada"
        tabIndex={-1}
        className="scroll-mt-3 overflow-hidden rounded-card border border-base-300 bg-base-100 shadow-card"
        data-panel-estado=""
        data-plegado={plegado ? "1" : "0"}
      >
        <div
          className={`flex flex-wrap items-center gap-3 px-4 py-2.5 ${plegado ? "" : "border-b border-base-300"}`}
        >
          <button
            type="button"
            className="flex min-w-0 flex-1 select-none flex-wrap items-center gap-2 text-left"
            aria-expanded={!plegado}
            aria-controls="cuerpo-estado-jornada"
            onClick={onAlternar}
            data-cabecera-estado=""
          >
            <span className="font-bold text-secondary">Estado de la jornada</span>
            {plegado && envio && <DistintivoEnvio aprobacion={envio.aprobacion} esAprobador={esAprobador} />}
            <span className="flex flex-wrap items-center gap-1.5" data-resumen-alertas="">
              {bloquean.length > 0 ? (
                <Badge variante="error">
                  {bloquean.length} {bloquean.length === 1 ? "bloquea" : "bloquean"}
                </Badge>
              ) : (
                <span className="text-sm text-app-muted">
                  Sin bloqueos · {avisos} {avisos === 1 ? "aviso" : "avisos"}
                </span>
              )}
              {dependen.length > 0 && (
                <Badge variante="warning">
                  {dependen.length} {dependen.length === 1 ? "depende de otros" : "dependen de otros"}
                </Badge>
              )}
            </span>
            <span className="ml-auto text-xs font-bold text-primary">{plegado ? "Mostrar ▸" : "Ocultar ▾"}</span>
          </button>
          {plegado && envio && (
            <div role="group" aria-label="Acciones de la aprobación" className="flex flex-wrap gap-2">
              <BotonesEnvio {...envio} />
            </div>
          )}
        </div>

        {!plegado && (
          <div
            id="cuerpo-estado-jornada"
            className={columnaIzquierda ? "grid md:grid-cols-[minmax(0,9fr)_minmax(0,14fr)]" : "grid"}
          >
            {columnaIzquierda && (
              <div className="min-w-0 border-b border-base-300 md:border-b-0 md:border-r">{columnaIzquierda}</div>
            )}
            <div className="flex min-w-0 flex-col gap-2 p-4" data-pendientes="">
              {bloquean.length === 0 && dependen.length === 0 && (
                <p className="rounded-field bg-exito-fondo px-3 py-2 text-sm font-bold text-secondary" data-sin-bloqueos="">
                  ✓ Sin bloqueos ni pendientes de otros departamentos
                </p>
              )}
              {(["bloquea", "depende_de_otros", "info"] as const).map((gravedad) => {
                const delGrupo = alertasDe(alertas, gravedad);
                return delGrupo.length > 0 ? (
                  <GrupoAlertas
                    key={gravedad}
                    gravedad={gravedad}
                    alertas={delGrupo}
                    esAprobador={esAprobador}
                    filtroActivo={filtroActivo}
                    onVer={onVer}
                    onAsignar={onAsignar}
                  />
                ) : null;
              })}
            </div>
          </div>
        )}
      </section>
    );
  },
);

PanelEstadoJornada.displayName = "PanelEstadoJornada";

export default PanelEstadoJornada;
