/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Contexto de usuario
 * Archivo: UserContext.tsx
 * Responsabilidad: Declarar el contexto de identidad y su contrato.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-04
 */

import { createContext } from "react";

import type { User } from "../interfaces/User";
import type { UsuarioPrueba } from "../config/usuariosPrueba";

export interface UserContextProps {
  user: User | null;
  setUser: (user: User | null) => void;
  /** Selección de perfil simulado. TEMPORAL hasta que exista identidad real. */
  usuarios: UsuarioPrueba[];
  usuarioActivoId: number;
  cambiarUsuario: (userid: number) => void;
}

/** Contexto global de identidad. El provider vive en providers/UserProvider.tsx. */
export const UserContext = createContext<UserContextProps | undefined>(
  undefined,
);
