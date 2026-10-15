/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Administración de flota
 * Archivo: ModalConductor.tsx
 * Responsabilidad: La ficha de un conductor en un modal, para completarla sin salir de
 *                  «Planificar el día».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-20
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * DESDE EL 2026-10-14 SOLO LO USA «PLANIFICAR EL DÍA» (D6). «Flota y garajes» edita en un cajón
 * (`DrawerConductor`); los dos montan los MISMOS campos (`CamposConductor`) con las mismas reglas
 * (`formularioFlota.util.ts`), así que no hay dos fichas que se separen.
 *
 * LO QUE FALTA SE SEÑALA (2026-10-06). Abierto para un conductor activo al que le falta sector,
 * contrato o acta de parqueadero vigente (`faltantesDeConductor`, espejo del paso 1), esos campos
 * llevan borde de error, el texto «Falta este dato» (regla 6) y el foco va al primero. Es una
 * SEÑAL, no una validación: se puede guardar sin completarlos. Se apaga en cuanto el campo cambia
 * de su valor original.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useMemo, useState, type FC } from "react";

import CamposConductor from "./CamposConductor.tsx";
import MarcoModal from "../common/MarcoModal.tsx";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import { faltantesDeConductor } from "../../utils/flota.util.ts";
import {
  erroresConductor,
  pendientesConductor,
  valoresConductor,
  type ValoresConductor,
} from "../../utils/formularioFlota.util.ts";

/** Los campos que señala cada dato faltante, en el orden en que se enfocan. */
const camposFaltantes = (conductor: Conductor): (keyof ValoresConductor)[] => {
  if (!conductor.activo) return [];
  const faltan = faltantesDeConductor(conductor);
  const campos: (keyof ValoresConductor)[] = [];
  if (faltan.includes("sector")) campos.push("sector");
  if (faltan.includes("contrato")) campos.push("tipoContrato");
  if (faltan.includes("parqueadero")) {
    campos.push("actaParqueaderoNumero", "actaParqueaderoDesde", "actaParqueaderoHasta");
  }
  return campos;
};

type ModalConductorProps = {
  conductor: Conductor;
  /** Vehículos del maestro. Solo se ofrecen los activos. */
  vehiculos: Vehiculo[];
  guardando: boolean;
  /** Rechazo del servidor. Se muestra tal cual (regla 7). */
  aviso: string | null;
  onGuardar: (valores: ValoresConductor) => void;
  onCancelar: () => void;
};

const ModalConductor: FC<ModalConductorProps> = ({
  conductor,
  vehiculos,
  guardando,
  aviso,
  onGuardar,
  onCancelar,
}) => {
  const idBase = useId();
  const iniciales = useMemo(() => valoresConductor(conductor), [conductor]);
  const [valores, setValores] = useState<ValoresConductor>(iniciales);
  const [intentado, setIntentado] = useState(false);
  const faltantes = useMemo(() => camposFaltantes(conductor), [conductor]);

  const errores = erroresConductor(valores, conductor, []);
  const pendientes = pendientesConductor(errores);

  // El foco al primer faltante, después del foco inicial del marco.
  const primero = faltantes[0];
  useEffect(() => {
    if (!primero) return;
    const espera = window.setTimeout(() => {
      document.getElementById(`${idBase}-${primero}`)?.focus();
    }, 0);
    return () => window.clearTimeout(espera);
  }, [idBase, primero]);

  const cambiar = <K extends keyof ValoresConductor>(campo: K, valor: ValoresConductor[K]) =>
    setValores((antes) => ({ ...antes, [campo]: valor }));

  const guardar = () => {
    setIntentado(true);
    if (pendientes.length > 0 || guardando) return;
    onGuardar(valores);
  };

  const titulo = `Editar a ${conductor.nombreCompleto}`;

  return (
    <MarcoModal
      abierto
      etiqueta={titulo}
      ancho="2xl"
      onCerrar={guardando ? undefined : onCancelar}
    >
      <h3 className="mb-1 text-lg font-semibold">{titulo}</h3>
      <p className="mb-4 text-xs text-app-muted">
        La misma ficha de «Flota y garajes». Lo que se guarde aquí vale para toda la flota.
      </p>

      {aviso && (
        <div
          className="alert alert-error mb-4"
          role="alert"
        >
          <span>{aviso}</span>
        </div>
      )}

      <CamposConductor
        idBase={idBase}
        valores={valores}
        cambiar={cambiar}
        errorDe={(campo) => (intentado ? (errores[campo] ?? null) : null)}
        esAlta={false}
        teniaVehiculo={Boolean(conductor.vehiculoHabitual)}
        vehiculos={vehiculos}
        senalado={(campo) => faltantes.includes(campo) && valores[campo] === iniciales[campo]}
      />

      {intentado && pendientes.length > 0 && (
        <p
          className="mt-3 text-sm text-error"
          role="status"
        >
          Falta: {pendientes.join(", ")}
        </p>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={guardar}
          disabled={guardando}
        >
          {guardando ? (
            <>
              <span
                className="loading loading-spinner loading-sm"
                aria-hidden="true"
              />
              Guardando…
            </>
          ) : (
            "Guardar"
          )}
        </button>
      </div>
    </MarcoModal>
  );
};

export default ModalConductor;
