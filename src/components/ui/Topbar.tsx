/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Design System de Ejecución · estructura
 * Archivo: Topbar.tsx
 * Responsabilidad: La barra superior navy de 60 px: botón del menú, marca «SIGOC», la insignia
 *                  «Conectado» y, a la derecha, la campana y el perfil.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 05 del DS.
 *   · «Conectado» se deriva de la sesión (D9): sale mientras hay una sesión válida y no pide nada
 *     al servidor.
 *   · Sin migas de pan (D10): la pantalla se nombra en su propia cabecera (`HeaderPage`).
 *   · El aspecto vive en `styles/layout/app-shell-theme-light.css` (`app-topbar*`, `ds-conectado`).
 */

import type { FC, ReactNode } from "react";

import logoQuito from "../../assets/logo_quito.png";

type TopbarProps = {
  /** A la izquierda, antes de la marca: el botón del menú lateral. */
  inicio?: ReactNode;
  /** Hay una sesión válida: muestra «Conectado». */
  conectado: boolean;
  /** A la derecha: la campana y el perfil. */
  fin?: ReactNode;
};

const Topbar: FC<TopbarProps> = ({ inicio, conectado, fin }) => (
  <header className="app-topbar">
    {inicio}
    <div className="app-topbar-brand">
      <img src={logoQuito} alt="" aria-hidden="true" className="app-topbar-brand-logo" />
      <span className="flex min-w-0 flex-col">
        <span className="app-topbar-brand-nombre">SIGOC</span>
        <span className="app-topbar-brand-subtitulo">Sistema de Gestión Orden y Control</span>
      </span>
    </div>
    <div className="app-topbar-fin">
      {conectado && (
        <span className="ds-conectado">
          <span className="ds-conectado-punto" aria-hidden="true" />
          Conectado
        </span>
      )}
      {fin}
    </div>
  </header>
);

export default Topbar;
