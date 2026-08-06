/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Provider de identidad
 * Archivo: UserProvider.tsx
 * Responsabilidad: Resolver la identidad y el rol activo, y permitir cambiar de perfil
 *                  mientras el microservicio de identidad no esté disponible.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-04
 */

import { useState, type FC, type ReactNode } from "react";

import type { User } from "../interfaces/User";
import {
  CLAVE_USUARIO_PRUEBA,
  USUARIOS_PRUEBA,
} from "../config/usuariosPrueba";
import { shellNavigationItems } from "../config/navigation";
import { UserContext } from "../context/UserContext";

// La clave se declara junto a los perfiles: `httpClient` también la lee para enviar la
// cabecera de identidad provisional, y una segunda copia acabaría desincronizada.
const STORAGE_KEY = CLAVE_USUARIO_PRUEBA;

// El perfil activo se recuerda en localStorage para sobrevivir al refresco.
const obtenerIdInicial = (): number => {
  const guardado = localStorage.getItem(STORAGE_KEY);
  const id = guardado ? Number(guardado) : USUARIOS_PRUEBA[0].userid;
  return USUARIOS_PRUEBA.some((u) => u.userid === id)
    ? id
    : USUARIOS_PRUEBA[0].userid;
};

/**
 * Arma el usuario a partir del perfil de prueba. En este módulo los permisos son
 * por rol y se verifican en el servidor: no existe un catálogo de acciones por
 * usuario. Las acciones de fila las arma cada pantalla.
 */
const construirUser = (userid: number): User => {
  const base =
    USUARIOS_PRUEBA.find((u) => u.userid === userid) ?? USUARIOS_PRUEBA[0];
  return { ...base, token: "", actividades: [] };
};

export const UserProvider: FC<{ children: ReactNode }> = ({ children }) => {
  // El perfil activo se fija al montar; cambiarlo hace una recarga completa.
  const [usuarioActivoId] = useState<number>(obtenerIdInicial);
  const [user, setUser] = useState<User | null>(() =>
    construirUser(obtenerIdInicial()),
  );

  /**
   * Cambia de perfil y recarga hacia la primera vista permitida del rol nuevo, para
   * que el menú y el contenido queden limpios y el usuario no quede en una pantalla
   * que su perfil no debería ver.
   */
  const cambiarUsuario = (userid: number) => {
    localStorage.setItem(STORAGE_KEY, String(userid));
    const rolCode = USUARIOS_PRUEBA.find((u) => u.userid === userid)?.rolCode;

    let destino = "/home";
    for (const item of shellNavigationItems) {
      const permitido =
        !item.allowedRoles ||
        (rolCode != null && item.allowedRoles.includes(rolCode));
      if (!permitido) continue;

      const hijoPermitido = item.children?.find(
        (hijo) =>
          !hijo.allowedRoles ||
          (rolCode != null && hijo.allowedRoles.includes(rolCode)),
      );
      destino = `/home/${hijoPermitido?.path ?? item.path}`;
      break;
    }
    window.location.assign(destino);
  };

  return (
    <UserContext.Provider
      value={{
        user,
        setUser,
        usuarios: USUARIOS_PRUEBA,
        usuarioActivoId,
        cambiarUsuario,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
