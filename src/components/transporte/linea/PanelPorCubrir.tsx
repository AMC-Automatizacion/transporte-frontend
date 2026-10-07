/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Asignación de transporte (línea de tiempo por conductor)
 * Archivo: PanelPorCubrir.tsx
 * Responsabilidad: Lo que aún no tiene conductor, agrupado por zonal: cada bloque con su horario,
 *                  tipo de transporte, funcionario(s), departamento y la marca de CADENA.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Un bloque es la CADENA de operativos seguidos de un mismo funcionario (ID-33/34/35 van juntos con
 * el mismo conductor y vehículo) o un operativo suelto; las TAREAS de taller son un bloque más. Se
 * elige con clic (o Enter: es un botón) y se puede ARRASTRAR a la fila de un conductor. La cadena
 * lleva su icono Y la palabra «Cadena» (reglas 6 y 13).
 *
 * Versión consolidada (2026-10-06): la pista «Elija uno y pulse la fila del conductor.» va a la
 * vista, y el departamento llega LEGIBLE del servidor («Inspección · Unidad de Operativos»).
 */

import type { FC } from "react";

import Iconos from "../../common/Iconos.tsx";
import type { ItemPorCubrir } from "../../../utils/lineaTiempo.util.ts";
import { TIPO_ARRASTRE } from "./FilaConductorLinea.tsx";
import {
  DESCRIPCION_MACROOPERATIVO,
  DISTINTIVO_EXCLUSIVO,
  TEXTO_PRIORITARIO,
} from "../../../utils/tipoTransporte.util.ts";

type PanelPorCubrirProps = {
  grupos: Map<string, ItemPorCubrir[]>;
  seleccionado: string | null;
  soloLectura: boolean;
  onSeleccionar: (item: ItemPorCubrir) => void;
};

const PanelPorCubrir: FC<PanelPorCubrirProps> = ({
  grupos,
  seleccionado,
  soloLectura,
  onSeleccionar,
}) => {
  const total = [...grupos.values()].reduce((suma, lista) => suma + lista.length, 0);

  return (
    <section
      className="flex flex-col gap-2 rounded-2xl border border-base-300 p-3"
      aria-label="Por cubrir"
    >
      <h3 className="app-section-heading text-sm font-semibold uppercase text-primary/95">
        Por cubrir ({total})
      </h3>
      {total > 0 && !soloLectura && (
        <p className="text-xs text-base-content/70">
          Elija uno y pulse la fila del conductor.
        </p>
      )}
      {total === 0 ? (
        <p className="text-xs text-base-content/70">
          Todo el transporte de la jornada tiene conductor.
        </p>
      ) : (
        <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
          {[...grupos.entries()].map(([zonal, items]) => (
            <div key={zonal} className="flex flex-col gap-1">
              <h4 className="text-xs font-semibold text-base-content/70">
                {zonal}
              </h4>
              <ul className="flex flex-col gap-1">
                {items.map((item) => (
                  <li key={item.clave}>
                    <button
                      type="button"
                      draggable={!soloLectura}
                      onDragStart={(evento) =>
                        evento.dataTransfer.setData(TIPO_ARRASTRE, item.clave)
                      }
                      onClick={() => onSeleccionar(item)}
                      aria-pressed={seleccionado === item.clave}
                      className={`flex w-full flex-col items-start gap-0.5 rounded-md border border-base-300 p-2 text-left text-xs ${
                        seleccionado === item.clave
                          ? "ring-1 ring-inset ring-primary bg-primary/5"
                          : "hover:bg-primary/5"
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-1 font-medium">
                        {item.identificadores.join(" · ")}
                        {item.enCadena && (
                          <span className="badge badge-ghost badge-xs gap-1">
                            <Iconos nombre="cadena" /> Cadena
                          </span>
                        )}
                        {item.exclusivo && (
                          <span
                            className="badge badge-warning badge-xs"
                            title={DESCRIPCION_MACROOPERATIVO}
                          >
                            {DISTINTIVO_EXCLUSIVO}
                          </span>
                        )}
                      </span>
                      {item.exclusivo && (
                        <span className="font-medium">{TEXTO_PRIORITARIO}</span>
                      )}
                      {item.liberado && (
                        <span
                          className="badge badge-warning badge-xs"
                          title="El registro cambió el tipo de transporte y la asignación se liberó: hay que volver a asignarlo."
                        >
                          Transporte liberado
                        </span>
                      )}
                      <span>
                        {item.horario} · {item.tipo}
                      </span>
                      {item.funcionarios.length > 0 && (
                        <span className="text-base-content/70">
                          {item.funcionarios.join(", ")}
                        </span>
                      )}
                      <span className="text-base-content/60">{item.departamento}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default PanelPorCubrir;
