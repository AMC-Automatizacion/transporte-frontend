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
 *
 * DESIGN SYSTEM (2026-11-26): `ui/Modal` amplio (56rem) con el pie de `ModalButton`; filtros y estado
 * de cada vehículo en `SegmentedControl` (botones con `aria-pressed`, el apagado con su motivo en el
 * `title`); la selección en `BulkBar`; la lista en `TableShell` con la cabecera fija.
 */

import { useState, type FC } from "react";
import Badge from "../../ui/Badge.tsx";
import BulkBar from "../../ui/BulkBar.tsx";
import Button from "../../ui/Button.tsx";
import Checkbox from "../../ui/Checkbox.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Input from "../../ui/Input.tsx";
import Modal from "../../ui/Modal.tsx";
import ModalButton from "../../ui/ModalButton.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import Select from "../../ui/Select.tsx";
import { TableShell } from "../../ui/Table.tsx";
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

const OPCIONES: { estado: EstadoChipVehiculo; texto: string }[] = [
  { estado: "sale", texto: "✓ Sale" },
  { estado: "no-sale", texto: "✕ No sale" },
  { estado: "taller", texto: "🔧 Taller" },
];

/** Los contadores del encabezado: una etiqueta de conteo, no un estado (`Badge`). */
const CONTADORES: { estado: EstadoChipVehiculo; texto: string; variante: "success" | "ghost" | "warning" }[] = [
  { estado: "sale", texto: "Salen", variante: "success" },
  { estado: "no-sale", texto: "No salen", variante: "ghost" },
  { estado: "taller", texto: "En taller", variante: "warning" },
];

const ddmmaaaa = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

const esEstado = (valor: string): valor is EstadoChipVehiculo => OPCIONES.some((o) => o.estado === valor);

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
    <Modal
      abierto
      ancho="amplio"
      kicker={`VEHÍCULOS DE HOY · ${ddmmaaaa(fecha)}`}
      titulo="¿Qué vehículos salen hoy?"
      onCerrar={onCerrar}
      bloqueado={guardando}
      notaPie={
        <Button variante="ghost" tamano="sm" onClick={() => onBorrador(restablecido)}>
          Restablecer todos
        </Button>
      }
      pie={
        <>
          <ModalButton accion="cancelar" onClick={onCerrar} motivoDeshabilitado={guardando ? "Guardando…" : null}>
            Cerrar
          </ModalButton>
          <ModalButton accion="guardar" cargando={guardando} onClick={onConfirmar}>
            {textoConfirmar}
          </ModalButton>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Resumen de vehículos" data-contadores>
          {CONTADORES.map((contador) => (
            <li key={contador.estado}>
              <Badge variante={contador.variante} data-contador={contador.estado}>
                {contador.texto} {cuenta[contador.estado]}
              </Badge>
            </li>
          ))}
        </ul>
        <Input
          type="search"
          compacto
          className="ml-auto max-w-xs"
          aria-label="Buscar por placa"
          placeholder="Buscar placa…"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
        />
      </div>

      <SegmentedControl
        id="filtro-vehiculos-del-dia"
        etiqueta="Filtrar vehículos"
        etiquetaOculta
        opciones={FILTROS_VEHICULOS.map((opcion) => ({
          valor: opcion.valor,
          nombre: `${opcion.texto} ${lista.filter((v) => cumpleFiltro(v, borrador, opcion.valor)).length}`,
        }))}
        valor={filtro}
        onCambiar={(valor) => {
          const elegido = FILTROS_VEHICULOS.find((opcion) => opcion.valor === valor);
          if (elegido) setFiltro(elegido.valor);
        }}
      />

      <div data-barra-masiva>
        {seleccion.size === 0 ? (
          sinConductor.length > 0 ? (
            <Button variante="ghost" tamano="sm" onClick={() => aplicar(sinConductor, "no-sale")}>
              {sinConductor.length === 1
                ? "Marcar el 1 sin conductor como «no sale»"
                : `Marcar los ${sinConductor.length} sin conductor como «no sale»`}
            </Button>
          ) : (
            <p className="text-13 text-ayuda">Seleccione vehículos para cambiarlos juntos.</p>
          )
        ) : (
          <BulkBar cantidad={seleccion.size} onQuitarSeleccion={() => setSeleccion(new Set())}>
            {OPCIONES.map((opcion) => (
              <Button
                key={opcion.estado}
                tamano="sm"
                motivoDeshabilitado={opcion.estado === "taller" ? motivoSinTaller : null}
                onClick={() => aplicar(lista.filter((v) => seleccion.has(v.id)), opcion.estado)}
              >
                {opcion.estado === "taller" ? "🔧 En taller" : opcion.texto}
              </Button>
            ))}
          </BulkBar>
        )}
      </div>

      <div data-tabla-vehiculos>
        <TableShell
          etiqueta="Vehículos de hoy"
          acotada
        >
          <thead>
            <tr>
              <th className="w-10">
                <Checkbox
                  aria-label="Seleccionar todos los del filtro"
                  checked={todosVisiblesMarcados}
                  deshabilitado={visibles.length === 0}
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
                <td colSpan={4}>
                  <EmptyState icono="flota" titulo="Ningún vehículo con ese filtro." />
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
                    <Checkbox
                      aria-label={`Seleccionar ${vehiculo.placa}`}
                      checked={seleccion.has(vehiculo.id)}
                      onChange={() => alternarSeleccion(vehiculo.id)}
                    />
                  </td>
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
    </Modal>
  );
};

export default ModalVehiculosDelDia;
