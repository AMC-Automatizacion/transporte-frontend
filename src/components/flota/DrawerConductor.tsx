/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: DrawerConductor.tsx
 * Responsabilidad: El cajón de alta y edición de un conductor.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA AL MODAL `ModalConductor` EN ESTA PANTALLA (el modal queda para la ficha que abre
 * «Planificar el día», con los mismos campos, D6). Mismo componente para crear y para editar:
 * cambian el título, el subtítulo y que la cédula quede fija.
 *
 * LA CÉDULA REPETIDA SE AVISA EN VIVO y bloquea: se compara contra el maestro entero, incluidos
 * los dados de baja, porque el servidor también los cuenta (y lo que procede es reactivarlo). El
 * resto de errores aparece solo después de intentar guardar. Cerrar con cambios pregunta.
 *
 * Al editar a un conductor activo con la ficha incompleta, arriba se dice qué le falta (los
 * `faltantes` del servidor: vehículo habitual, contrato, patrón), que es por lo que se abre.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useMemo, useRef, useState, type FC } from "react";

import CamposConductor from "./CamposConductor.tsx";
import { PieCajon } from "./PiezasCajonFlota.tsx";
import DrawerLateral from "../common/DrawerLateral.tsx";
import ModalConfirmacion from "../common/ModalConfirmacion.tsx";
import { useDescartarCambios } from "../../hooks/useDescartarCambios.ts";
import type { Conductor, Vehiculo } from "../../interfaces/Transporte.ts";
import { textoFaltantes } from "../../utils/flota.util.ts";
import {
  cedulaRepetida,
  erroresConductor,
  estadoDelPie,
  obligatoriosVaciosConductor,
  pendientesConductor,
  textoCedulaRepetida,
  valoresConductor,
  type ValoresConductor,
} from "../../utils/formularioFlota.util.ts";

type DrawerConductorProps = {
  /** El que se edita; `null` es un alta. */
  conductor: Conductor | null;
  /** El maestro entero (con los de baja), para la cédula repetida. */
  conductores: Conductor[];
  vehiculos: Vehiculo[];
  guardando: boolean;
  errorServidor: string | null;
  onGuardar: (valores: ValoresConductor) => void;
  onCerrar: () => void;
};

const DrawerConductor: FC<DrawerConductorProps> = ({
  conductor,
  conductores,
  vehiculos,
  guardando,
  errorServidor,
  onGuardar,
  onCerrar,
}) => {
  const idBase = useId();
  const esAlta = conductor === null;
  const iniciales = useMemo(() => valoresConductor(conductor), [conductor]);
  const [valores, setValores] = useState<ValoresConductor>(iniciales);
  const [intentado, setIntentado] = useState(false);

  const errores = erroresConductor(valores, conductor, conductores);
  const pendientes = pendientesConductor(errores);
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(iniciales);
  const repetido = esAlta ? cedulaRepetida(valores.cedula, conductores, null) : undefined;

  const { intentarCerrar, confirmando, descartar, seguirEditando } = useDescartarCambios({
    hayCambios,
    ocupado: guardando,
    onCerrar,
  });

  // El foco, al primer campo editable al abrir.
  const cuerpo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const espera = window.setTimeout(() => {
      cuerpo.current
        ?.querySelector<HTMLElement>("input:not([readonly]), select")
        ?.focus();
    }, 0);
    return () => window.clearTimeout(espera);
  }, []);

  const cambiar = <K extends keyof ValoresConductor>(campo: K, valor: ValoresConductor[K]) =>
    setValores((antes) => ({ ...antes, [campo]: valor }));

  const errorDe = (campo: keyof ValoresConductor): string | null => {
    if (campo === "cedula" && repetido) return textoCedulaRepetida(repetido);
    return intentado ? (errores[campo] ?? null) : null;
  };

  const guardar = () => {
    setIntentado(true);
    if (pendientes.length > 0 || guardando) return;
    if (!esAlta && !hayCambios) return;
    onGuardar(valores);
  };

  return (
    <>
      <DrawerLateral
        abierto
        ancho="formulario"
        titulo={esAlta ? "Nuevo conductor" : "Editar conductor"}
        subtitulo={
          esAlta
            ? "Vive en su propio maestro: la DAF le asigna el transporte de los operativos."
            : `${conductor.nombreCompleto} · C.I. ${conductor.cedula}`
        }
        onCerrar={intentarCerrar}
        pie={
          <PieCajon
            estado={estadoDelPie(
              intentado,
              pendientes,
              obligatoriosVaciosConductor(valores, esAlta),
            )}
            errorServidor={errorServidor}
            guardando={guardando}
            sinCambios={!esAlta && !hayCambios}
            conPendientes={pendientes.length > 0}
            onCancelar={intentarCerrar}
            onGuardar={guardar}
          />
        }
      >
        <div
          ref={cuerpo}
          className="flex flex-col gap-4"
        >
          {conductor?.activo && textoFaltantes(conductor.faltantes) && (
            <div
              className="alert alert-warning alert-soft py-2 text-sm"
              role="note"
            >
              <span>⚠ {textoFaltantes(conductor.faltantes)}.</span>
            </div>
          )}
          <CamposConductor
            idBase={idBase}
            valores={valores}
            cambiar={cambiar}
            errorDe={errorDe}
            esAlta={esAlta}
            teniaVehiculo={Boolean(conductor?.vehiculoHabitual)}
            vehiculos={vehiculos}
          />
        </div>
      </DrawerLateral>

      <ModalConfirmacion
        abierto={confirmando}
        titulo="¿Descartar los cambios?"
        mensaje="Lo escrito en este cajón no se ha guardado y se perderá."
        textoSi="Descartar"
        textoNo="Seguir editando"
        onConfirmar={descartar}
        onCancelar={seguirEditando}
      />
    </>
  );
};

export default DrawerConductor;
