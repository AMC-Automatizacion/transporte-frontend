/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (línea de tiempo por conductor)
 * Archivo: FilaConductorLinea.tsx
 * Responsabilidad: Una fila de la línea de tiempo: el conductor con su turno, placa y avisos, la
 *                  banda de su turno y sus tramos asignados.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LOS AVISOS VAN EN EL CONDUCTOR (2026-10-08, «Planificar el día»), no en un contador aparte: chips
 * ámbar bajo el nombre con el texto del servidor tal cual («Jornada 13H (máx. 12H)», «Fuera de su
 * turno», traslado imposible). Salen de la MISMA política de asignación (resumen de la jornada).
 *
 * SE ASIGNA DESDE EL DIÁLOGO, NO ARRASTRANDO. Clic en un tramo → `onTramo` (cambiar o quitar). Se
 * retiraron el arrastrar y soltar y el veredicto por fila de la versión anterior: el diálogo de
 * candidatos dice quién puede y por qué.
 *
 * Posiciones con `left/width` en % (estilo en línea, como `VisorPdf`): es geometría calculada, no
 * estilo; los colores salen de las clases del tema. Banda azul clara = turno; azul = tramo asignado;
 * acento = macrooperativo; un conductor de libre lleva la banda con borde discontinuo.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import Iconos from "../../common/Iconos.tsx";
import type { AvisoCarril } from "../../../interfaces/JornadaDaf.ts";
import type {
  ConductorPlanificado,
  FranjaLinea,
  TramoPlanificado,
} from "../../../interfaces/Planificacion.ts";
import {
  franjaEnLinea,
  horaDeMinuto,
  NOMBRE_TIPO_TRAMO,
  EJE_COMPLETO,
  porcentajeEnEje,
  posicion,
  trasladosDe,
  type EjeLinea,
  type TablaTraslados,
} from "../../../utils/lineaTiempo.util.ts";
import { textoConductor } from "../../../utils/planificarDia.util.ts";
import { DISTINTIVO_EXCLUSIVO } from "../../../utils/tipoTransporte.util.ts";

type FilaConductorLineaProps = {
  conductor: ConductorPlanificado;
  tramos: TramoPlanificado[];
  /** Placa con la que trabaja hoy (o la habitual). */
  placa: string | null;
  /** Avisos del carril (resumen de la jornada): van como chips bajo el nombre. */
  avisos: AvisoCarril[];
  /** Operativos que piden vehículo exclusivo (macrooperativo): su barra lo dice. */
  exclusivos?: ReadonlySet<number>;
  inicioJornada: string;
  ventanaTurno: FranjaLinea | null;
  ventanaNombramiento: FranjaLinea | null;
  tabla: TablaTraslados | null;
  soloLectura: boolean;
  onTramo: (tramo: TramoPlanificado) => void;
  onHojaRuta: (vehiculoId: number) => void;
  onOperacion: (vehiculoId: number, conductorId: number) => void;
  onQuitarActivacion: (conductorId: number) => void;
  /** Tramo visible de la línea: sin él, las 24 h. */
  eje?: EjeLinea;
  /** Minutos de la línea con marca horaria: se dibujan como líneas de grilla. */
  marcas?: number[];
  /**
   * Columnas de la fila (nombre | pista), calculadas por `LineaConductores` a partir del ancho del
   * contenedor. Sin ellas, la fila apila nombre y pista.
   */
  columnas?: string;
};

const FilaConductorLinea: FC<FilaConductorLineaProps> = ({
  conductor,
  tramos,
  placa,
  avisos,
  exclusivos,
  inicioJornada,
  ventanaTurno,
  ventanaNombramiento,
  tabla,
  soloLectura,
  onTramo,
  onHojaRuta,
  onOperacion,
  onQuitarActivacion,
  eje = EJE_COMPLETO,
  marcas = [],
  columnas,
}) => {
  const traslados = trasladosDe(tramos, inicioJornada, tabla);
  const vehiculoId = tramos.find((t) => t.vehiculoId !== null)?.vehiculoId ?? null;
  const vinoDeNoche = (conductor.ultimoFinAyer ?? 0) > 0;
  const conParqueadero = conductor.parqueaderoAutorizado && conductor.actaVigente;
  const deLibre = conductor.turno === "LIBRE";

  return (
    <li
      className="grid grid-cols-1 gap-2 border-b border-base-300 py-2"
      style={columnas ? { gridTemplateColumns: columnas } : undefined}
      data-testid={`fila-conductor-${conductor.id}`}
    >
      <div className="flex min-w-0 flex-col gap-1 text-sm">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-semibold text-app-strong">{conductor.nombre}</span>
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
        <span className="text-xs text-app-muted">
          {textoConductor({ turno: conductor.turno, placa })}
          {conductor.activado ? " · activado (horas extra)" : ""}
        </span>

        {avisos.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label={`Avisos de ${conductor.nombre}`}>
            {avisos.map((aviso) => (
              <li
                key={aviso.codigo}
                className="badge badge-warning badge-sm min-w-0 max-w-full"
                title={aviso.mensaje}
              >
                <span className="min-w-0 truncate">⚠ {aviso.mensaje}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-1">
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
        className={`relative h-10 overflow-hidden rounded-md bg-base-200 ${deLibre ? "border border-dashed border-base-300" : ""}`}
        aria-label={`Línea de tiempo de ${conductor.nombre}`}
      >
        {/* `overflow-hidden`: la última guía cae en el 100 % y su borde de 1 px asomaba fuera de la
            pista; bastaba para que el contenedor mostrara la barra de desplazamiento (2026-10-08). */}
        {marcas.map((minuto) => (
          <div
            key={`g-${minuto}`}
            className="absolute inset-y-0 border-l border-base-300"
            style={{ left: `${porcentajeEnEje(minuto, eje)}%` }}
            aria-hidden="true"
          />
        ))}
        {/* Banda azul clara: cuándo trabaja de plan. */}
        {ventanaTurno && (
          <div
            className="absolute inset-y-0 rounded-md bg-primary/10"
            style={posicion(ventanaTurno, eje)}
            title={`Horario de turno · ${horaDeMinuto(ventanaTurno.inicio, inicioJornada)}–${horaDeMinuto(ventanaTurno.fin, inicioJornada)}`}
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
          const clase =
            tramo.tipo === "TAREA"
              ? "bg-warning text-base-content"
              : exclusivo
                ? "bg-accent text-accent-content"
                : "bg-primary text-primary-content";
          return (
            <button
              key={tramo.id}
              type="button"
              onClick={() => onTramo(tramo)}
              className={`absolute inset-y-1 overflow-hidden whitespace-nowrap rounded px-1 text-left text-xs font-semibold ${clase}`}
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
