/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Vehículos de hoy
 * Archivo: ModalVehiculosDelDia.tsx
 * Responsabilidad: El modal «¿Qué vehículos salen y quién los conduce?» del paso 1: el estado de cada
 *                  vehículo, su conductor del día, la asignación automática y los contadores.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Plan `transporte-backend/docs/PLAN-planificar-paso1-modal-y-turnos-descansos.md` (A.4). Solo edita el
 * BORRADOR de la página: al cerrar queda como está y solo «Confirmar» lo guarda (paradas primero y
 * después el `PUT`, como antes). «Taller» exige `flota:mantenimiento`; la parada de varios días de
 * Flota queda fija con su motivo.
 *
 * CONDUCTOR DEL DÍA (2026-12-02, plan `PLAN-vehiculos-hoy-conductor.md`, prototipo
 * `Prototipo_Vehiculos_Hoy_Conductor.html`; reemplaza los filtros y la selección masiva):
 *   · Columnas Placa y tipo · Conductor habitual · Conductor de hoy · Sale hoy.
 *   · «Conductor de hoy» ofrece solo los conductores con turno ese día (`conductoresConTurno`); el
 *     habitual con turno llega elegido, con borde de éxito y «Sugerido: conductor habitual».
 *   · Un conductor, un vehículo: en los demás va apagado con «· en PMA-XXXX».
 *   · «No sale» o «Taller» sueltan al conductor y apagan el selector.
 *   · Un vehículo que sale sin conductor va en aviso y «Confirmar» queda apagado hasta resolverlo.
 *   · «Asignar automáticamente» (`asignarAutomaticamente`) y «Marcar los sin conductor como «No sale»».
 */

import { useState, type FC } from "react";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Input from "../../ui/Input.tsx";
import Modal from "../../ui/Modal.tsx";
import ModalButton from "../../ui/ModalButton.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import Select from "../../ui/Select.tsx";
import { TableShell } from "../../ui/Table.tsx";
import type { ConductorJornada, VehiculoDelDia } from "../../../interfaces/JornadaDaf.ts";
import { MOTIVOS_PARADA } from "../../../utils/flota.util.ts";
import { toast } from "../../../utils/mensaje.ts";
import { nombrePropio } from "../../../utils/texto.util.ts";
import {
  asignarAutomaticamente,
  conConductor,
  conEstado,
  estadoEnBorrador,
  placaDeConductor,
  resumenVehiculos,
  sinConductorQueSalen,
  tipoDeVehiculo,
  vehiculosVisibles,
  type BorradorVehiculos,
  type EstadoChipVehiculo,
} from "../../../utils/planificarDia.util.ts";

type ModalVehiculosDelDiaProps = {
  /** `AAAA-MM-DD`. */
  fecha: string;
  lista: readonly VehiculoDelDia[];
  /** Los conductores que pueden conducir ese día: con turno y sin ausencia. */
  conductores: readonly ConductorJornada[];
  borrador: BorradorVehiculos;
  onBorrador: (siguiente: BorradorVehiculos) => void;
  /** Por qué no se puede marcar «Taller» (sin permiso); `null` = se puede. */
  motivoSinTaller: string | null;
  /** Por qué un vehículo en taller no sale de él desde aquí; `null` = sí puede. */
  motivoFijo: (vehiculo: VehiculoDelDia) => string | null;
  /** Lo que vuelve con «Restablecer». */
  restablecido: BorradorVehiculos;
  guardando: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
};

const OPCIONES: { estado: EstadoChipVehiculo; texto: string }[] = [
  { estado: "sale", texto: "✓ Sale" },
  { estado: "no-sale", texto: "✕ No sale" },
  { estado: "taller", texto: "🔧 Taller" },
];

const ddmmaaaa = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

const esEstado = (valor: string): valor is EstadoChipVehiculo => OPCIONES.some((o) => o.estado === valor);

const ModalVehiculosDelDia: FC<ModalVehiculosDelDiaProps> = ({
  fecha,
  lista,
  conductores,
  borrador,
  onBorrador,
  motivoSinTaller,
  motivoFijo,
  restablecido,
  guardando,
  onConfirmar,
  onCerrar,
}) => {
  const [busqueda, setBusqueda] = useState("");

  const nombreDe = new Map(conductores.map((c) => [c.id, c.nombre]));
  const cuenta = resumenVehiculos(lista, borrador);
  const visibles = vehiculosVisibles(lista, borrador, "todos", busqueda, nombreDe);
  const sinConductor = sinConductorQueSalen(lista, borrador);
  const enVehiculo = placaDeConductor(lista, borrador);
  const libres = conductores.filter((c) => !enVehiculo.has(c.id)).length;

  /** ¿Se puede poner este estado? `null` = sí; si no, el motivo en palabras. */
  const motivoDe = (vehiculo: VehiculoDelDia, estado: EstadoChipVehiculo): string | null => {
    const actual = estadoEnBorrador(vehiculo, borrador);
    if (estado === actual) return null;
    if (estado === "taller") return vehiculo.enTaller ? null : motivoSinTaller;
    return vehiculo.enTaller && !borrador.taller.has(vehiculo.id) && actual === "taller" ? motivoFijo(vehiculo) : null;
  };

  const asignar = () => {
    const resultado = asignarAutomaticamente(lista, borrador, conductores);
    onBorrador(resultado.borrador);
    const texto =
      resultado.sinConductor > 0
        ? `${resultado.sinConductor} ${resultado.sinConductor === 1 ? "vehículo sigue" : "vehículos siguen"} sin conductor`
        : undefined;
    toast.exito(
      `${resultado.asignados} ${resultado.asignados === 1 ? "conductor asignado" : "conductores asignados"}`,
      texto ? { texto } : undefined,
    );
  };

  const marcarNoSale = () =>
    onBorrador(sinConductor.reduce((acumulado, vehiculo) => conEstado(acumulado, vehiculo, "no-sale"), borrador));

  const salen = borrador.salen.size;
  const textoConfirmar = guardando ? "Guardando…" : `Confirmar · ${salen} ${salen === 1 ? "sale" : "salen"}`;
  const motivoConfirmar =
    sinConductor.length > 0
      ? `${sinConductor.length} ${sinConductor.length === 1 ? "vehículo sale" : "vehículos salen"} sin conductor: elija conductor o márquelo «No sale».`
      : null;

  return (
    <Modal
      abierto
      ancho="amplio"
      kicker={`VEHÍCULOS DE HOY · ${ddmmaaaa(fecha)}`}
      titulo="¿Qué vehículos salen y quién los conduce?"
      onCerrar={onCerrar}
      bloqueado={guardando}
      notaPie={
        <Button variante="ghost" tamano="sm" onClick={() => onBorrador(restablecido)}>
          Restablecer
        </Button>
      }
      pie={
        <>
          <ModalButton accion="cancelar" onClick={onCerrar} motivoDeshabilitado={guardando ? "Guardando…" : null}>
            Cerrar
          </ModalButton>
          <ModalButton accion="guardar" cargando={guardando} motivoDeshabilitado={motivoConfirmar} onClick={onConfirmar}>
            {textoConfirmar}
          </ModalButton>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Resumen de vehículos" data-contadores>
          <li>
            <Badge variante="success" data-contador="con-conductor">
              Salen con conductor {cuenta.conConductor}
            </Badge>
          </li>
          <li>
            <Badge variante={sinConductor.length > 0 ? "warning" : "ghost"} data-contador="falta-conductor">
              Falta conductor {sinConductor.length}
            </Badge>
          </li>
          <li>
            <Badge variante="ghost" data-contador="no-salen">
              No salen / taller {cuenta["no-sale"] + cuenta.taller}
            </Badge>
          </li>
          <li>
            <Badge variante="info" data-contador="libres">
              {libres} {libres === 1 ? "conductor libre" : "conductores libres"} de {conductores.length}
            </Badge>
          </li>
        </ul>
        <Input
          type="search"
          compacto
          className="ml-auto max-w-xs"
          aria-label="Buscar por placa o conductor"
          placeholder="Buscar placa o conductor…"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2" data-acciones-vehiculos>
        <Button
          variante="soft"
          tamano="sm"
          icono="optimizar"
          motivoDeshabilitado={sinConductor.length === 0 ? "Todos los vehículos que salen ya tienen conductor." : null}
          onClick={asignar}
        >
          Asignar automáticamente
        </Button>
        <Button
          variante="ghost"
          tamano="sm"
          motivoDeshabilitado={sinConductor.length === 0 ? "No hay vehículos que salgan sin conductor." : null}
          onClick={marcarNoSale}
        >
          Marcar los sin conductor como «No sale»
        </Button>
      </div>

      <div data-tabla-vehiculos>
        <TableShell etiqueta="Vehículos de hoy" acotada>
          <thead>
            <tr>
              <th>Placa y tipo</th>
              <th>Conductor habitual</th>
              <th>Conductor de hoy</th>
              <th className="text-right">Sale hoy</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <EmptyState icono="flota" titulo="Ningún vehículo con esa búsqueda." />
                </td>
              </tr>
            )}
            {visibles.map((vehiculo) => {
              const estado = estadoEnBorrador(vehiculo, borrador);
              const nuevaParada = borrador.taller.get(vehiculo.id);
              const elegido = borrador.conductores.get(vehiculo.id);
              const habitual = vehiculo.conductorHabitual?.id;
              const sale = estado === "sale";
              const falta = sale && elegido === undefined;
              const sugerido = sale && elegido !== undefined && elegido === habitual;
              return (
                <tr
                  key={vehiculo.id}
                  data-vehiculo={vehiculo.id}
                  data-estado={estado}
                  className={estado === "taller" ? "bg-aviso-fondo" : undefined}
                >
                  <td>
                    <div className="flex flex-col">
                      <span className={`app-id ${estado === "no-sale" ? "text-app-disabled line-through" : ""}`}>
                        {vehiculo.placa}
                      </span>
                      <span className="text-xs text-ayuda">{tipoDeVehiculo(vehiculo)}</span>
                      {nuevaParada !== undefined && (
                        <Select
                          compacto
                          className="mt-1 max-w-xs"
                          aria-label={`Motivo de la parada de ${vehiculo.placa}`}
                          value={nuevaParada}
                          onChange={(evento) => onBorrador(conEstado(borrador, vehiculo, "taller", evento.target.value))}
                        >
                          {MOTIVOS_PARADA.map((motivo) => (
                            <option key={motivo} value={motivo}>
                              {motivo}
                            </option>
                          ))}
                        </Select>
                      )}
                    </div>
                  </td>
                  <td>
                    {vehiculo.conductorHabitual ? (
                      <span title={vehiculo.conductorHabitual.nombre}>{nombrePropio(vehiculo.conductorHabitual.nombre)}</span>
                    ) : (
                      <span className="text-app-muted">Sin habitual</span>
                    )}
                  </td>
                  <td>
                    <Select
                      compacto
                      aria-label={`Conductor de hoy de ${vehiculo.placa}`}
                      className={falta ? "select-warning" : sugerido ? "select-success" : undefined}
                      disabled={!sale}
                      value={elegido ?? ""}
                      onChange={(evento) =>
                        onBorrador(
                          conConductor(borrador, vehiculo.id, evento.target.value === "" ? null : Number(evento.target.value)),
                        )
                      }
                    >
                      <option value="">— Elegir conductor —</option>
                      {conductores.map((conductor) => {
                        const placa = enVehiculo.get(conductor.id);
                        const enOtro = placa !== undefined && conductor.id !== elegido;
                        return (
                          <option key={conductor.id} value={conductor.id} disabled={enOtro}>
                            {nombrePropio(conductor.nombre)}
                            {conductor.id === habitual ? " · habitual" : ""}
                            {enOtro ? ` · en ${placa}` : ""}
                          </option>
                        );
                      })}
                    </Select>
                    {falta && (
                      <span className="mt-1 block text-xs text-aviso-texto" data-falta-conductor>
                        Elija conductor o márquelo «No sale»
                      </span>
                    )}
                    {sugerido && (
                      <span className="mt-1 block text-xs text-exito-texto" data-sugerido>
                        Sugerido: conductor habitual
                      </span>
                    )}
                  </td>
                  <td className="text-right">
                    <div className="inline-flex">
                      <SegmentedControl
                        id={`estado-vehiculo-${vehiculo.id}`}
                        etiqueta={`Estado de ${vehiculo.placa}`}
                        etiquetaOculta
                        opciones={OPCIONES.map((opcion) => ({
                          valor: opcion.estado,
                          nombre: opcion.texto,
                          motivoDeshabilitado: motivoDe(vehiculo, opcion.estado),
                        }))}
                        valor={estado}
                        onCambiar={(valor) => {
                          if (!esEstado(valor) || valor === estado) return;
                          onBorrador(conEstado(borrador, vehiculo, valor, MOTIVOS_PARADA[0]));
                        }}
                      />
                    </div>
                    {estado === "taller" && motivoFijo(vehiculo) && !nuevaParada && (
                      <p className="mt-1 text-xs text-ayuda">{motivoFijo(vehiculo)}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      </div>
      <p className="text-xs text-ayuda">
        Solo aparecen los conductores con turno el {ddmmaaaa(fecha).slice(0, 5)}. Un vehículo que sale necesita
        conductor; si no hay, márquelo «No sale».
      </p>
    </Modal>
  );
};

export default ModalVehiculosDelDia;
