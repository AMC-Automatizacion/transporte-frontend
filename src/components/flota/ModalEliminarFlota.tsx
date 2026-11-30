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
 * «ELIMINAR CONDUCTOR · Eliminar <nombre>», «Se eliminará definitivamente…» y «Escriba <nombre>
 * para confirmar». El botón rojo se habilita solo cuando lo escrito coincide (`coincideConfirmacion`,
 * D5: sin mayúsculas, tildes ni espacios de los extremos; la placa, normalizada). Mientras borra no
 * se cierra. Un rechazo del servidor (409 `FLOTA_CON_HISTORIAL`: se asignó mientras tanto) queda en
 * el mismo modal, tal cual (regla 7).
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): `ui/Modal` de confirmación (30rem), cabecera blanca con
 * el kicker, cuerpo en `Card`, el campo en `Field` + `Input` y el pie con `ModalButton` (cancelar a la
 * izquierda, eliminar en rojo), como el modal de eliminación de la pantalla de ejemplo. No se usa el
 * `confirmarEscribiendo` de `mensaje.confirmar` porque la placa se compara normalizada (D5).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useId, useRef, useState, type FC } from "react";

import Alert from "../ui/Alert.tsx";
import Card from "../ui/Card.tsx";
import Field from "../ui/Field.tsx";
import Input from "../ui/Input.tsx";
import Modal from "../ui/Modal.tsx";
import ModalButton from "../ui/ModalButton.tsx";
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
    <Modal
      abierto
      ancho="confirmacion"
      kicker={`ELIMINAR ${NOMBRE_TIPO[objetivo.tipo]}`}
      titulo={`Eliminar ${objetivo.nombre}`}
      onCerrar={onCerrar}
      bloqueado={eliminando}
      notaPie="Esta acción no se puede deshacer"
      pie={
        <>
          <ModalButton accion="cancelar" deshabilitado={eliminando} onClick={onCerrar}>
            Cancelar
          </ModalButton>
          <ModalButton
            accion="eliminar"
            icono="eliminar"
            deshabilitado={!coincide}
            motivoDeshabilitado={coincide ? null : `Escriba ${objetivo.nombre} para confirmar`}
            cargando={eliminando}
            onClick={() => void eliminar()}
          >
            Eliminar
          </ModalButton>
        </>
      }
    >
      <Card>
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-app-strong">
            Se eliminará definitivamente. No se puede deshacer. {QUE_SE_BORRA[objetivo.tipo]} Si solo
            quiere que deje de ofrecerse, use «Dar de baja».
          </p>
          <Field
            htmlFor={idCampo}
            etiqueta={
              <>
                Escriba <b className="app-id">{objetivo.nombre}</b> para confirmar
              </>
            }
          >
            <Input
              id={idCampo}
              ref={campo}
              type="text"
              autoComplete="off"
              value={escrito}
              disabled={eliminando}
              onChange={(evento) => setEscrito(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") void eliminar();
              }}
            />
          </Field>
          {error && (
            <Alert variante="error" titulo="No se pudo eliminar">
              {error}
            </Alert>
          )}
        </div>
      </Card>
    </Modal>
  );
};

export default ModalEliminarFlota;
