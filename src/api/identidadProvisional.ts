/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: HTTP
 * Archivo: identidadProvisional.ts
 * Responsabilidad: Resolver el perfil activo para la cabecera de identidad temporal.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * TEMPORAL. ESTE ARCHIVO SE ELIMINA EN LA ETAPA E12.
 *
 * Mientras el microservicio de identidad contra Active Directory no exista, el backend
 * resuelve quién pide con la cabecera `x-usuario-prueba`, y **sin ella toda petición
 * recibe 401**. Es el hallazgo I-01 de `CODE_REVIEW.md`, que quedó asignado a M-21 por
 * ser el módulo que hace la primera llamada a la API.
 *
 * Cuando llegue el token real, este archivo desaparece y en su lugar se registra el
 * resolutor en `httpClient`. Nada más cambia: el resto de la aplicación no sabe que esta
 * cabecera existe.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * SE LEE DE `localStorage` Y NO DEL CONTEXTO DE REACT, y es deliberado: `httpClient` es
 * un módulo, no un componente, y no puede consumir un contexto. `UserProvider` escribe
 * ahí el perfil activo, así que la fuente es la misma en los dos lados.
 */

import {
  CLAVE_USUARIO_PRUEBA,
  USUARIOS_PRUEBA,
} from "../config/usuariosPrueba";

/** Cabecera que el backend lee mientras dure el modo provisional. */
export const USUARIO_PRUEBA_HEADER = "x-usuario-prueba";

/**
 * Identificador del perfil activo.
 *
 * Si lo guardado no corresponde a ningún perfil —porque alguien lo editó a mano o
 * porque la lista cambió— se devuelve el primero, que es lo mismo que hace
 * `UserProvider` al arrancar. Devolver un identificador inexistente produciría un 401
 * cuyo motivo real quedaría escondido.
 */
export const obtenerUsuarioPruebaActivo = (): number => {
  const guardado =
    typeof window === "undefined"
      ? null
      : window.localStorage.getItem(CLAVE_USUARIO_PRUEBA);

  const id = guardado ? Number(guardado) : Number.NaN;

  return USUARIOS_PRUEBA.some((perfil) => perfil.userid === id)
    ? id
    : USUARIOS_PRUEBA[0].userid;
};
