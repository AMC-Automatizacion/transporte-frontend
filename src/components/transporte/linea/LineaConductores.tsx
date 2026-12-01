/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (línea de tiempo por conductor)
 * Archivo: LineaConductores.tsx
 * Responsabilidad: La línea de tiempo de los conductores del día: regla horaria, una fila por
 *                  conductor (con sus horas libres y su acción) y la leyenda.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * ES SOLO LA VISTA. Sale de la antigua `LineaTiempoTransporte`, que además tenía KPIs, «Por cubrir»,
 * libres, optimizador y fin del día: todo eso vive ahora en los pasos de «Planificar el día». Aquí
 * entra la planificación ya leída y salen los clics (tramo, hoja de ruta, operación del vehículo).
 *
 * QUIÉN APARECE. Los conductores que trabajan hoy (turno, activados o con tramos) y, si la opción
 * «Usar conductores de libre» está activa, también los de libre (banda con borde discontinuo).
 * Nunca los ausentes.
 *
 * LAS HORAS LIBRES LLEGAN HECHAS (2026-10-14): `GET /transporte/huecos/:fecha`. Si esa consulta no
 * responde, la línea se dibuja igual, sin ellas.
 *
 * VISTA DIVIDIDA (2026-11-27, plan `PLAN-planificar-paso2-vista-dividida.md`). Se retiró la fila
 * «Sin conductor»: los pendientes están en la columna «Por asignar». Cada fila tiene tres columnas
 * —Conductor · carril · Acción— y el carril toma el ancho que queda, sin desplazamiento horizontal
 * (las barras van en % del carril). El horario del operativo elegido se marca en cada carril
 * (`seleccion`) y la acción de cada conductor la arma `PasoAsignar` (`accionDe`). El ancho se mide
 * con `ResizeObserver` (del navegador, sin librerías): el eje va cada 2 h y, con menos de 900 px,
 * cada 6 h (`horasPorMarca`).
 */

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";

import FilaConductorLinea from "./FilaConductorLinea.tsx";
import ButtonLink from "../../ui/ButtonLink.tsx";
import type { ConductorJornada, RespuestaHuecos } from "../../../interfaces/JornadaDaf.ts";
import type {
  ConductorPlanificado,
  Planificacion,
  TramoPlanificado,
} from "../../../interfaces/Planificacion.ts";
import {
  desplazamientoDeRotulo,
  ejeDeLinea,
  franjaEnLinea,
  fundirCompartidos,
  horasPorMarca,
  marcasHorarias,
  porcentajeEnEje,
  visibleEnLinea,
  type TablaTraslados,
} from "../../../utils/lineaTiempo.util.ts";
import { ventanaDeTurno } from "../../../utils/planificarDia.util.ts";

/** Lo que la columna «Acción» dice de un conductor para el operativo seleccionado. */
export interface AccionConductor {
  accion: ReactNode;
  motivo: string | null;
  sugerido: boolean;
}

type LineaConductoresProps = {
  fecha: string;
  plan: Planificacion;
  /** Del resumen: placa y avisos de cada conductor. */
  conductores: ConductorJornada[];
  /** Horas libres del día (servidor). `null` mientras cargan o si no se pudieron leer. */
  huecos?: RespuestaHuecos | null;
  tabla: TablaTraslados | null;
  /** Con «Usar conductores de libre», también se ven los de libre sin tramos. */
  incluirLibres: boolean;
  exclusivos: ReadonlySet<number>;
  soloLectura: boolean;
  /** El horario del operativo seleccionado: se marca en cada carril. */
  seleccion?: { horaInicio: string; horaFin: string } | null;
  /** La columna «Acción» de cada conductor (estado, «Asignar» y el motivo bajo el carril). */
  accionDe?: (conductor: ConductorPlanificado) => AccionConductor | null;
  onTramo: (tramo: TramoPlanificado) => void;
  onHojaRuta: (vehiculoId: number) => void;
  onOperacion: (vehiculoId: number, conductorId: number) => void;
  onQuitarActivacion: (conductorId: number) => void;
};

const LineaConductores: FC<LineaConductoresProps> = ({
  fecha,
  plan,
  conductores,
  huecos = null,
  tabla,
  incluirLibres,
  exclusivos,
  soloLectura,
  seleccion = null,
  accionDe,
  onTramo,
  onHojaRuta,
  onOperacion,
  onQuitarActivacion,
}) => {
  const delResumen = new Map(conductores.map((c) => [c.id, c]));
  const huecosDe = new Map(
    (huecos?.conductores ?? []).map((c) => [c.conductorId, c.huecos]),
  );
  const visibles = plan.conductores.filter((c) =>
    visibleEnLinea(c, plan.tramos, incluirLibres),
  );
  const eje = ejeDeLinea(
    [
      ...plan.tramos.map((t) => franjaEnLinea(t.horaInicio, t.horaFin, plan.inicioJornada)),
      ...plan.operativos.map((o) => franjaEnLinea(o.horaInicio, o.horaFin, plan.inicioJornada)),
    ],
    plan.inicioJornada,
  );

  // Ancho del contenedor; 0 mientras no se mide (o sin `ResizeObserver`, como en las pruebas).
  const refContenedor = useRef<HTMLDivElement>(null);
  const [anchoContenedor, setAnchoContenedor] = useState(0);
  useEffect(() => {
    const nodo = refContenedor.current;
    if (!nodo || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([entrada]) =>
      setAnchoContenedor(Math.floor(entrada.contentRect.width)),
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);
  const marcas = marcasHorarias(plan.inicioJornada, horasPorMarca(anchoContenedor), eje);
  const franjaSeleccion = seleccion
    ? franjaEnLinea(seleccion.horaInicio, seleccion.horaFin, plan.inicioJornada)
    : null;
  const hayMacro = plan.tramos.some((t) => t.operativoId !== null && exclusivos.has(t.operativoId));

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div ref={refContenedor} className="min-w-0" data-testid="contenedor-linea" data-horas-por-marca={horasPorMarca(anchoContenedor)}>
        <div className="ds-fila-linea border-b border-base-300 pb-1">
          <span className="text-xs font-semibold text-app-label">Conductor</span>
          <div className="relative h-5 text-xs font-semibold text-app-label" aria-hidden="true">
            {/*
              Cada rótulo se CENTRA en su hora; el primero se apoya a la izquierda y el último a la
              derecha, así ninguno sobresale del carril.
            */}
            {marcas.map((marca, indice) => (
              <span
                key={marca.minuto}
                className="absolute whitespace-nowrap"
                style={{
                  left: `${porcentajeEnEje(marca.minuto, eje)}%`,
                  transform: desplazamientoDeRotulo(indice, marcas.length),
                }}
                data-marca-hora
              >
                {marca.texto}
              </span>
            ))}
          </div>
          <span className="text-xs font-semibold text-app-label">Acción</span>
        </div>
        <ul className="flex flex-col">
          {visibles.length === 0 && (
            <li className="flex flex-wrap items-center gap-2 py-4 text-sm text-ayuda">
              <span>Ningún conductor tiene turno en esta jornada.</span>
              <ButtonLink to={`/home/administracion/turnos-conductores?fecha=${fecha}`} variante="outline" tamano="sm">
                Ir a Turnos del mes
              </ButtonLink>
            </li>
          )}
          {visibles.map((conductor) => {
            const resumen = delResumen.get(conductor.id);
            const accion = accionDe?.(conductor) ?? null;
            return (
              <FilaConductorLinea
                key={conductor.id}
                conductor={conductor}
                // Compartir unidad (2026-10-19): anfitrión e invitados, un solo viaje.
                tramos={fundirCompartidos(
                  plan.tramos.filter((t) => t.conductorId === conductor.id),
                  plan.inicioJornada,
                )}
                placa={resumen?.placa ?? null}
                avisos={resumen?.avisos ?? []}
                huecos={huecosDe.get(conductor.id) ?? []}
                exclusivos={exclusivos}
                inicioJornada={plan.inicioJornada}
                ventanaTurno={ventanaDeTurno(conductor, plan)}
                tabla={tabla}
                soloLectura={soloLectura}
                onTramo={onTramo}
                onHojaRuta={onHojaRuta}
                onOperacion={onOperacion}
                onQuitarActivacion={onQuitarActivacion}
                eje={eje}
                marcas={marcas.map((marca) => marca.minuto)}
                seleccion={franjaSeleccion}
                accion={accion?.accion}
                motivo={accion?.motivo ?? null}
                sugerido={accion?.sugerido ?? false}
              />
            );
          })}
        </ul>
      </div>
      {/* Leyenda: el color acompaña a un texto (regla 6). */}
      <ul className="flex flex-wrap gap-4 text-xs text-ayuda" aria-label="Leyenda">
        <li className="flex items-center gap-2">
          <span className="ds-linea-turno h-3 w-5 rounded-field" aria-hidden="true" /> Turno del conductor
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-5 rounded-field bg-primary" aria-hidden="true" /> Operativo asignado
        </li>
        <li className="flex items-center gap-2">
          <span className="ds-linea-seleccion-muestra h-3 w-5 rounded-field" aria-hidden="true" />{" "}
          Horario del operativo seleccionado
        </li>
        {hayMacro && (
          <li className="flex items-center gap-2">
            <span className="h-3 w-5 rounded-field bg-accent" aria-hidden="true" /> Macrooperativo
          </li>
        )}
      </ul>
    </div>
  );
};

export default LineaConductores;
