/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Vehículos de hoy
 * Archivo: ModalVehiculosDelDia.tsx
 * Responsabilidad: El modal «¿Qué vehículo lleva cada conductor?» del paso 1: a la izquierda los
 *                  conductores con turno y su vehículo; a la derecha el estado de la flota con
 *                  Disponible / Taller.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * POR CONDUCTOR, CON ROTACIÓN (2026-12-03, plan `transporte-backend/docs/PLAN-vehiculos-hoy-rotacion.md`,
 * prototipo `Prototipo_Vehiculos_Hoy_Final.html`; reemplaza el modal por vehículo del 2026-11-26 y el
 * select de conductor del 2026-12-02):
 *   · Cada conductor con turno lleva un vehículo: el habitual si está disponible; si no, el disponible
 *     menos usado de la semana (`asignacionInicial`, «Proponer rotación»). Debajo del selector, «Su
 *     vehículo habitual», «Rotación · su habitual X está en taller» o «Sin vehículo: elija uno».
 *   · `SelectorVehiculo` (no `<select>` nativo): en taller o ya asignado a otro, apagado con el motivo.
 *   · Los vehículos sin conductor NO son error: no salen y quedan en su garaje. «Confirmar · N salen»
 *     solo se apaga si algún conductor queda sin vehículo.
 *   · TALLER ÚNICO: el periodo de Flota llega en Taller y bloqueado («Registrado en Flota»). «Taller»
 *     abre el MISMO cajón «Programar mantenimiento» de Flota (`DrawerMantenimiento`, 2026-12-03,
 *     decisión A) encima del modal, con la jornada en Desde y Hasta; mientras está abierto, «Taller»
 *     queda pendiente. Sobre una placa ya en taller, el cajón muestra la parada que cubre la jornada.
 *     «Disponible» pasa la parada a LISTO (lo hace la página, con confirmación).
 */

import { useState, type FC } from "react";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import Modal from "../../ui/Modal.tsx";
import ModalButton from "../../ui/ModalButton.tsx";
import SegmentedControl from "../../ui/SegmentedControl.tsx";
import DrawerMantenimiento, { type ParadaProgramada } from "../../flota/DrawerMantenimiento.tsx";
import SelectorVehiculo from "./SelectorVehiculo.tsx";
import type { ConductorJornada, VehiculoDelDia } from "../../../interfaces/JornadaDaf.ts";
import { NOMBRE_SECTOR } from "../../../utils/flota.util.ts";
import { nombrePropio } from "../../../utils/texto.util.ts";
import {
  conductoresSinVehiculo,
  contadoresFlota,
  conVehiculo,
  estadoEnFlota,
  habitualDe,
  notaDelSelector,
  opcionesDeVehiculo,
  proponerRotacion,
  quienLleva,
  textoTurno,
  type AsignacionDelDia,
} from "../../../utils/planificarDia.util.ts";

type ModalVehiculosDelDiaProps = {
  /** `AAAA-MM-DD`. */
  fecha: string;
  lista: readonly VehiculoDelDia[];
  /** Los conductores que pueden conducir ese día: con turno y sin ausencia. */
  conductores: readonly ConductorJornada[];
  asignacion: AsignacionDelDia;
  onAsignacion: (siguiente: AsignacionDelDia) => void;
  /** Por qué no se puede cambiar el taller (sin permiso); `null` = se puede. */
  motivoSinTaller: string | null;
  /** Programada la parada desde «Taller»: la página reasigna al conductor y relee el resumen. */
  onProgramado: (vehiculo: VehiculoDelDia, parada: ParadaProgramada) => Promise<void>;
  /** Otro cambio en el cajón (marcar lista, eliminar): la página relee el resumen. */
  onCambioEnFlota: () => void;
  /** «Disponible»: pasa la parada a LISTO (pide confirmación). */
  onDisponible: (vehiculo: VehiculoDelDia) => Promise<void>;
  /** Por qué no se puede confirmar: la jornada aún no tiene cuadro abierto; `null` = lo tiene. */
  motivoSinCuadro: string | null;
  /** Lo que vuelve con «Restablecer». */
  restablecido: AsignacionDelDia;
  guardando: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
};

const ddmmaaaa = (fecha: string) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}/${fecha.slice(0, 4)}`;

const CLASE_NOTA = { habitual: "text-exito-texto", rotacion: "text-info-texto", sin: "text-aviso-texto" } as const;

const nombreSector = (sector: string | null | undefined): string | null =>
  sector ? (NOMBRE_SECTOR[sector as keyof typeof NOMBRE_SECTOR] ?? sector) : null;

/** Una fila de «Estado de la flota», con su propio ancla para el popover de taller. */
const FilaFlota: FC<{
  vehiculo: VehiculoDelDia;
  conductor: string | null;
  fecha: string;
  motivoSinTaller: string | null;
  onProgramado: ModalVehiculosDelDiaProps["onProgramado"];
  onCambioEnFlota: ModalVehiculosDelDiaProps["onCambioEnFlota"];
  onDisponible: ModalVehiculosDelDiaProps["onDisponible"];
}> = ({ vehiculo, conductor, fecha, motivoSinTaller, onProgramado, onCambioEnFlota, onDisponible }) => {
  const [pidiendo, setPidiendo] = useState(false);
  const estado = estadoEnFlota(vehiculo, conductor);
  const enTaller = estado.tipo === "taller";
  const motivoDisponible = enTaller && !vehiculo.parada ? "El taller se cambia en Flota › Vehículos." : null;

  return (
    <li className="flex items-center gap-3 py-2" data-vehiculo={vehiculo.id} data-estado-flota={estado.tipo}>
      <span className="app-id w-20 shrink-0">{vehiculo.placa}</span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-13">
        <span
          className={
            estado.tipo === "sale" ? "text-exito-texto" : estado.tipo === "taller" ? "text-aviso-texto" : "text-ayuda"
          }
        >
          {estado.texto}
        </span>
        {enTaller && (
          <Badge variante="ghost" data-registrado-flota>
            Registrado en Flota
          </Badge>
        )}
      </span>
      <div className="shrink-0">
        <SegmentedControl
          id={`taller-${vehiculo.id}`}
          etiqueta={`Estado de ${vehiculo.placa}`}
          etiquetaOculta
          opciones={[
            { valor: "disponible", nombre: "Disponible", motivoDeshabilitado: enTaller ? (motivoSinTaller ?? motivoDisponible) : null },
            { valor: "taller", nombre: "Taller", motivoDeshabilitado: motivoSinTaller },
          ]}
          valor={enTaller || pidiendo ? "taller" : "disponible"}
          pendiente={pidiendo && !enTaller}
          onCambiar={(valor) => {
            // «Taller» abre el cajón; si ya está en taller, para ver (o marcar lista) su parada.
            if (valor === "taller") setPidiendo(true);
            if (valor === "disponible" && enTaller) void onDisponible(vehiculo);
            // Con el cajón abierto, «Disponible» lo cancela: el vehículo sigue disponible.
            if (valor === "disponible" && !enTaller) setPidiendo(false);
          }}
        />
      </div>
      {pidiendo && (
        <DrawerMantenimiento
          vehiculo={vehiculo}
          desdeInicial={fecha}
          kicker="Planificar el día · Vehículos de hoy"
          fechaJornada={fecha}
          sobreModal
          onProgramado={(parada) => void onProgramado(vehiculo, parada)}
          onCambio={onCambioEnFlota}
          onCerrar={() => setPidiendo(false)}
        />
      )}
    </li>
  );
};

const ModalVehiculosDelDia: FC<ModalVehiculosDelDiaProps> = ({
  fecha,
  lista,
  conductores,
  asignacion,
  onAsignacion,
  motivoSinTaller,
  onProgramado,
  onCambioEnFlota,
  onDisponible,
  motivoSinCuadro,
  restablecido,
  guardando,
  onConfirmar,
  onCerrar,
}) => {
  const nombreDe = new Map(conductores.map((c) => [c.id, c.nombre]));
  const lleva = quienLleva(asignacion);
  const cuenta = contadoresFlota(lista, asignacion);
  const sinVehiculo = conductoresSinVehiculo(conductores, asignacion);
  const vehiculoDe = new Map(lista.map((v) => [v.id, v]));

  const textoConfirmar = guardando
    ? "Guardando…"
    : `Confirmar · ${cuenta.salen} ${cuenta.salen === 1 ? "sale" : "salen"}`;
  const motivoConfirmar =
    motivoSinCuadro ??
    (sinVehiculo.length > 0
      ? `${sinVehiculo.length} ${sinVehiculo.length === 1 ? "conductor queda" : "conductores quedan"} sin vehículo: elija uno disponible.`
      : null);

  return (
    <Modal
      abierto
      ancho="extenso"
      kicker={`VEHÍCULOS DE HOY · ${ddmmaaaa(fecha)}`}
      titulo="¿Qué vehículo lleva cada conductor?"
      onCerrar={onCerrar}
      bloqueado={guardando}
      notaPie={
        <Button variante="ghost" tamano="sm" onClick={() => onAsignacion(restablecido)}>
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
        <ul className="flex flex-wrap items-center gap-1.5" aria-label="Resumen de la flota" data-contadores>
          <li>
            <Badge variante="success" data-contador="salen">
              Salen {cuenta.salen}
            </Badge>
          </li>
          <li>
            <Badge variante="ghost" data-contador="garaje">
              Quedan en garaje {cuenta.garaje}
            </Badge>
          </li>
          <li>
            <Badge variante={cuenta.taller > 0 ? "warning" : "ghost"} data-contador="taller">
              En taller {cuenta.taller}
            </Badge>
          </li>
          <li>
            <Badge variante="info" data-contador="conductores">
              {conductores.length} {conductores.length === 1 ? "conductor con turno" : "conductores con turno"}
            </Badge>
          </li>
        </ul>
        <Button
          variante="soft"
          tamano="sm"
          icono="optimizar"
          className="ml-auto"
          motivoDeshabilitado={conductores.length === 0 ? "No hay conductores con turno ese día." : null}
          onClick={() => onAsignacion(proponerRotacion(conductores, lista))}
        >
          Proponer rotación
        </Button>
      </div>

      {motivoSinCuadro && (
        <p className="text-sm text-ayuda" data-aviso-sin-cuadro>
          {motivoSinCuadro}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="titulo-conductores-hoy" data-columna-conductores>
          <h3 id="titulo-conductores-hoy" className="font-semibold text-app-strong">
            Conductores con turno hoy ({conductores.length})
          </h3>
          {conductores.length === 0 ? (
            <p className="mt-2 text-13 text-ayuda">Nadie tiene turno ese día: publique los turnos del mes.</p>
          ) : (
            <ul className="divide-y divide-base-300">
              {conductores.map((conductor) => {
                const nombre = nombrePropio(conductor.nombre);
                const vehiculoId = asignacion.get(conductor.id) ?? null;
                const elegido = vehiculoId !== null ? vehiculoDe.get(vehiculoId) : undefined;
                const nota = notaDelSelector(conductor, vehiculoId, lista);
                const habitual = habitualDe(conductor, lista);
                const sector = nombreSector(conductor.sector);
                return (
                  <li
                    key={conductor.id}
                    className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_14rem]"
                    data-conductor={conductor.id}
                  >
                    <div className="flex min-w-0 flex-col">
                      <b className="text-app-strong">{nombre}</b>
                      <span className="text-xs text-ayuda">
                        {textoTurno(conductor.turno)}
                        {sector ? ` · vive en ${sector}` : ""}
                      </span>
                      <span className="text-xs text-ayuda">
                        Habitual:{" "}
                        {habitual ? (
                          <>
                            <span className="app-id">{habitual.placa}</span>
                            {habitual.enTaller && (
                              <Badge variante="warning" className="ml-1">
                                En taller
                              </Badge>
                            )}
                          </>
                        ) : (
                          "sin vehículo fijo"
                        )}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <SelectorVehiculo
                        conductor={nombre}
                        elegido={elegido ? { placa: elegido.placa, garaje: elegido.garaje ?? null } : null}
                        tono={nota.tipo}
                        opciones={(busqueda) => opcionesDeVehiculo(conductor, lista, asignacion, nombreDe, busqueda)}
                        onElegir={(id) => onAsignacion(conVehiculo(asignacion, conductor.id, id))}
                      />
                      <small className={`text-xs ${CLASE_NOTA[nota.tipo]}`} data-nota-selector={nota.tipo}>
                        {nota.texto}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="titulo-estado-flota" data-columna-flota>
          <h3 id="titulo-estado-flota" className="font-semibold text-app-strong">
            Estado de la flota
          </h3>
          <p className="text-xs text-ayuda">Marque los que están en taller: se guarda en Flota.</p>
          <ul className="divide-y divide-base-300">
            {lista.map((vehiculo) => {
              const conductorId = lleva.get(vehiculo.id);
              return (
                <FilaFlota
                  key={vehiculo.id}
                  vehiculo={vehiculo}
                  conductor={conductorId !== undefined ? (nombreDe.get(conductorId) ?? null) : null}
                  fecha={fecha}
                  motivoSinTaller={motivoSinTaller}
                  onProgramado={onProgramado}
                  onCambioEnFlota={onCambioEnFlota}
                  onDisponible={onDisponible}
                />
              );
            })}
          </ul>
        </section>
      </div>
      <p className="text-xs text-ayuda">
        Solo aparecen los conductores con turno el {ddmmaaaa(fecha).slice(0, 5)}. Los vehículos sin conductor no
        salen y quedan en su garaje.
      </p>
    </Modal>
  );
};

export default ModalVehiculosDelDia;
