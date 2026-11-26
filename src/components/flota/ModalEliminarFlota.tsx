/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: ModalEliminarFlota.tsx
 * Responsabilidad: Confirmar el borrado definitivo de un conductor, un vehículo o un garaje sin
 *                  historial, escribiendo su nombre o su placa.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ELIMINAR NO ES DAR DE BAJA (plan `transporte-backend/docs/PLAN-flota-acciones-eliminar.md`).
 * Sobre `MarcoModalAprobacion` (cabecera en degradado): «ELIMINAR CONDUCTOR · Eliminar <nombre>»,
 * «Se eliminará definitivamente…» y «Escriba <nombre> para confirmar». El botón rojo se habilita
 * solo cuando lo escrito coincide (`coincideConfirmacion`, D5: sin mayúsculas, tildes ni espacios
 * de los extremos; la placa, normalizada). Mientras borra no se cierra. Un rechazo del servidor
 * (409 `FLOTA_CON_HISTORIAL`: se asignó mientras tanto) queda en el mismo modal, tal cual (regla 7).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useRef, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import MarcoModalAprobacion from "../common/MarcoModalAprobacion.tsx";
import { presentarError } from "../../utils/errorApi.util.ts";
import { coincideConfirmacion, type TipoEliminable } from "../../utils/flota.util.ts";

const NOMBRE_TIPO: Record<TipoEliminable, string> = {
  conductor: "CONDUCTOR",
  vehiculo: "VEHÍCULO",
  garaje: "GARAJE",
};

const QUE_SE_BORRA: Record<TipoEliminable, string> = {
  conductor: "Se borrarán también sus ausencias y los turnos sin publicar.",
  vehiculo: "Se borrará su ficha con sus documentos y kilometraje.",
  garaje: "Dejará de aparecer en la lista de garajes.",
};

type ModalEliminarFlotaProps = {
  /** Lo que se va a borrar; `null` = cerrado. */
  objetivo: { tipo: TipoEliminable; nombre: string } | null;
  /** Borra; si lanza, el error queda en el modal. */
  onEliminar: () => Promise<void>;
  onCerrar: () => void;
};

const ModalEliminarFlota: FC<ModalEliminarFlotaProps> = ({ objetivo, onEliminar, onCerrar }) => {
  const idCampo = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [escrito, setEscrito] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada apertura empieza en blanco porque la página lo monta con otra `key`; aquí solo el foco.
  useEffect(() => {
    if (!objetivo) return;
    const espera = window.setTimeout(() => campo.current?.focus(), 0);
    return () => window.clearTimeout(espera);
  }, [objetivo]);

  if (!objetivo) return null;
  const coincide = coincideConfirmacion(objetivo.tipo, escrito, objetivo.nombre);

  const eliminar = async () => {
    if (!coincide || eliminando) return;
    setEliminando(true);
    setError(null);
    try {
      await onEliminar();
    } catch (fallo: unknown) {
      setError(presentarError(fallo).mensaje);
      setEliminando(false);
    }
  };

  return (
    <MarcoModalAprobacion
      abierto
      ancho={540}
      icono="🗑"
      antetitulo={`ELIMINAR ${NOMBRE_TIPO[objetivo.tipo]}`}
      titulo={`Eliminar ${objetivo.nombre}`}
      onCerrar={onCerrar}
      bloqueado={eliminando}
      nota="Esta acción no se puede deshacer"
      acciones={
        <>
          <Boton deshabilitado={eliminando} onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton
            variante="peligroRelleno"
            icono="eliminar"
            deshabilitado={!coincide}
            cargando={eliminando}
            onClick={() => void eliminar()}
          >
            Eliminar
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-app-strong">
          Se eliminará definitivamente. No se puede deshacer. {QUE_SE_BORRA[objetivo.tipo]} Si solo
          quiere que deje de ofrecerse, use «Dar de baja».
        </p>
        <label htmlFor={idCampo} className="flex flex-col gap-1">
          <span className="text-13 font-semibold text-app-label">
            Escriba <b className="font-mono text-app-strong">{objetivo.nombre}</b> para confirmar
          </span>
          <input
            id={idCampo}
            ref={campo}
            type="text"
            autoComplete="off"
            className="input input-bordered w-full"
            value={escrito}
            disabled={eliminando}
            onChange={(evento) => setEscrito(evento.target.value)}
            onKeyDown={(evento) => {
              if (evento.key === "Enter") void eliminar();
            }}
          />
        </label>
        {error && (
          <AvisoEnLinea variante="error" titulo="No se pudo eliminar">
            {error}
          </AvisoEnLinea>
        )}
      </div>
    </MarcoModalAprobacion>
  );
};

export default ModalEliminarFlota;
