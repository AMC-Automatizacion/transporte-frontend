/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Órdenes de servicio · firma electrónica del Director
 * Archivo: ModalFirmarOrdenes.tsx
 * Responsabilidad: Pedir UNA vez la clave de la firma electrónica para firmar un lote de órdenes.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * LA CLAVE NO SE GUARDA: vive en el estado de este modal mientras está abierto y se va con él. Se
 * envía una vez al servidor, que la usa con el .p12 del Director (Auth central) y la descarta. El
 * campo es `type="password"` y `autoComplete="off"`: el navegador no la ofrece guardar ni rellenar.
 *
 * Un rechazo de Auth («Contraseña incorrecta», «La firma electrónica ha caducado») deja el MISMO modal
 * en error con ese texto (regla 19): se cierra y se vuelve a intentar.
 */

import { useId, useState, type FC } from "react";

import MensajeModal from "../common/MensajeModal.tsx";

type Props = {
  /** Cuántas órdenes se firmarán. */
  cantidad: number;
  onFirmar: (contrasena: string) => Promise<void>;
  onCerrar: () => void;
};

const ModalFirmarOrdenes: FC<Props> = ({ cantidad, onFirmar, onCerrar }) => {
  const id = useId();
  const [contrasena, setContrasena] = useState("");
  const [intentado, setIntentado] = useState(false);
  const error = contrasena === "" ? "Escriba la clave de su firma electrónica." : null;
  const cuantas = cantidad === 1 ? "1 orden" : `${cantidad} órdenes`;

  return (
    <MensajeModal
      abierto
      variante="advertencia"
      titulo={`¿Firmar ${cuantas}?`}
      mensaje={`Se firmará${cantidad === 1 ? "" : "n"} ${cuantas} con su firma electrónica de Auth central. Al firmar, el documento queda cerrado: si después edita una orden, tendrá que firmarla de nuevo.`}
      textoPrincipal="Firmar"
      textoSecundario="Cancelar"
      tituloError="No se pudieron firmar las órdenes"
      validar={() => {
        setIntentado(true);
        return error === null;
      }}
      onPrincipal={() => onFirmar(contrasena)}
      onExito={onCerrar}
      onSecundario={onCerrar}
    >
      <form
        className="flex w-full flex-col gap-1 text-left"
        onSubmit={(evento) => evento.preventDefault()}
      >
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
          className={`input input-bordered input-sm w-full${intentado && error ? " input-error" : ""}`}
          value={contrasena}
          maxLength={200}
          aria-required="true"
          aria-invalid={intentado && error ? true : undefined}
          aria-describedby={`${id}-ayuda`}
          onChange={(evento) => setContrasena(evento.target.value)}
        />
        <span
          id={`${id}-ayuda`}
          className={`text-xs ${intentado && error ? "text-error" : "text-app-muted"}`}
        >
          {intentado && error ? error : "La clave de su archivo .p12. No se guarda en ningún lado."}
        </span>
      </form>
    </MensajeModal>
  );
};

export default ModalFirmarOrdenes;
