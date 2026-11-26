/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: TablaVehiculos.tsx
 * Responsabilidad: La vista «Lista» de la pestaña «Vehículos» de «Flota y garajes»: placa,
 *                  vehículo, asientos, kilometraje, matrícula y SOAT, conductor habitual, «Hoy» y
 *                  acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * PROTOTIPO DE FLOTA (2026-11-24, docs/PLAN-flota-garajes-prototipo.md, V1–V9). Las filas llegan
 * filtradas y paginadas por la página; aquí solo se pintan.
 *   · Sin distintivos repetidos por fila: un vehículo sin fechas o sin conductor habitual dice «—»
 *     en su celda; el banner de la página y los chips naranjas lo resumen.
 *   · «Vehículo»: tipo, marca, modelo y año (`textoVehiculo`); «Falta año» en naranja.
 *   · «Matrícula · SOAT»: «08/2027 · 01/2027» o «—». Vencido o por vencer suma su distintivo con
 *     el texto del servidor (regla 6).
 *   · «Hoy»: UNA columna con Asignado (azul), Disponible (verde), En taller (naranja, motivo en el
 *     tooltip) o De baja, según el selector «Disponibilidad del». Activo / De baja solo en los chips.
 *   · «Revisar» en el kilometraje con el motivo del servidor (`revisionKm`) en el tooltip.
 *   · Acciones con icono: Editar · 🔧 Enviar a taller (apagada sin `flota:mantenimiento`) · Dar de
 *     baja; de baja: Editar · Reactivar.
 *
 * UN VEHÍCULO SIN CONDUCTOR HABITUAL NO SE PROPONE AUTOMÁTICAMENTE al planificar el día; la regla
 * no cambia, solo cómo se señala.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import AccionesFila from "../common/AccionesFila.tsx";
import Insignia from "../common/Insignia.tsx";
import Tooltip from "../common/Tooltip.tsx";
import EstadoRegistroFlota from "./EstadoRegistroFlota.tsx";
import type { DisponibilidadDeVehiculo } from "../../interfaces/Flota.ts";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import {
  conductoresHabitualesDe,
  documentosPorVencer,
  formatoKilometraje,
  mesAnio,
  normalizarPlaca,
  textoDisponibilidad,
  textoDocumentos,
  MOTIVO_NO_ELIMINABLE,
  textoRevisionKm,
  textoVehiculo,
  varianteDocumentos,
} from "../../utils/flota.util.ts";

/** El motivo de «Enviar a taller» apagado, sin el permiso `flota:mantenimiento`. */
export const SIN_PERMISO_MANTENIMIENTO = "No tiene permiso para programar mantenimiento.";

type TablaVehiculosProps = {
  vehiculos: Vehiculo[];
  /** El maestro entero de conductores, para saber quién lleva cada placa. */
  conductores: Conductor[];
  procesando: boolean;
  /** El id de la fila recién guardada (se resalta durante `MS_RESALTADO`). */
  resaltado: number | null;
  mensajeVacio: string;
  /** La disponibilidad de cada vehículo en la fecha elegida; sin dato, la celda dice «—». */
  disponibilidad: ReadonlyMap<number, DisponibilidadDeVehiculo>;
  /** Con `flota:mantenimiento`; sin él, «Enviar a taller» se ve apagado con su motivo. */
  puedeProgramar: boolean;
  onProgramar: (vehiculo: Vehiculo) => void;
  onEditar: (vehiculo: Vehiculo) => void;
  onDarDeBaja: (vehiculo: Vehiculo) => void;
  /** Borrado definitivo (2026-11-25); apagado si el vehículo tiene historial. */
  onEliminar?: (vehiculo: Vehiculo) => void;
  onReactivar: (vehiculo: Vehiculo) => void;
};

const Vacio: FC = () => <span className="text-app-muted">—</span>;

/** «08/2027 · 01/2027», «08/2027 · —» o `null` si no tiene ninguna. */
const fechasDocumentos = (vehiculo: Vehiculo): string | null => {
  const { matriculaVencimiento: matricula, soatVencimiento: soat } = vehiculo;
  if (!matricula && !soat) return null;
  return `${matricula ? mesAnio(matricula) : "—"} · ${soat ? mesAnio(soat) : "—"}`;
};

/** La celda «Hoy»: un distintivo con palabra (regla 6). */
const CeldaHoy: FC<{ vehiculo: Vehiculo; fila: DisponibilidadDeVehiculo | undefined }> = ({
  vehiculo,
  fila,
}) => {
  const texto = textoDisponibilidad(fila, vehiculo.activo);
  if (texto === "—") return <Vacio />;
  // De baja: con cuándo y quién en el tooltip (`textoDeBaja`), como la antigua columna Estado.
  if (texto === "De baja") return <EstadoRegistroFlota enUso={false} textoEnUso="Activo" registro={vehiculo} />;
  if (fila?.disponibilidad === "EN_TALLER") {
    const motivo = fila.enTaller?.motivo ?? "Sin motivo registrado";
    return (
      <Tooltip texto={motivo}>
        <span tabIndex={0} className="inline-flex">
          <Insignia variante="aviso">
            {texto}
            <span className="sr-only">: {motivo}</span>
          </Insignia>
        </span>
      </Tooltip>
    );
  }
  return <Insignia variante={texto === "Asignado" ? "info" : "exito"}>{texto}</Insignia>;
};

const TablaVehiculos: FC<TablaVehiculosProps> = ({
  vehiculos,
  conductores,
  procesando,
  resaltado,
  mensajeVacio,
  disponibilidad,
  puedeProgramar,
  onProgramar,
  onEditar,
  onDarDeBaja,
  onEliminar,
  onReactivar,
}) => {
  if (vehiculos.length === 0) {
    return <p className="px-2 py-6 text-center text-13 text-app-muted">{mensajeVacio}</p>;
  }

  return (
    <div className="app-data-table-shell overflow-x-auto">
      <table className="app-data-table table table-sm table-zebra w-full text-13" aria-label="Vehículos">
        <thead>
          <tr className="app-data-table-header-row text-xs uppercase tracking-[0.16em] text-app-label">
            <th scope="col">Placa</th>
            <th scope="col">Vehículo</th>
            <th scope="col">Asientos</th>
            <th scope="col">Kilometraje</th>
            <th scope="col">Matrícula · SOAT</th>
            <th scope="col">Conductor habitual</th>
            <th scope="col">Hoy</th>
            <th scope="col" className="w-[9.5rem] text-right">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {vehiculos.map((vehiculo) => {
            const habituales = conductoresHabitualesDe(vehiculo.id, conductores);
            const resaltada = vehiculo.id === resaltado;
            const fechas = fechasDocumentos(vehiculo);
            const { texto, faltaAnio } = textoVehiculo(vehiculo);
            const revision = vehiculo.revisionKm ?? null;
            return (
              <tr
                key={vehiculo.id}
                data-resaltado={resaltada || undefined}
                className={`transition-colors hover:bg-primary/5 ${resaltada ? "bg-success/10" : ""}`}
              >
                <td>
                  <span
                    className={`font-mono font-semibold ${vehiculo.activo ? "text-app-strong" : "text-app-muted"}`}
                  >
                    {normalizarPlaca(vehiculo.placa)}
                  </span>
                </td>
                <td>
                  <div className="flex flex-col leading-tight">
                    <span>{texto}</span>
                    {faltaAnio && <span className="text-xs text-aviso-texto">Falta año</span>}
                  </div>
                </td>
                <td>{vehiculo.asientos ?? "—"}</td>
                <td>
                  {vehiculo.kilometraje != null ? (
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      {formatoKilometraje(vehiculo.kilometraje)}
                      {revision && (
                        <Tooltip texto={textoRevisionKm(revision)}>
                          <span tabIndex={0} className="inline-flex">
                            <Insignia variante="aviso">
                              Revisar
                              <span className="sr-only">: {textoRevisionKm(revision)}</span>
                            </Insignia>
                          </span>
                        </Tooltip>
                      )}
                    </span>
                  ) : (
                    <Vacio />
                  )}
                </td>
                <td>
                  {fechas ? (
                    <div className="flex flex-col items-start gap-0.5 leading-tight">
                      <span className="whitespace-nowrap">{fechas}</span>
                      {vehiculo.documentos && documentosPorVencer(vehiculo) && (
                        <Insignia variante={varianteDocumentos(vehiculo.documentos.estado)}>
                          {textoDocumentos(vehiculo.documentos)}
                        </Insignia>
                      )}
                    </div>
                  ) : (
                    <Vacio />
                  )}
                </td>
                <td>
                  {habituales.length > 0 ? (
                    <ul className="flex flex-col">
                      {habituales.map((conductor) => (
                        <li key={conductor.id}>{conductor.nombreCompleto}</li>
                      ))}
                    </ul>
                  ) : (
                    <Vacio />
                  )}
                </td>
                <td>
                  <CeldaHoy vehiculo={vehiculo} fila={disponibilidad.get(vehiculo.id)} />
                </td>
                <td className="whitespace-nowrap text-right">
                  <AccionesFila
                    tonos="flota"
                    nombre={normalizarPlaca(vehiculo.placa)}
                    procesando={procesando}
                    editar={{ onClick: () => onEditar(vehiculo) }}
                    propia={
                      vehiculo.activo
                        ? {
                            texto: "Taller",
                            icono: "mantenimiento",
                            etiqueta: "Enviar a taller",
                            variante: "secundario",
                            motivo: puedeProgramar ? null : SIN_PERMISO_MANTENIMIENTO,
                            onClick: () => onProgramar(vehiculo),
                          }
                        : null
                    }
                    estado={
                      vehiculo.activo
                        ? { tipo: "baja", onClick: () => onDarDeBaja(vehiculo) }
                        : { tipo: "reactivar", onClick: () => onReactivar(vehiculo) }
                    }
                    eliminar={
                      onEliminar
                        ? {
                            onClick: () => onEliminar(vehiculo),
                            motivo: vehiculo.eliminable === false ? MOTIVO_NO_ELIMINABLE : null,
                          }
                        : null
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default TablaVehiculos;
