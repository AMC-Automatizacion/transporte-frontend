/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Navigation
 * Archivo: Sidebar.tsx
 * Responsabilidad: Compone el menú lateral navy del sistema.
 * Desarrollador: Cristian Alberto Proaño Estévez
 * Fecha: 2026-03-27
 * Modificado: 2026-11-26 — Design System de Ejecución (sección 05): 16.375rem, navy, sin cabecera
 *   propia (la marca va en la barra superior) y los grupos como rótulos en mayúsculas.
 */

import { Content } from "./MenuDropdownParts.tsx";

type SidebarProps = {
  /** Solo para el acomodo (el radio del menú flotante). */
  className?: string;
  onNavigate?: () => void;
};

const Sidebar = ({ className = "", onNavigate }: SidebarProps) => (
  <aside
    aria-label="Menú principal"
    className={`app-sidebar flex h-full min-h-0 w-full flex-col overflow-hidden ${className}`}
  >
    <div className="app-shell-sidebar-scroll">
      <Content onNavigate={onNavigate} />
    </div>
  </aside>
);

export default Sidebar;
