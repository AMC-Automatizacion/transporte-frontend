/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: FilaConductorLinea.tsx
 * Responsabilidad: Una fila de la línea de tiempo: el conductor, su franja de turno, sus tramos y
 *                  traslados, y —con un bloque elegido— su veredicto ✓/⚠/✕ para asignarlo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL VEREDICTO LO DA EL SERVIDOR (`/transporte/evaluar`): aquí solo se pinta. Cada estado va con su
 * SÍMBOLO y su MOTIVO EN PALABRAS —✓ «Disponible», ⚠ y ✕ con el texto del servidor tal cual (reglas
 * 6 y 7)—: el color acompaña, no informa solo.
 *
 * ASIGNAR ES UN BOTÓN, no la fila entera: dentro de la pista hay otros botones (cada tramo abre su
 * menú) y un control interactivo no puede contener otro. Además la PISTA acepta arrastrar y soltar
 * (HTML5 nativo, sin librerías) un bloque de «Por cubrir» o un tramo asignado.
 *
 * Posiciones con `left/width` en % (estilo en línea, como `VisorPdf`): es geometría calculada, no
 * estilo; los colores salen de las clases del tema.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { DragEvent, FC } from "react";

import Iconos from "../../common/Iconos.tsx";
import type {
  ConductorPlanificado,
  EvaluacionConductor,
  FranjaLinea,
  TramoPlanificado,
} from "../../../interfaces/Planificacion.ts";
import {
  franjaEnLinea,
  horaDeMinuto,
  NOMBRE_TIPO_TRAMO,
  NOMBRE_TURNO,
  EJE_COMPLETO,
  porcentajeEnEje,
  posicion,
  trasladosDe,
  type EjeLinea,
  type TablaTraslados,
} from "../../../utils/lineaTiempo.util.ts";
import { DISTINTIVO_EXCLUSIVO } from "../../../utils/tipoTransporte.util.ts";

/** El tipo MIME con el que viaja un bloque arrastrado. */
export const TIPO_ARRASTRE = "application/x-bloque-transporte";

type FilaConductorLineaProps = {
  conductor: ConductorPlanificado;
  tramos: TramoPlanificado[];
  /** Operativos que piden vehículo exclusivo (macrooperativo, 2026-10-07): su bloque lo dice. */
  exclusivos?: ReadonlySet<number>;
  inicioJornada: string;
  ventanaTurno: FranjaLinea | null;
  ventanaNombramiento: FranjaLinea | null;
  tabla: TablaTraslados | null;
  /** Veredicto para el bloque elegido; sin bloque elegido, no hay. */
  evaluacion?: EvaluacionConductor;
  soloLectura: boolean;
  asignando: boolean;
  onAsignar: (conductorId: number) => void;
  onTramo: (tramo: TramoPlanificado) => void;
  onSoltar: (conductorId: number, clave: string) => void;
  onHojaRuta: (vehiculoId: number) => void;
  onOperacion: (vehiculoId: number, conductorId: number) => void;
  onQuitarActivacion: (conductorId: number) => void;
  /** Tramo visible de la línea (2026-10-06): sin él, las 24 h. */
  eje?: EjeLinea;
  /** Minutos de la línea con marca horaria: se dibujan como líneas de grilla. */
  marcas?: number[];
};

const CLASE_TRAMO: Record<TramoPlanificado["tipo"], string> = {
  COMPLETO: "bg-primary text-primary-content",
  DEJAR: "bg-info text-info-content",
  RETIRAR: "bg-info text-info-content",
  TAREA: "bg-warning text-base-content",
};

const SIMBOLO = { OK: "✓", AVISO: "⚠", DURO: "✕" } as const;

const FilaConductorLinea: FC<FilaConductorLineaProps> = ({
  conductor,
  tramos,
  exclusivos,
  inicioJornada,
  ventanaTurno,
  ventanaNombramiento,
  tabla,
  evaluacion,
  soloLectura,
  asignando,
  onAsignar,
  onTramo,
  onSoltar,
  onHojaRuta,
  onOperacion,
  onQuitarActivacion,
  eje = EJE_COMPLETO,
  marcas = [],
}) => {
  const traslados = trasladosDe(tramos, inicioJornada, tabla);
  const vehiculoId = tramos.find((t) => t.vehiculoId !== null)?.vehiculoId ?? null;
  const vinoDeNoche = (conductor.ultimoFinAyer ?? 0) > 0;
  const conParqueadero = conductor.parqueaderoAutorizado && conductor.actaVigente;
  const asignable =
    !soloLectura && evaluacion !== undefined && evaluacion.estado !== "DURO";

  const alSoltar = (evento: DragEvent<HTMLDivElement>) => {
    evento.preventDefault();
    const clave = evento.dataTransfer.getData(TIPO_ARRASTRE);
    if (clave && !soloLectura) onSoltar(conductor.id, clave);
  };

  return (
    <li
      className="grid grid-cols-1 gap-2 border-b border-base-300 py-2 md:grid-cols-[16rem_1fr]"
      data-testid={`fila-conductor-${conductor.id}`}
    >
      <div className="flex flex-col gap-1 text-sm">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-medium">{conductor.nombre}</span>
          {vinoDeNoche && (
            <span
              className="badge badge-ghost badge-xs gap-1 whitespace-nowrap"
              title="Terminó tarde ayer: revise su descanso."
            >
              <Iconos nombre="vinoDeNoche" /> Vino de noche
            </span>
          )}
          {conParqueadero && (
            <span
              className="badge badge-ghost badge-xs gap-1 whitespace-nowrap"
              title="Parqueadero autorizado con acta vigente: puede llevarse el vehículo."
            >
              <Iconos nombre="parqueadero" /> Parqueadero
            </span>
          )}
        </div>
        <span className="text-xs text-base-content/70">
          Turno: {conductor.turno ? NOMBRE_TURNO[conductor.turno] : "sin turno"}
          {conductor.activado ? " · activado (horas extra)" : ""}
          {conductor.tipoContrato === "NOMBRAMIENTO" ? " · nombramiento" : ""}
        </span>

        {evaluacion && (
          <div
            className={`text-xs ${
              evaluacion.estado === "OK"
                ? "text-success"
                : evaluacion.estado === "AVISO"
                  ? "text-warning"
                  : "text-error"
            }`}
          >
            <span className="font-semibold">
              {SIMBOLO[evaluacion.estado]}{" "}
              {evaluacion.estado === "OK"
                ? "Disponible"
                : evaluacion.estado === "AVISO"
                  ? "Con aviso"
                  : "No puede"}
            </span>
            {evaluacion.motivos.length > 0 && (
              <ul className="list-inside list-disc">
                {evaluacion.motivos.map((motivo) => (
                  <li key={`${motivo.codigo}-${motivo.mensaje}`}>
                    {motivo.mensaje}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {asignable && (
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => onAsignar(conductor.id)}
              disabled={asignando}
            >
              Asignar a {conductor.nombre}
            </button>
          )}
          {vehiculoId !== null && (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => onHojaRuta(vehiculoId)}
              >
                Hoja de ruta
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                onClick={() => onOperacion(vehiculoId, conductor.id)}
              >
                <Iconos nombre="checklist" /> Operación del vehículo
              </button>
            </>
          )}
          {conductor.activado && tramos.length === 0 && !soloLectura && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => onQuitarActivacion(conductor.id)}
            >
              Quitar activación
            </button>
          )}
        </div>
      </div>

      <div
        className="relative h-10 rounded-md bg-base-200"
        onDragOver={(evento) => {
          if (!soloLectura) evento.preventDefault();
        }}
        onDrop={alSoltar}
        aria-label={`Línea de tiempo de ${conductor.nombre}`}
      >
        {/* Grilla de horas: la misma marca que la regla de arriba (2026-10-06). */}
        {marcas.map((minuto) => (
          <div
            key={`g-${minuto}`}
            className="absolute inset-y-0 border-l border-base-300"
            style={{ left: `${porcentajeEnEje(minuto, eje)}%` }}
            aria-hidden="true"
          />
        ))}
        {/* Franja de su turno: el fondo dice cuándo trabaja de plan. */}
        {ventanaTurno && (
          <div
            className="absolute inset-y-0 rounded-md bg-success/10"
            style={posicion(ventanaTurno, eje)}
            // La franja llega en minutos desde el inicio de la jornada: se dibuja tal cual.
            title={`Franja de su turno · ${horaDeMinuto(ventanaTurno.inicio, inicioJornada)}–${horaDeMinuto(ventanaTurno.fin, inicioJornada)}`}
          />
        )}
        {/* Límite del nombramiento: después de esta línea no se le asigna. */}
        {conductor.tipoContrato === "NOMBRAMIENTO" && ventanaNombramiento && (
          <div
            className="absolute inset-y-0 border-l border-warning"
            style={{ left: `${porcentajeEnEje(ventanaNombramiento.fin, eje)}%` }}
            title={`Límite del nombramiento · ${horaDeMinuto(ventanaNombramiento.fin, inicioJornada)}`}
          />
        )}

        {traslados.map((segmento) => (
          <div
            key={`tr-${segmento.desde}-${segmento.hasta}`}
            className={`absolute top-4 h-2 rounded ${
              segmento.noLlega ? "bg-error" : "bg-base-300"
            }`}
            style={posicion({ inicio: segmento.desde, fin: segmento.hasta }, eje)}
            title={
              segmento.noLlega
                ? `No llega: ${segmento.hueco < 0 ? "los tramos se cruzan" : `hay ${segmento.hueco} min y el traslado toma ${segmento.requerido} min`}`
                : `Traslado: ${segmento.hueco} min`
            }
          >
            {segmento.noLlega && <span className="sr-only">No llega</span>}
          </div>
        ))}

        {tramos.map((tramo) => {
          const franja = franjaEnLinea(tramo.horaInicio, tramo.horaFin, inicioJornada);
          const exclusivo =
            tramo.operativoId !== null && (exclusivos?.has(tramo.operativoId) ?? false);
          const texto =
            tramo.tipo === "TAREA"
              ? (tramo.descripcion ?? "Llevar a taller")
              : `${tramo.identificador ?? ""} · ${NOMBRE_TIPO_TRAMO[tramo.tipo]}${
                  exclusivo ? ` · ${DISTINTIVO_EXCLUSIVO}` : ""
                }`;
          return (
            <button
              key={tramo.id}
              type="button"
              draggable={!soloLectura}
              onDragStart={(evento) =>
                evento.dataTransfer.setData(TIPO_ARRASTRE, `tramo-${tramo.id}`)
              }
              onClick={() => onTramo(tramo)}
              className={`absolute inset-y-1 overflow-hidden whitespace-nowrap rounded px-1 text-left text-xs ${CLASE_TRAMO[tramo.tipo]}`}
              style={posicion(franja, eje)}
              title={`${texto} · ${tramo.horaInicio}–${tramo.horaFin}${tramo.placa ? ` · ${tramo.placa}` : ""}${tramo.compartidoConTramoId ? " · carro compartido" : ""}`}
            >
              {texto}
            </button>
          );
        })}
      </div>
    </li>
  );
};

export default FilaConductorLinea;
