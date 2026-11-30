/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Menu desplegable
 * Archivo: MenuDropdown.tsx
 * Responsabilidad: El botón de la barra superior que abre y cierra el menú lateral.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-11-26 — Design System de Ejecución: botón de icono de la barra navy (38 px,
 *   radio 10 px, `app-topbar-icon-button`).
 * Modificado: 2026-11-26 — los dos dibujos salen del mapa de iconos (`menu` y `cerrar`), no de
 *   SVG en línea.
 */

import Iconos from "../common/Iconos.tsx";
import { ID_BOTON_MENU, ID_MENU_FLOTANTE } from "../../hooks/useBarraPlegada.ts";

type MenuDropdownProps = {
  open: boolean;
  onToggle: () => void;
  /**
   * Barra plegada (2026-10-13): en Mis operativos y Registro, bajo su umbral, el menú es flotante y
   * el botón lleva el texto «Menú» a la vista para que se sepa dónde quedó la navegación.
   */
  plegado?: boolean;
};

const MenuDropdown = ({ open, onToggle, plegado = false }: MenuDropdownProps) => (
  <button
    type="button"
    id={ID_BOTON_MENU}
    aria-label={open ? "Cerrar menú lateral" : "Abrir menú lateral"}
    aria-expanded={open}
    aria-controls={plegado ? ID_MENU_FLOTANTE : undefined}
    // eslint-disable-next-line no-restricted-syntax -- botón del armazón (barra superior), con su estilo propio
    className={`app-topbar-icon-button btn ${plegado ? "gap-2 px-3" : "btn-square"}`}
    onClick={onToggle}
  >
    <Iconos nombre={open ? "cerrar" : "menu"} />
    {plegado && <span className="text-sm font-semibold">Menú</span>}
  </button>
);

export default MenuDropdown;
