/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: TablaGarajes.tsx
 * Responsabilidad: La pestaña «Garajes autorizados»: garaje, dirección, zonal, capacidad, uso
 *                  reciente, estado y acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `PanelUbicaciones` (2026-10-14): sin combo de zonal en la fila ni alta en línea, y
 * una sola baja (D2: «vigente» = activo y autorizado).
 *
 * PROTOTIPO DE FLOTA (2026-11-24, G1–G5):
 *   · «Dirección» y «Capacidad» («X de N hoy»: X = vehículos con destino aquí HOY, del servidor).
 *   · «Uso reciente»: chips «PMA-7895 · hoy» (azul), «· programado mañana» (verde) y «· hace N d»
 *     (gris), del más reciente, como mucho tres y «+N». La ventana (45 días) la aplica el servidor.
 *   · Sin zonal: «⚠ Sin zonal · no se sugerirá» y el botón «Asignar zonal», que abre el cajón con
 *     la zonal enfocada. La regla no cambia: solo los garajes con zonal se sugieren.
 *   · Un nombre que parece de prueba (D6) dice «Parece un registro de prueba» en naranja.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import AccionesFila from "../common/AccionesFila.tsx";
import Boton from "../common/Boton.tsx";
import EstadoRegistroFlota from "./EstadoRegistroFlota.tsx";
import Insignia from "../common/Insignia.tsx";
import type { UbicacionFlota } from "../../interfaces/Transporte.ts";
import {
  esGarajeVigente,
  normalizarPlaca,
  MOTIVO_NO_ELIMINABLE,
  pareceDePrueba,
  textoUsoGaraje,
  USOS_VISIBLES,
} from "../../utils/flota.util.ts";

const AYUDA_SIN_ZONAL = "Al planificar el día solo se sugieren los garajes con zonal.";

type TablaGarajesProps = {
  garajes: UbicacionFlota[];
  /** Hoy en Quito, para «hoy», «programado mañana» y «hace N d». */
  hoy: string;
  procesando: boolean;
  resaltado: number | null;
  mensajeVacio: string;
  onEditar: (garaje: UbicacionFlota) => void;
  /** «Asignar zonal»: el mismo cajón, con el selector de zonal enfocado. */
  onAsignarZonal: (garaje: UbicacionFlota) => void;
  onDarDeBaja: (garaje: UbicacionFlota) => void;
  /** Borrado definitivo (2026-11-25); apagado si el garaje tiene usos registrados. */
  onEliminar?: (garaje: UbicacionFlota) => void;
  onReactivar: (garaje: UbicacionFlota) => void;
};

const Vacio: FC = () => <span className="text-app-muted">—</span>;

/** La familia del chip de uso: hoy azul, programado verde, pasado gris (con palabra, regla 6). */
const varianteUso = (fecha: string, hoy: string) =>
  fecha === hoy ? "info" : fecha > hoy ? "exito" : "neutro";

const TablaGarajes: FC<TablaGarajesProps> = ({
  garajes,
  hoy,
  procesando,
  resaltado,
  mensajeVacio,
  onEditar,
  onAsignarZonal,
  onDarDeBaja,
  onEliminar,
  onReactivar,
}) => {
  if (garajes.length === 0) {
    return <p className="px-2 py-6 text-center text-13 text-app-muted">{mensajeVacio}</p>;
  }

  return (
    <div className="app-data-table-shell overflow-x-auto">
      <table
        className="app-data-table table table-sm table-zebra w-full text-13"
        aria-label="Garajes autorizados"
      >
        <thead>
          <tr className="app-data-table-header-row text-xs uppercase tracking-[0.16em] text-app-label">
            <th scope="col">Garaje</th>
            <th scope="col">Dirección</th>
            <th scope="col">Zonal</th>
            <th scope="col">Capacidad</th>
            <th scope="col">Uso reciente</th>
            <th scope="col">Estado</th>
            <th scope="col" className="w-[7rem] text-right">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody>
          {garajes.map((garaje) => {
            const vigente = esGarajeVigente(garaje);
            const usos = garaje.usos ?? [];
            const resaltada = garaje.id === resaltado;
            return (
              <tr
                key={garaje.id}
                data-resaltado={resaltada || undefined}
                className={`transition-colors hover:bg-primary/5 ${resaltada ? "bg-success/10" : ""}`}
              >
                <td>
                  <div className="flex flex-col leading-tight">
                    <span className={`font-semibold ${vigente ? "text-app-strong" : "text-app-muted"}`}>
                      {garaje.nombre}
                    </span>
                    {pareceDePrueba(garaje.nombre) && (
                      <span className="text-xs text-aviso-texto">Parece un registro de prueba</span>
                    )}
                  </div>
                </td>
                <td>{garaje.direccion?.trim().replace(/,\s*Quito$/i, "") || <Vacio />}</td>
                <td>
                  {garaje.zonal ? (
                    garaje.zonal.nombre
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Insignia variante="aviso" title={AYUDA_SIN_ZONAL}>
                        ⚠ Sin zonal · no se sugerirá
                        <span className="sr-only">: {AYUDA_SIN_ZONAL}</span>
                      </Insignia>
                      {vigente && (
                        <Boton
                          variante="enlace"
                          tamano="sm"
                          onClick={() => onAsignarZonal(garaje)}
                          aria-label={`Asignar zonal a ${garaje.nombre}`}
                        >
                          Asignar zonal
                        </Boton>
                      )}
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  {garaje.capacidad ? `${garaje.ocupadosHoy ?? 0} de ${garaje.capacidad} hoy` : <Vacio />}
                </td>
                <td>
                  {usos.length === 0 ? (
                    <span className="text-app-muted">Sin uso reciente</span>
                  ) : (
                    <ul className="flex flex-wrap gap-1" aria-label={`Uso reciente de ${garaje.nombre}`}>
                      {usos.slice(0, USOS_VISIBLES).map((uso) => (
                        <li key={uso.vehiculoId}>
                          <Insignia variante={varianteUso(uso.ultimaFecha, hoy)}>
                            {`${normalizarPlaca(uso.placa)} · ${textoUsoGaraje(uso.ultimaFecha, hoy)}`}
                          </Insignia>
                        </li>
                      ))}
                      {usos.length > USOS_VISIBLES && (
                        <li>
                          <Insignia
                            variante="neutro"
                            title={usos
                              .slice(USOS_VISIBLES)
                              .map((uso) => `${normalizarPlaca(uso.placa)} · ${textoUsoGaraje(uso.ultimaFecha, hoy)}`)
                              .join(", ")}
                          >
                            +{usos.length - USOS_VISIBLES}
                          </Insignia>
                        </li>
                      )}
                    </ul>
                  )}
                </td>
                <td>
                  <EstadoRegistroFlota enUso={vigente} textoEnUso="Vigente" registro={garaje} />
                </td>
                <td className="whitespace-nowrap text-right">
                  <AccionesFila
                    tonos="flota"
                    nombre={garaje.nombre}
                    procesando={procesando}
                    editar={{ onClick: () => onEditar(garaje) }}
                    estado={
                      vigente
                        ? { tipo: "baja", onClick: () => onDarDeBaja(garaje) }
                        : { tipo: "reactivar", onClick: () => onReactivar(garaje) }
                    }
                    eliminar={
                      onEliminar
                        ? {
                            onClick: () => onEliminar(garaje),
                            motivo: garaje.eliminable === false ? MOTIVO_NO_ELIMINABLE : null,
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

export default TablaGarajes;
