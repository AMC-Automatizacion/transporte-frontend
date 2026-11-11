/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma en lote
 * Archivo: ModalFirmarLote.tsx
 * Responsabilidad: Confirmar qué órdenes se firman en lote, avisar las que no tienen transporte y
 *                  pedir UNA vez la clave de la firma electrónica.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-11
 *
 * LA LISTA va agrupada por formato (DMIT · Instrucción, DMIP · Unidad de Operativos, DMIP ·
 * Inspecciones) con el número de orden, el funcionario y el operativo.
 *
 * SIN TRANSPORTE: si alguna orden no tiene conductor o vehículo, el aviso «X órdenes sin transporte
 * asignado: quedarán con Por asignar al firmarse» y dos acciones, [Firmar solo las completas (Y)] y
 * [Firmar todas (N)]. Sin ese caso, una sola: [Firmar (N)].
 *
 * LA CLAVE NO SE GUARDA: vive en el estado de este modal mientras está abierto y se va con él. El campo
 * es `type="password"` y `autoComplete="off"`. Un rechazo (clave vacía, Auth sin firma) deja el MISMO
 * modal con el motivo, para corregir y volver a intentar.
 */

import { useId, useMemo, useState, type FC } from "react";

import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import MensajeModal from "../common/MensajeModal.tsx";
import type { OrdenPendienteDeFirma } from "../../interfaces/Documento.ts";
import { avisoDeFallo } from "../../utils/errorApi.util.ts";
import { cantidadDeOrdenes } from "../../utils/ordenes.util.ts";

type Props = {
  ordenes: OrdenPendienteDeFirma[];
  /** Arranca el lote con las órdenes elegidas. Si falla, el modal muestra el motivo. */
  onFirmar: (ordenIds: number[], contrasena: string) => Promise<void>;
  onCerrar: () => void;
};

/** Las órdenes agrupadas por formato, en el orden en que llegan. */
const porFormato = (ordenes: OrdenPendienteDeFirma[]) => {
  const grupos = new Map<string, OrdenPendienteDeFirma[]>();
  for (const orden of ordenes) {
    grupos.set(orden.formato, [...(grupos.get(orden.formato) ?? []), orden]);
  }
  return [...grupos.entries()];
};

const ModalFirmarLote: FC<Props> = ({ ordenes, onFirmar, onCerrar }) => {
  const id = useId();
  const [contrasena, setContrasena] = useState("");
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  const grupos = useMemo(() => porFormato(ordenes), [ordenes]);
  const completas = useMemo(() => ordenes.filter((o) => o.conTransporte), [ordenes]);
  const sinTransporte = ordenes.length - completas.length;
  const errorClave = contrasena === "" ? "Escriba la clave de su firma electrónica." : null;

  const firmar = async (elegidas: OrdenPendienteDeFirma[]) => {
    setIntentado(true);
    if (errorClave || elegidas.length === 0) return;
    setEnviando(true);
    setFallo(null);
    try {
      await onFirmar(
        elegidas.map((o) => o.ordenId),
        contrasena,
      );
    } catch (error) {
      setFallo(avisoDeFallo(error).texto);
      setEnviando(false);
    }
  };

  return (
    <MensajeModal
      abierto
      variante="advertencia"
      titulo={`Firmar ${cantidadDeOrdenes(ordenes.length)}`}
      mensaje="Con su firma electrónica de Auth central. Cada orden se firma por separado: si una falla, las demás siguen."
      onSecundario={enviando ? () => undefined : onCerrar}
      pie={
        <>
          {sinTransporte > 0 && (
            <Boton
              variante="secundario"
              tamano="lg"
              className="w-full"
              cargando={enviando}
              motivoDeshabilitado={
                completas.length === 0 ? "Ninguna orden tiene transporte asignado." : null
              }
              onClick={() => void firmar(completas)}
            >
              {`Firmar solo las completas (${completas.length})`}
            </Boton>
          )}
          <Boton
            variante="primario"
            tamano="lg"
            className="w-full"
            icono="firmar"
            cargando={enviando}
            onClick={() => void firmar(ordenes)}
          >
            {sinTransporte > 0 ? `Firmar todas (${ordenes.length})` : `Firmar (${ordenes.length})`}
          </Boton>
          <Boton variante="enlace" tamano="sm" deshabilitado={enviando} onClick={onCerrar}>
            Cancelar
          </Boton>
        </>
      }
    >
      <div className="flex w-full flex-col gap-3 text-left">
        <div
          className="max-h-60 overflow-y-auto rounded-box border border-base-300"
          aria-label="Órdenes que se firmarán"
          role="region"
          tabIndex={0}
        >
          {grupos.map(([formato, delFormato]) => (
            <section key={formato} aria-label={formato}>
              <h3 className="sticky top-0 bg-base-200 px-3 py-1 text-xs font-semibold text-app-label">
                {formato} · {delFormato.length}
              </h3>
              <ul className="divide-y divide-base-200">
                {delFormato.map((orden) => (
                  <li key={orden.ordenId} className="flex flex-col px-3 py-1.5 text-xs">
                    <span className="font-mono font-semibold">
                      {orden.numeroOrden ?? orden.codigo}
                    </span>
                    <span>
                      {orden.funcionario} · <span className="font-mono">{orden.operativo}</span>
                      {!orden.conTransporte && (
                        <span className="font-semibold"> · Por asignar</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {sinTransporte > 0 && (
          <AvisoEnLinea variante="advertencia" rol="status">
            {`${cantidadDeOrdenes(sinTransporte)} sin transporte asignado: ${
              sinTransporte === 1 ? "quedará" : "quedarán"
            } con «Por asignar» al firmarse.`}
          </AvisoEnLinea>
        )}

        <form className="flex flex-col gap-1" onSubmit={(evento) => evento.preventDefault()}>
          <label
            htmlFor={`${id}-clave`}
            className="text-xs font-semibold uppercase tracking-[0.08em] text-app-label"
          >
            Clave de su firma electrónica <span className="text-error">*</span>
          </label>
          <input
            id={`${id}-clave`}
            type="password"
            autoComplete="off"
            className={`input input-bordered input-sm w-full${intentado && errorClave ? " input-error" : ""}`}
            value={contrasena}
            maxLength={200}
            disabled={enviando}
            aria-required="true"
            aria-invalid={intentado && errorClave ? true : undefined}
            aria-describedby={`${id}-ayuda`}
            onChange={(evento) => setContrasena(evento.target.value)}
          />
          <span
            id={`${id}-ayuda`}
            className={`text-xs ${intentado && errorClave ? "text-error" : "text-app-muted"}`}
          >
            {intentado && errorClave
              ? errorClave
              : "La clave de su archivo .p12. Se pide una vez para todo el lote y no se guarda."}
          </span>
        </form>

        {fallo && (
          <AvisoEnLinea variante="error" titulo="No se pudo iniciar la firma">
            {fallo}
          </AvisoEnLinea>
        )}
      </div>
    </MensajeModal>
  );
};

export default ModalFirmarLote;
