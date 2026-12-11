/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día · Vehículos de hoy
 * Archivo: SelectorVehiculo.tsx
 * Responsabilidad: El selector de vehículo de un conductor en «Vehículos de hoy»: un botón con la
 *                  placa y el garaje que abre un popover de 380 px con buscador y la lista ordenada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-03
 *
 * Plan `transporte-backend/docs/PLAN-vehiculos-hoy-rotacion.md` (punto 3). No es un `<select>` nativo:
 * cada opción dice la placa (monoespaciada), el garaje y «usado N veces esta semana»; las que no se
 * pueden elegir (en taller o ya asignadas a otro conductor) van apagadas con el motivo, y el habitual
 * lleva su distintivo. Escape y el clic afuera cierran. Las opciones las arma `opcionesDeVehiculo`.
 */

import { useRef, useState, type FC, type KeyboardEvent } from "react";
import Badge from "../../ui/Badge.tsx";
import Input from "../../ui/Input.tsx";
import Popover from "../../ui/Popover.tsx";
import type { OpcionVehiculo } from "../../../utils/planificarDia.util.ts";
import { textoUsoSemana } from "../../../utils/planificarDia.util.ts";

type SelectorVehiculoProps = {
  /** El nombre del conductor, para los nombres accesibles. */
  conductor: string;
  /** Las opciones ya ordenadas, sin filtrar (el buscador filtra aquí). */
  opciones: (busqueda: string) => OpcionVehiculo[];
  /** Placa y garaje del elegido, o `null` sin vehículo. */
  elegido: { placa: string; garaje: string | null } | null;
  /** Tono del botón: el habitual en éxito, sin vehículo en aviso. */
  tono: "habitual" | "rotacion" | "sin";
  onElegir: (vehiculoId: number) => void;
};

const CLASE_TONO: Record<SelectorVehiculoProps["tono"], string> = {
  habitual: "border-exito-borde",
  rotacion: "border-base-300",
  sin: "border-aviso-borde bg-aviso-fondo",
};

const SelectorVehiculo: FC<SelectorVehiculoProps> = ({ conductor, opciones, elegido, tono, onElegir }) => {
  const boton = useRef<HTMLButtonElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");

  const cerrar = () => {
    setAbierto(false);
    setBusqueda("");
  };

  // Escape cierra solo el popover: sin detenerlo, el modal de abajo también se cerraría.
  const alPulsar = (evento: KeyboardEvent) => {
    if (evento.key !== "Escape") return;
    evento.stopPropagation();
    cerrar();
    boton.current?.focus();
  };

  const lista = abierto ? opciones(busqueda) : [];

  return (
    <>
      <button
        ref={boton}
        type="button"
        className={`flex h-ctl-md w-full min-w-0 items-center gap-2 rounded-field border bg-base-100 px-3 text-left ${CLASE_TONO[tono]}`}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-label={`Vehículo de ${conductor}: ${elegido ? elegido.placa : "sin vehículo"}`}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        data-selector-vehiculo
      >
        {elegido ? (
          <>
            <span className="app-id">{elegido.placa}</span>
            <span className="break-words text-xs text-ayuda">{elegido.garaje ?? ""}</span>
          </>
        ) : (
          <span className="text-13 text-aviso-texto">Elegir vehículo</span>
        )}
        <span className="ml-auto text-app-muted" aria-hidden="true">
          ▾
        </span>
      </button>
      <Popover
        ancla={boton}
        abierto={abierto}
        onCerrar={cerrar}
        titulo={`Vehículo de ${conductor}`}
        kicker="ELEGIR VEHÍCULO"
        selector
        seguir
      >
        <div className="flex flex-col gap-2" onKeyDown={alPulsar}>
          <Input
            type="search"
            compacto
            aria-label="Buscar placa"
            placeholder="Buscar placa…"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
          <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto" role="listbox" aria-label={`Vehículos para ${conductor}`}>
            {lista.length === 0 && <li className="p-2 text-13 text-ayuda">Ninguna placa con ese texto.</li>}
            {lista.map((opcion) => (
              <li key={opcion.vehiculo.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={opcion.elegido}
                  aria-disabled={opcion.motivo !== null}
                  title={opcion.motivo ?? undefined}
                  className={`flex w-full items-center gap-2 rounded-field px-2 py-1.5 text-left ${
                    opcion.motivo ? "cursor-not-allowed text-app-disabled" : "hover:bg-base-200"
                  } ${opcion.elegido ? "bg-base-200" : ""}`}
                  onClick={() => {
                    if (opcion.motivo) return;
                    onElegir(opcion.vehiculo.id);
                    cerrar();
                    boton.current?.focus();
                  }}
                  data-opcion-vehiculo={opcion.vehiculo.placa}
                >
                  <span className="app-id">{opcion.vehiculo.placa}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words text-xs">
                      {opcion.motivo ??
                        `${opcion.vehiculo.garaje ?? "Sin garaje"} · ${textoUsoSemana(opcion.vehiculo.usoSemana)}`}
                    </span>
                  </span>
                  {opcion.habitual && <Badge variante="success">Habitual</Badge>}
                  {opcion.elegido && (
                    <span className="text-primary" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Popover>
    </>
  );
};

export default SelectorVehiculo;
