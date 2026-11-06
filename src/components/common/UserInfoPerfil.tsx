/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Información del perfil de usuario
 * Archivo: UserInfoPerfil.tsx
 * Responsabilidad: Mostrar el nombre completo y el rol de la sesión en la cabecera del panel de
 *                  perfil.
 * Desarrollador: Johan Freire · adaptado por Jose Sosa
 * Fecha: 2026-11-06
 *
 * Es el `UserInfoPerfil` de `ejecucion-frontend`, con sus mismas clases `app-profile-panel-theme*`.
 * Una diferencia a propósito: allá el rol sale de `rolName`; aquí ese campo guarda el NOMBRE de la
 * persona (`UserProvider`), así que los roles salen de `rolCodes` por `useRolesDeSesion` (catálogo,
 * con `NOMBRE_DIRECCION` de respaldo), todos y unidos con «·».
 */
import { useRolesDeSesion } from "../../hooks/useRolesDeSesion.ts";
import { useUser } from "../../hooks/useUser.ts";

export default function UserInfoPerfil() {
  const { user } = useUser();
  const { todos } = useRolesDeSesion();

  if (!user) {
    return null;
  }

  return (
    <div className="app-profile-panel-theme">
      <div className="app-profile-panel-theme-copy">
        <p className="app-profile-panel-theme-label">Usuario</p>
        <p className="app-profile-panel-theme-value">{user.usuFullName}</p>
      </div>
      <div className="app-profile-panel-theme-copy">
        <p className="app-profile-panel-theme-label">Rol</p>
        <p className="app-profile-panel-theme-value">{todos.join(" · ")}</p>
      </div>
    </div>
  );
}
