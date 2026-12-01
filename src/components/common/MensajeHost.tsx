/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Mensajes estándar
 * Archivo: MensajeHost.tsx
 * Responsabilidad: Pintar lo que pide el servicio `utils/mensaje.ts`: el mensaje de arriba de la cola
 *                  en un `MensajeModal` (`ui/ConfirmDialog`) y los avisos breves con
 *                  `ui/ToastContainer` (arriba a la derecha, desde el 2026-11-26). Se monta UNA vez, en
 *                  `AppProviders`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-16
 *
 * UN SOLO HOST. Dos hosts pintarían cada mensaje dos veces; montar un segundo avisa en desarrollo.
 */

import { useEffect, useSyncExternalStore, type FC } from "react";

import MensajeModal from "../ui/ConfirmDialog.tsx";
import ToastContainer from "../ui/ToastContainer.tsx";
import { completarMensaje, leerMensajes, suscribirMensajes } from "../../utils/mensaje.ts";

/** Hosts montados: más de uno es un error de quien programa. */
let hostsMontados = 0;

const MensajeHost: FC = () => {
  const { cola } = useSyncExternalStore(suscribirMensajes, leerMensajes, leerMensajes);

  useEffect(() => {
    hostsMontados += 1;
    if (import.meta.env.DEV && hostsMontados > 1) {
      console.warn(
        "MensajeHost: hay más de un host montado. Debe haber uno solo, en AppProviders.",
      );
    }
    return () => {
      hostsMontados -= 1;
    };
  }, []);

  const actual = cola[0];

  return (
    <>
      {actual && (
        <MensajeModal
          key={actual.id}
          {...actual.opciones}
          onSecundario={() => completarMensaje(actual.id, false)}
          onExito={() => completarMensaje(actual.id, true)}
        />
      )}
      <ToastContainer />
    </>
  );
};

export default MensajeHost;
