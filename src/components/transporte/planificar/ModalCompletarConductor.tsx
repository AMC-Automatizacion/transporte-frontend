/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: ModalCompletarConductor.tsx
 * Responsabilidad: Abrir la ficha de un conductor incompleto sin salir de «Planificar el día».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * NO ES UN FORMULARIO NUEVO (regla 2 de §9): monta `ModalConductor`, que pinta los mismos campos
 * que el cajón de «Flota y garajes» (`CamposConductor`, D6), con el mismo mapeo al servidor
 * (`cambiosDeConductor`). Antes «Completar» llevaba a otra pantalla y
 * se perdía el paso; ahora se corrige en un modal centrado, se guarda y el paso 1 se vuelve a leer.
 */

import { useEffect, useState, type FC } from "react";

import ModalConductor from "../../flota/ModalConductor.tsx";
import type { Conductor, Vehiculo } from "../../../interfaces/Transporte.ts";
import { FlotaService } from "../../../services/flota.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import {
  cambiosDeConductor,
  type ValoresConductor,
} from "../../../utils/formularioFlota.util.ts";

type ModalCompletarConductorProps = {
  conductorId: number;
  onCerrar: () => void;
  /** Tras guardar: la pantalla vuelve a pedir el resumen. */
  onGuardado: (mensaje: string) => void;
};

const ModalCompletarConductor: FC<ModalCompletarConductorProps> = ({
  conductorId,
  onCerrar,
  onGuardado,
}) => {
  const [conductor, setConductor] = useState<Conductor | null>(null);
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let vigente = true;
    Promise.all([FlotaService.listarConductores(true), FlotaService.listarVehiculos(true)])
      .then(([conductores, flota]) => {
        if (!vigente) return;
        const elegido = conductores.find((c) => c.id === conductorId) ?? null;
        setConductor(elegido);
        setVehiculos(flota);
        if (!elegido) setError("No se encontró la ficha de este conductor.");
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [conductorId]);

  const guardar = async (valores: ValoresConductor) => {
    setGuardando(true);
    setAviso(null);
    try {
      const actualizado = await FlotaService.actualizarConductor(
        conductorId,
        cambiosDeConductor(valores),
      );
      onGuardado(`Los datos de ${actualizado.nombreCompleto} quedaron guardados.`);
    } catch (fallo: unknown) {
      setAviso(presentarError(fallo).mensaje);
    } finally {
      setGuardando(false);
    }
  };

  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        <span>{error}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    );
  }

  if (!conductor) {
    return (
      <p className="text-sm text-app-muted" role="status">
        Abriendo la ficha del conductor…
      </p>
    );
  }

  return (
    <ModalConductor
      conductor={conductor}
      vehiculos={vehiculos}
      guardando={guardando}
      aviso={aviso}
      onGuardar={(valores) => void guardar(valores)}
      onCancelar={onCerrar}
    />
  );
};

export default ModalCompletarConductor;
