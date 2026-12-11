/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System v4
 * Archivo: JornadaStatusPanel.tsx
 * Responsabilidad: El panel «Estado de la jornada» (DS v4, sección 26): estado del envío a la
 *   izquierda y pendientes agrupados por gravedad a la derecha, plegable; y el chip de pendientes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA PIEZA PARA LA JORNADA, EL APROBADOR Y LA MATRIZ. Nació en `jornada/PanelEstadoJornada`
 * (2026-12-08); desde el DS v4 la pinta este componente y cada pantalla le pasa su lista única de
 * pendientes (deduplicada por tipo) y lo que va en la columna izquierda. Reemplaza a las franjas de
 * color de ancho completo: una pantalla no repite una alerta fuera de este panel.
 *
 * TRES GRUPOS (regla 6: cada uno dice su nombre, no solo su color): «Bloquean el envío» (rojo; al
 * Aprobador, «Bloquean la aprobación»), «Dependen de otros» (naranja) e «Informativo» (gris,
 * plegado). Una línea por alerta con su número y «Ver», que filtra la tabla. Rótulos, cabecera y
 * botones con `select-none`: un doble clic al desplazar seleccionaba «BLOQUEAN EL ENVÍO».
 *
 * PLEGADO: una sola línea con el resumen. `resumenPlegado` (el distintivo y los botones del envío)
 * sigue a la vista: plegar el panel no puede esconder «Enviar a aprobación».
 *
 * CHIP (`ChipPendientes`): «N pendientes» cuenta lo que bloquea y lo que depende de otros; rojo si
 * hay algún bloqueo, naranja si solo dependen de otros, verde «✓ Sin bloqueos». Lleva al panel.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { forwardRef, useState, type ReactNode } from "react";

import Badge from "./Badge.tsx";
import Button from "./Button.tsx";

export type GravedadPendiente = "bloquea" | "depende_de_otros" | "info";

/** Un pendiente del panel: una línea por tipo, ya deduplicada por quien arma la lista. */
export type PendientePanel = {
  id: string;
  gravedad: GravedadPendiente;
  mensaje: string;
  /** La línea gris de debajo: qué significa o qué hacer. */
  detalle: string;
  /** Lo que se ve en el recuadro: operativos, formularios o departamentos. */
  contador: number;
  /** «ver» filtra la tabla; «asignar» lleva a Cuentas del cuadro; `null`, ninguna. */
  accion: "ver" | "asignar" | null;
  /** La observación del Aprobador repite esta alerta: se marca y no sale aparte. */
  observada: boolean;
};

const ORDEN: readonly GravedadPendiente[] = ["bloquea", "depende_de_otros", "info"];

/** El rótulo de cada grupo. El del Aprobador dice qué bloquea: la aprobación, no el envío. */
const rotuloGrupo = (gravedad: GravedadPendiente, esAprobador: boolean): string =>
  gravedad === "bloquea"
    ? esAprobador
      ? "Bloquean la aprobación"
      : "Bloquean el envío"
    : gravedad === "depende_de_otros"
      ? "Dependen de otros"
      : "Informativo";

const VARIANTE_GRUPO: Record<GravedadPendiente, "error" | "warning" | "ghost"> = {
  bloquea: "error",
  depende_de_otros: "warning",
  info: "ghost",
};

/** El fondo tenue de cada línea, de la familia del grupo (tokens del DS, sin colores nuevos). */
const CLASE_LINEA: Record<GravedadPendiente, string> = {
  bloquea: "border-error-borde bg-error-fondo",
  depende_de_otros: "border-aviso-borde bg-aviso-fondo",
  info: "border-neutro-borde bg-neutro-fondo",
};

const delGrupo = <T extends PendientePanel>(lista: readonly T[], gravedad: GravedadPendiente): T[] =>
  lista.filter((pendiente) => pendiente.gravedad === gravedad);

type LineaProps<T extends PendientePanel> = {
  pendiente: T;
  activa: boolean;
  onVer: (pendiente: T) => void;
  onAsignar?: () => void;
};

function LineaPendiente<T extends PendientePanel>({ pendiente, activa, onVer, onAsignar }: LineaProps<T>) {
  return (
    <li
      className={`flex items-center gap-3 rounded-field border px-3 py-2 ${CLASE_LINEA[pendiente.gravedad]} ${
        activa ? "ring-2 ring-primary" : ""
      }`}
      data-alerta={pendiente.id}
      data-gravedad={pendiente.gravedad}
      data-activa={activa ? "" : undefined}
    >
      <Badge variante={VARIANTE_GRUPO[pendiente.gravedad]} data-contador-alerta="">
        {pendiente.contador}
      </Badge>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-x-2 text-13 font-semibold text-secondary">
          {pendiente.mensaje}
          {pendiente.observada && (
            <Badge variante="outline" data-observada="">
              observado por el aprobador
            </Badge>
          )}
        </span>
        {pendiente.detalle && <span className="text-xs text-app-muted">{pendiente.detalle}</span>}
      </span>
      {pendiente.accion === "ver" && (
        <Button
          variante="outline"
          tamano="sm"
          className="select-none"
          onClick={() => onVer(pendiente)}
          aria-label={`Ver en la tabla: ${pendiente.mensaje}`}
        >
          Ver
        </Button>
      )}
      {pendiente.accion === "asignar" && onAsignar && (
        <Button variante="outline" tamano="sm" onClick={onAsignar}>
          Asignar aprobador
        </Button>
      )}
    </li>
  );
}

type GrupoProps<T extends PendientePanel> = {
  gravedad: GravedadPendiente;
  pendientes: readonly T[];
  esAprobador: boolean;
  filtroActivo: string | null;
  onVer: (pendiente: T) => void;
  onAsignar?: () => void;
};

function GrupoPendientes<T extends PendientePanel>({
  gravedad,
  pendientes,
  esAprobador,
  filtroActivo,
  onVer,
  onAsignar,
}: GrupoProps<T>) {
  // El informativo arranca plegado; si su alerta es la del filtro activo, se ve.
  const [abierto, setAbierto] = useState(
    gravedad !== "info" || pendientes.some((pendiente) => pendiente.id === filtroActivo),
  );
  const idLista = `alertas-${gravedad}`;
  return (
    <div className="flex flex-col gap-1.5" data-grupo-alertas={gravedad}>
      <div className="flex select-none items-center gap-2 py-1 text-xs font-bold uppercase tracking-wide text-app-muted">
        <Badge variante={VARIANTE_GRUPO[gravedad]}>{pendientes.length}</Badge>
        <span id={`${idLista}-titulo`}>{rotuloGrupo(gravedad, esAprobador)}</span>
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
          {pendientes.map((pendiente) => (
            <LineaPendiente
              key={pendiente.id}
              pendiente={pendiente}
              activa={pendiente.id === filtroActivo}
              onVer={onVer}
              onAsignar={onAsignar}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export type JornadaStatusPanelProps<T extends PendientePanel> = {
  pendientes: readonly T[];
  plegado: boolean;
  onAlternar: () => void;
  /** El id del pendiente cuyo filtro está puesto en la tabla. */
  filtroActivo: string | null;
  onVer: (pendiente: T) => void;
  onAsignar?: () => void;
  /** Rótulo del grupo rojo: «Bloquean la aprobación» para quien aprueba. */
  esAprobador?: boolean;
  /** La columna izquierda (estado del envío); sin ella, los pendientes ocupan todo el ancho. */
  columnaEstado?: ReactNode;
  /** Plegado: el distintivo del estado, junto al título. */
  distintivoPlegado?: ReactNode;
  /** Plegado: las acciones que no pueden esconderse. */
  accionesPlegado?: ReactNode;
};

function JornadaStatusPanelBase<T extends PendientePanel>(
  {
    pendientes,
    plegado,
    onAlternar,
    filtroActivo,
    onVer,
    onAsignar,
    esAprobador = false,
    columnaEstado,
    distintivoPlegado,
    accionesPlegado,
  }: JornadaStatusPanelProps<T>,
  ref: React.ForwardedRef<HTMLElement>,
) {
  const bloquean = delGrupo(pendientes, "bloquea");
  const dependen = delGrupo(pendientes, "depende_de_otros");
  const avisos = pendientes.length - bloquean.length;

  return (
    <section
      ref={ref}
      aria-label="Estado de la jornada"
      tabIndex={-1}
      className="scroll-mt-3 overflow-hidden rounded-card border border-base-300 bg-base-100 shadow-card"
      data-panel-estado=""
      data-plegado={plegado ? "1" : "0"}
    >
      <div className={`flex flex-wrap items-center gap-3 px-4 py-2.5 ${plegado ? "" : "border-b border-base-300"}`}>
        <button
          type="button"
          className="flex min-w-0 flex-1 select-none flex-wrap items-center gap-2 text-left"
          aria-expanded={!plegado}
          aria-controls="cuerpo-estado-jornada"
          onClick={onAlternar}
          data-cabecera-estado=""
        >
          <span className="font-bold text-secondary">Estado de la jornada</span>
          {plegado && distintivoPlegado}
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
        {plegado && accionesPlegado && (
          <div role="group" aria-label="Acciones de la aprobación" className="flex flex-wrap gap-2">
            {accionesPlegado}
          </div>
        )}
      </div>

      {!plegado && (
        <div
          id="cuerpo-estado-jornada"
          className={columnaEstado ? "grid md:grid-cols-[minmax(0,9fr)_minmax(0,14fr)]" : "grid"}
        >
          {columnaEstado && (
            <div className="min-w-0 border-b border-base-300 md:border-b-0 md:border-r">{columnaEstado}</div>
          )}
          <div className="flex min-w-0 flex-col gap-2 p-4" data-pendientes="">
            {bloquean.length === 0 && dependen.length === 0 && (
              <p className="rounded-field bg-exito-fondo px-3 py-2 text-sm font-bold text-secondary" data-sin-bloqueos="">
                ✓ Sin bloqueos ni pendientes de otros departamentos
              </p>
            )}
            {ORDEN.map((gravedad) => {
              const grupo = delGrupo(pendientes, gravedad);
              return grupo.length > 0 ? (
                <GrupoPendientes
                  key={gravedad}
                  gravedad={gravedad}
                  pendientes={grupo}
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
}

/** `forwardRef` pierde el genérico: se recupera con este molde (el ref lo usa «ir al panel»). */
const JornadaStatusPanel = forwardRef(JornadaStatusPanelBase) as <T extends PendientePanel>(
  props: JornadaStatusPanelProps<T> & { ref?: React.Ref<HTMLElement> },
) => ReturnType<typeof JornadaStatusPanelBase>;

export default JornadaStatusPanel;

type ChipPendientesProps = {
  pendientes: readonly PendientePanel[];
  /** Lleva al panel y lo despliega. */
  onIrAlPanel: () => void;
};

/** El chip del encabezado: cuenta las líneas que bloquean o dependen de otros (lo informativo no suma). */
export function ChipPendientes({ pendientes, onIrAlPanel }: ChipPendientesProps) {
  const bloquean = delGrupo(pendientes, "bloquea").length;
  const total = bloquean + delGrupo(pendientes, "depende_de_otros").length;
  const texto = total === 1 ? "1 pendiente" : `${total} pendientes`;
  return (
    <span data-alertas-jornada={total} data-chip-pendientes={bloquean > 0 ? "bloquea" : total > 0 ? "depende" : "libre"}>
      <Badge
        variante={bloquean > 0 ? "error" : total > 0 ? "warning" : "success"}
        aria-label={total > 0 ? `${texto}: ver el estado de la jornada` : "Sin bloqueos: ver el estado de la jornada"}
        onClick={onIrAlPanel}
      >
        {total > 0 ? `⚠ ${texto}` : "✓ Sin bloqueos"}
      </Badge>
    </span>
  );
}
