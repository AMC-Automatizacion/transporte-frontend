/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Identidad y acceso
 * Archivo: AuthCallbackPage.tsx
 * Responsabilidad: Canjear el código con el que Auth central devuelve al usuario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-18
 * Modificado: 2026-11-26 — entrega 3a del Design System de Ejecución: el aviso de error es una
 *   tarjeta con `Alert` y el enlace al portal toma el aspecto del botón principal del DS.
 *
 * RUTA PÚBLICA `/auth/callback`. Es el único sitio de la aplicación al que se llega sin
 * sesión y que no es el portal: Auth central navega aquí con `?code=` después de que el
 * usuario se autentica.
 *
 * EL CANJE OCURRE UNA SOLA VEZ, y el guardián es `canjeado`, no el efecto. En modo
 * estricto React monta cada componente dos veces en desarrollo; sin esta bandera el
 * código —que es de un solo uso— se enviaría dos veces, el segundo intento fallaría con
 * «caducó o ya fue utilizado», y entrar en desarrollo sería imposible.
 *
 * LA AUSENCIA DE CÓDIGO SE RESUELVE AL PINTAR y no dentro del efecto. Es un hecho que
 * se conoce sin pedir nada a nadie: meterlo en el efecto obligaría a un estado que solo
 * repite lo que la URL ya dice.
 */

import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Loading from "../components/common/Loading.tsx";
import Alert from "../components/ui/Alert.tsx";
import { clasesBoton } from "../components/ui/clasesBoton.ts";
import { hayPortal } from "../config/env.ts";
import { useUser } from "../hooks/useUser.ts";
import { canjearCodigo, urlDelPortal } from "../services/sesion.service.ts";
import { traducirError } from "../utils/traductorErrores.ts";

/** Aviso con el marco institucional, para los dos motivos por los que no se entra. */
const NoSePudo = ({ motivo, detalle }: { motivo: string; detalle?: string }) => (
  <div className="flex min-h-screen items-center justify-center bg-base-200 p-6">
    <div className="flex w-full max-w-md flex-col gap-4 rounded-panel border border-base-300 bg-base-100 p-6 shadow-card">
      <h1 className="page-heading-title">No se pudo iniciar sesión</h1>
      <Alert variante="error" rol="alert">
        {motivo}
      </Alert>
      {/* Lo técnico (estado HTTP, código, seguimiento), nunca como mensaje principal. */}
      {detalle && (
        <details className="text-xs text-ayuda">
          <summary className="cursor-pointer">Ver detalle</summary>
          <p className="app-id mt-1">{detalle}</p>
        </details>
      )}
      {hayPortal() && (
        // Enlace externo (`<a href>`): solo comparte el aspecto del botón principal.
        <a className={`${clasesBoton("primary", "sm")} self-start`} href={urlDelPortal()}>
          Volver al portal institucional
        </a>
      )}
    </div>
  </div>
);

const AuthCallbackPage = () => {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const { establecerSesion } = useUser();
  const canjeado = useRef(false);
  const [error, setError] = useState<{ motivo: string; detalle: string } | null>(null);

  const code = parametros.get("code");

  useEffect(() => {
    if (!code || canjeado.current) return;
    canjeado.current = true;

    void canjearCodigo(code)
      .then((perfil) => {
        // Fija perfil y estado de sesión de una vez. Antes se armaba el usuario aquí y
        // `estado` se quedaba en «sinSesion», de modo que /home rebotaba al portal y
        // había que pulsar el rol dos veces. Ver UserContext.tsx.
        establecerSesion(perfil);
        // `replace` retira el código de la barra de direcciones y del historial: un
        // código gastado en una URL que alguien pueda volver a visitar solo produce un
        // error confuso.
        navegar("/home", { replace: true });
      })
      .catch((fallo: unknown) => {
        // El mensaje del SERVIDOR se muestra tal cual: está redactado para el funcionario y
        // distingue «no está dado de alta» de «está desactivado». Hasta el 2026-10-16 se mostraba
        // `fallo.message`, que es el texto de axios en inglés («Request failed with status code
        // 403»): el traductor toma el del servidor y deja lo técnico en el detalle.
        const traducido = traducirError(fallo);
        setError({ motivo: traducido.mensaje, detalle: traducido.detalle });
      });
  }, [code, navegar, establecerSesion]);

  if (!code) {
    return (
      <NoSePudo motivo="El portal no entregó un código de ingreso. Vuelva a iniciar sesión desde el portal institucional." />
    );
  }

  if (error) return <NoSePudo motivo={error.motivo} detalle={error.detalle} />;

  return <Loading />;
};

export default AuthCallbackPage;
