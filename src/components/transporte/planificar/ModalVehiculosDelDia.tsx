/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Vehículos de hoy
 * Archivo: ModalVehiculosDelDia.tsx
 * Responsabilidad: El modal «¿Qué vehículos salen hoy?» del paso 1: filtros, búsqueda por placa,
 *                  selección y acción masiva, y el estado de cada vehículo en un selector segmentado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Plan `transporte-backend/docs/PLAN-planificar-paso1-modal-y-turnos-descansos.md` (A.4). Reemplaza al
 * menú por vehículo (`MenuEstadoVehiculo`, retirado). Solo edita el BORRADOR de la página: al cerrar
 * queda como está y solo «Confirmar» lo guarda (paradas primero y después el `PUT`, como antes). «Taller»
 * exige `flota:mantenimiento`; la parada de varios días de Flota queda fija con su motivo.
 */

import { useState, type FC } from "react";
import Boton from "../../common/Boton.tsx";
import MarcoModalAprobacion from "../../common/MarcoModalAprobacion.tsx";
import type { VehiculoDelDia } from "../../../interfaces/JornadaDaf.ts";
import { MOTIVOS_PARADA } from "../../../utils/flota.util.ts";
import { nombreCortoDePersona } from "../../../utils/listaPersonal.util.ts";
import {
  FILTROS_VEHICULOS,
  conEstado,
  contarEstados,
  cumpleFiltro,
  estadoEnBorrador,
  sinConductorQueSalen,
  tipoDeVehiculo,
  vehiculosVisibles,
  type BorradorVehiculos,
  type EstadoChipVehiculo,
  type FiltroVehiculos,
} from "../../../utils/planificarDia.util.ts";

type ModalVehiculosDelDiaProps = {
  /** `AAAA-MM-DD`. */
  fecha: string;
  lista: readonly VehiculoDelDia[];
  borrador: BorradorVehiculos;
  onBorrador: (siguiente: BorradorVehiculos) => void;
  /** Por qué no se puede marcar «Taller» (sin permiso); `null` = se puede. */
  motivoSinTaller: string | null;
  /** Por qué un vehículo en taller no sale de él desde aquí; `null` = sí puede. */
  motivoFijo: (vehiculo: VehiculoDelDia) => string | null;
  /** Lo que vuelve a «sale» con «Restablecer todos». */
  restablecido: BorradorVehiculos;
  guardando: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
};

const OPCIONES: { estado: EstadoChipVehiculo; texto: string; marcada: string }[] = [
  { estado: "sale", texto: "✓ Sale", marcada: "border-exito-borde bg-exito-fondo text-exito-texto" },
  { estado: "no-sale", texto: "✕ No sale", marcada: "border-neutro-borde bg-base-300 text-app-strong" },
  { estado: "taller", texto: "🔧 Taller", marcada: "border-aviso-borde bg-aviso-fondo text-aviso-texto" },
];

const CONTADORES: { estado: EstadoChipVehiculo; texto: string; clase: string }[] = [
  { estado: "sale", texto: "Salen", clase: "border-exito-borde bg-exito-fondo text-exito-texto" },
  { estado: "no-sale", texto: "No salen", clase: "border-neutro-borde bg-neutro-fondo text-neutro-texto" },
  { estado: "taller", texto: "En taller", clase: "border-aviso-borde bg-aviso-fondo text-aviso-texto" },
];

const ddmmaaaa = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

const ModalVehiculosDelDia: FC<ModalVehiculosDelDiaProps> = ({
  fecha,
  lista,
  borrador,
  onBorrador,
  motivoSinTaller,
  motivoFijo,
  restablecido,
  guardando,
  onConfirmar,
  onCerrar,
}) => {
  const [filtro, setFiltro] = useState<FiltroVehiculos>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState<Set<number>>(() => new Set());

  const cuenta = contarEstados(lista, borrador);
  const visibles = vehiculosVisibles(lista, borrador, filtro, busqueda);
  const sinConductor = sinConductorQueSalen(lista, borrador);
  const todosVisiblesMarcados = visibles.length > 0 && visibles.every((v) => seleccion.has(v.id));

  /** ¿Se puede poner este estado? `null` = sí; si no, el motivo en palabras. */
  const motivoDe = (vehiculo: VehiculoDelDia, estado: EstadoChipVehiculo): string | null => {
    const actual = estadoEnBorrador(vehiculo, borrador);
    if (estado === actual) return null;
    if (estado === "taller") return vehiculo.enTaller ? null : motivoSinTaller;
    return vehiculo.enTaller && !borrador.taller.has(vehiculo.id) && actual === "taller" ? motivoFijo(vehiculo) : null;
  };

  /** Aplica el estado a los que lo admiten; la parada nueva toma el motivo por omisión. */
  const aplicar = (vehiculos: readonly VehiculoDelDia[], estado: EstadoChipVehiculo) =>
    onBorrador(
      vehiculos.reduce(
        (acumulado, vehiculo) =>
          motivoDe(vehiculo, estado) === null && estadoEnBorrador(vehiculo, acumulado) !== estado
            ? conEstado(acumulado, vehiculo, estado, MOTIVOS_PARADA[0])
            : acumulado,
        borrador,
      ),
    );

  const alternarSeleccion = (id: number) =>
    setSeleccion((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  const salen = borrador.salen.size;
  const textoConfirmar = guardando ? "Guardando…" : `Confirmar · ${salen} ${salen === 1 ? "sale" : "salen"}`;

  return (
    <MarcoModalAprobacion
      abierto
      ancho={820}
      icono="🚐"
      antetitulo={`VEHÍCULOS DE HOY · ${ddmmaaaa(fecha)}`}
      titulo="¿Qué vehículos salen hoy?"
      onCerrar={onCerrar}
      bloqueado={guardando}
      nota={
        <Boton
          variante="enlace"
          tamano="sm"
          className="no-underline hover:no-underline"
          onClick={() => onBorrador(restablecido)}
        >
          Restablecer todos
        </Boton>
      }
      acciones={
        <>
          <Boton onClick={onCerrar} motivoDeshabilitado={guardando ? "Guardando…" : null}>
            Cerrar
          </Boton>
          <Boton variante="primario" cargando={guardando} onClick={onConfirmar}>
            {textoConfirmar}
          </Boton>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Resumen de vehículos" data-contadores>
          {CONTADORES.map((contador) => (
            <li
              key={contador.estado}
              data-contador={contador.estado}
              className={`inline-flex h-7 items-center rounded-badge border px-2.5 text-12 font-semibold ${contador.clase}`}
            >
              {contador.texto} {cuenta[contador.estado]}
            </li>
          ))}
        </ul>
        <input
          type="search"
          className="input input-bordered input-sm ml-auto w-56 text-13"
          aria-label="Buscar por placa"
          placeholder="Buscar placa…"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar vehículos">
        {FILTROS_VEHICULOS.map((opcion) => {
          const activo = filtro === opcion.valor;
          const n = lista.filter((v) => cumpleFiltro(v, borrador, opcion.valor)).length;
          return (
            <button
              key={opcion.valor}
              type="button"
              aria-pressed={activo}
              data-filtro={opcion.valor}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-badge border px-2.5 text-12 font-semibold ${
                activo ? "border-secondary bg-secondary text-secondary-content" : "border-base-300 text-app-label hover:bg-base-200"
              }`}
              onClick={() => setFiltro(opcion.valor)}
            >
              {opcion.texto} <span>{n}</span>
            </button>
          );
        })}
      </div>

      <div
        className="flex min-h-9 flex-wrap items-center gap-2 rounded-card border border-base-300 bg-base-200 px-3 py-1.5 text-13"
        data-barra-masiva
      >
        {seleccion.size === 0 ? (
          sinConductor.length > 0 ? (
            <Boton
              variante="enlace"
              tamano="sm"
              className="no-underline hover:no-underline"
              onClick={() => aplicar(sinConductor, "no-sale")}
            >
              {sinConductor.length === 1
                ? "Marcar el 1 sin conductor como «no sale»"
                : `Marcar los ${sinConductor.length} sin conductor como «no sale»`}
            </Boton>
          ) : (
            <span className="text-ayuda">Seleccione vehículos para cambiarlos juntos.</span>
          )
        ) : (
          <>
            <strong className="text-app-strong">
              {seleccion.size} {seleccion.size === 1 ? "seleccionado" : "seleccionados"}
            </strong>
            <span className="text-ayuda">· Marcar como:</span>
            {OPCIONES.map((opcion) => (
              <Boton
                key={opcion.estado}
                tamano="sm"
                motivoDeshabilitado={opcion.estado === "taller" ? motivoSinTaller : null}
                onClick={() => aplicar(lista.filter((v) => seleccion.has(v.id)), opcion.estado)}
              >
                {opcion.estado === "taller" ? "🔧 En taller" : opcion.texto}
              </Boton>
            ))}
            <Boton
              variante="enlace"
              tamano="sm"
              className="ml-auto no-underline hover:no-underline"
              onClick={() => setSeleccion(new Set())}
            >
              Quitar selección
            </Boton>
          </>
        )}
      </div>

      <div className="max-h-[48vh] overflow-y-auto rounded-card border border-base-300" data-tabla-vehiculos>
        <table className="table table-sm w-full text-13">
          <thead className="sticky top-0 z-10 bg-base-100">
            <tr>
              <th className="w-10">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  aria-label="Seleccionar todos los del filtro"
                  checked={todosVisiblesMarcados}
                  disabled={visibles.length === 0}
                  onChange={() =>
                    setSeleccion((actual) => {
                      const siguiente = new Set(actual);
                      for (const vehiculo of visibles) {
                        if (todosVisiblesMarcados) siguiente.delete(vehiculo.id);
                        else siguiente.add(vehiculo.id);
                      }
                      return siguiente;
                    })
                  }
                />
              </th>
              <th>Placa y tipo</th>
              <th>Conductor habitual</th>
              <th className="text-right">Sale hoy</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-ayuda">
                  Ningún vehículo con ese filtro.
                </td>
              </tr>
            )}
            {visibles.map((vehiculo) => {
              const estado = estadoEnBorrador(vehiculo, borrador);
              const nuevaParada = borrador.taller.get(vehiculo.id);
              return (
                <tr
                  key={vehiculo.id}
                  data-vehiculo={vehiculo.id}
                  data-estado={estado}
                  className={estado === "taller" ? "bg-aviso-fondo" : undefined}
                >
                  <td>
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      aria-label={`Seleccionar ${vehiculo.placa}`}
                      checked={seleccion.has(vehiculo.id)}
                      onChange={() => alternarSeleccion(vehiculo.id)}
                    />
                  </td>
                  <td>
                    <div className="flex flex-col">
                      <span
                        className={`font-mono font-semibold ${
                          estado === "no-sale" ? "text-app-disabled line-through" : "text-app-strong"
                        }`}
                      >
                        {vehiculo.placa}
                      </span>
                      <span className="text-12 text-ayuda">{tipoDeVehiculo(vehiculo)}</span>
                      {nuevaParada !== undefined && (
                        <select
                          className="select select-bordered select-xs mt-1 w-48 text-12"
                          aria-label={`Motivo de la parada de ${vehiculo.placa}`}
                          value={nuevaParada}
                          onChange={(evento) => onBorrador(conEstado(borrador, vehiculo, "taller", evento.target.value))}
                        >
                          {MOTIVOS_PARADA.map((motivo) => (
                            <option key={motivo} value={motivo}>
                              {motivo}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </td>
                  <td>
                    {vehiculo.conductorHabitual ? (
                      <span title={vehiculo.conductorHabitual.nombre}>
                        {nombreCortoDePersona(vehiculo.conductorHabitual.nombre)}
                      </span>
                    ) : vehiculo.conConductorHabitual ? (
                      <span>Con conductor habitual</span>
                    ) : (
                      <span className="text-ayuda">— no sale si no se asigna conductor</span>
                    )}
                  </td>
                  <td className="text-right">
                    <div
                      role="radiogroup"
                      aria-label={`Estado de ${vehiculo.placa}`}
                      className="inline-flex overflow-hidden rounded-control border border-base-300"
                    >
                      {OPCIONES.map((opcion) => {
                        const marcada = opcion.estado === estado;
                        const motivo = motivoDe(vehiculo, opcion.estado);
                        return (
                          <button
                            key={opcion.estado}
                            type="button"
                            role="radio"
                            aria-checked={marcada}
                            aria-disabled={motivo ? true : undefined}
                            title={motivo ?? undefined}
                            className={`h-8 border-l border-base-300 px-2.5 text-12 font-semibold first:border-l-0 ${
                              marcada ? opcion.marcada : "bg-base-100 text-app-muted"
                            } ${motivo ? "cursor-not-allowed text-app-disabled" : "cursor-pointer hover:bg-base-200"}`}
                            onClick={() => {
                              if (motivo || marcada) return;
                              onBorrador(conEstado(borrador, vehiculo, opcion.estado, MOTIVOS_PARADA[0]));
                            }}
                          >
                            {opcion.texto}
                          </button>
                        );
                      })}
                    </div>
                    {estado === "taller" && motivoFijo(vehiculo) && !nuevaParada && (
                      <p className="mt-1 text-11 text-ayuda">{motivoFijo(vehiculo)}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </MarcoModalAprobacion>
  );
};

export default ModalVehiculosDelDia;
