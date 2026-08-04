/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Guard de rutas por rol
 * Archivo: RutaProtegida.tsx
 * Responsabilidad: Bloquear el acceso a una ruta si el rol del usuario no está permitido.
 * Desarrollador: Doris Villavicencio
 * Fecha: 2026-06-25
 */

import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useUser } from "../../hooks/useUser";

type RutaProtegidaProps = {
  rolesPermitidos: number[];
  children: ReactNode;
};

const RutaProtegida = ({ rolesPermitidos, children }: RutaProtegidaProps) => {
  const { user } = useUser();

  if (!user || !rolesPermitidos.includes(user.rolCode)) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
};

export default RutaProtegida;
