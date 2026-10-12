/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Operación diaria del vehículo (Fase 5)
 * Archivo: DrawerOperacionVehiculo.tsx
 * Responsabilidad: Checklist diario del conductor (Art. 9), lectura de kilometraje y vale de
 *                  combustible de un vehículo en la jornada.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-06
 *
 * Tres registros independientes, cada uno con su botón: que falle uno no borra lo escrito en los
 * otros. Los montos del vale son los dos que existen ($10 y $20); el servidor también los limita.
 * Los mensajes del servidor se muestran tal cual (regla 7): p. ej. un kilometraje menor al último.
 */

import { useState, type FC, type FormEvent } from "react";

import DrawerLateral from "../../common/DrawerLateral.tsx";
import Iconos from "../../common/Iconos.tsx";
import { PlanificacionService } from "../../../services/planificacion.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";

type DrawerOperacionVehiculoProps = {
  fecha: string;
  vehiculoId: number;
  placa: string;
  conductorId: number;
  conductor: string;
  avisoCombustible: boolean;
  onCerrar: () => void;
};

/** Los rubros del checklist diario (Art. 9 del Reglamento de Control de Vehículos). */
const RUBROS_CHECKLIST: { clave: string; nombre: string }[] = [
  { clave: "luces", nombre: "Luces" },
  { clave: "frenos", nombre: "Frenos" },
  { clave: "llantas", nombre: "Llantas" },
  { clave: "niveles", nombre: "Niveles (aceite, agua, líquido de frenos)" },
  { clave: "documentos", nombre: "Documentos (matrícula, SOAT, orden)" },
];

type Estado = { texto: string; error: boolean } | null;

const DrawerOperacionVehiculo: FC<DrawerOperacionVehiculoProps> = ({
  fecha,
  vehiculoId,
  placa,
  conductorId,
  conductor,
  avisoCombustible,
  onCerrar,
}) => {
  const [items, setItems] = useState<Record<string, boolean>>(
    Object.fromEntries(RUBROS_CHECKLIST.map((r) => [r.clave, false])),
  );
  const [observacion, setObservacion] = useState("");
  const [kmSalida, setKmSalida] = useState("");
  const [km, setKm] = useState("");
  const [monto, setMonto] = useState<10 | 20>(10);
  const [numeroVale, setNumeroVale] = useState("");
  const [estados, setEstados] = useState<Record<string, Estado>>({});
  const [enviando, setEnviando] = useState<string | null>(null);

  const ejecutar = async (clave: string, accion: () => Promise<void>, ok: string) => {
    setEnviando(clave);
    setEstados((p) => ({ ...p, [clave]: null }));
    try {
      await accion();
      setEstados((p) => ({ ...p, [clave]: { texto: ok, error: false } }));
    } catch (fallo: unknown) {
      setEstados((p) => ({
        ...p,
        [clave]: { texto: presentarError(fallo).mensaje, error: true },
      }));
    } finally {
      setEnviando(null);
    }
  };

  const enviarChecklist = (e: FormEvent) => {
    e.preventDefault();
    void ejecutar(
      "checklist",
      () =>
        PlanificacionService.registrarChecklist({
          fecha,
          vehiculoId,
          conductorId,
          items,
          ...(observacion.trim() ? { observacion: observacion.trim() } : {}),
          ...(kmSalida !== "" ? { kilometrajeSalida: Number(kmSalida) } : {}),
        }),
      "Checklist registrado.",
    );
  };

  const enviarKm = (e: FormEvent) => {
    e.preventDefault();
    if (km === "") return;
    void ejecutar(
      "km",
      () =>
        PlanificacionService.registrarKilometraje({
          fecha,
          vehiculoId,
          conductorId,
          kilometraje: Number(km),
        }),
      "Kilometraje registrado.",
    );
  };

  const enviarVale = (e: FormEvent) => {
    e.preventDefault();
    void ejecutar(
      "vale",
      () =>
        PlanificacionService.registrarVale({
          fecha,
          conductorId,
          vehiculoId,
          monto,
          ...(numeroVale.trim() ? { numero: numeroVale.trim() } : {}),
        }),
      `Vale de $${monto} registrado.`,
    );
  };

  const mensaje = (clave: string) => {
    const estado = estados[clave];
    if (!estado) return null;
    return (
      <p
        className={`text-xs ${estado.error ? "text-error" : "text-success"}`}
        role={estado.error ? "alert" : "status"}
      >
        {estado.texto}
      </p>
    );
  };

  return (
    <DrawerLateral
      abierto
      antetitulo={placa}
      titulo="Operación del vehículo"
      subtitulo={`${conductor} · ${fecha}`}
      onCerrar={onCerrar}
    >
      <div className="flex flex-col gap-4 text-sm">
        {avisoCombustible && (
          <div className="alert alert-warning" role="status">
            <span className="flex items-center gap-1">
              <Iconos nombre="combustible" /> Dejar con combustible para el siguiente
              turno.
            </span>
          </div>
        )}

        <form className="flex flex-col gap-2" onSubmit={enviarChecklist}>
          <h3 className="text-xs font-semibold uppercase">Checklist diario</h3>
          {RUBROS_CHECKLIST.map((r) => (
            <label key={r.clave} className="label cursor-pointer justify-start gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={items[r.clave]}
                onChange={(e) =>
                  setItems((p) => ({ ...p, [r.clave]: e.target.checked }))
                }
              />
              <span className="text-app-label text-xs">{r.nombre}</span>
            </label>
          ))}
          <label className="flex flex-col gap-1 text-xs">
            Kilometraje de salida
            <input
              type="number"
              min={0}
              className="input input-bordered input-sm"
              value={kmSalida}
              onChange={(e) => setKmSalida(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            Observación
            <textarea
              className="textarea textarea-bordered textarea-sm"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="btn btn-primary btn-sm self-start"
            disabled={enviando !== null}
          >
            Registrar checklist
          </button>
          {mensaje("checklist")}
        </form>

        <form className="flex flex-col gap-2" onSubmit={enviarKm}>
          <h3 className="text-xs font-semibold uppercase">Kilometraje</h3>
          <label className="flex flex-col gap-1 text-xs">
            Lectura del odómetro
            <input
              type="number"
              min={0}
              className="input input-bordered input-sm"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="btn btn-sm self-start"
            disabled={enviando !== null || km === ""}
          >
            Registrar kilometraje
          </button>
          {mensaje("km")}
        </form>

        <form className="flex flex-col gap-2" onSubmit={enviarVale}>
          <h3 className="text-xs font-semibold uppercase">Vale de combustible</h3>
          <div className="join" role="group" aria-label="Monto del vale">
            {([10, 20] as const).map((valor) => (
              <button
                key={valor}
                type="button"
                className={`btn btn-sm join-item ${monto === valor ? "btn-primary" : ""}`}
                aria-pressed={monto === valor}
                onClick={() => setMonto(valor)}
              >
                ${valor}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-xs">
            Número del vale (opcional)
            <input
              type="text"
              className="input input-bordered input-sm"
              value={numeroVale}
              onChange={(e) => setNumeroVale(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="btn btn-sm self-start"
            disabled={enviando !== null}
          >
            Registrar vale
          </button>
          {mensaje("vale")}
        </form>
      </div>
    </DrawerLateral>
  );
};

export default DrawerOperacionVehiculo;
