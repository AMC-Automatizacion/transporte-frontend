/**
 * Microservicio: resolucion
 * M�dulo: N/A
 * Feature: Barra de navegaci�n
 * Archivo: Navbar.tsx
 * Responsabilidad: Presentar todas las funcionalidades de una barra de navegaci�n convencional
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 */

import MenuDropdown from "./MenuDropdown";
import SubMenuDropdown from "../common/SubMenuDropdown";
import Iconos from "../common/Iconos";
import AlertList from "./AlertList";
// import { useEffect, useState } from "react";
import { useState } from "react";
import type { Alert } from "../../interfaces/Alert";
// import { AlertService } from "../../services/AlertService";
import { useTheme } from "../../hooks/useTheme";
import SelectorRolPruebas from "./SelectorRolPruebas";
// import { Header, Content, Footer } from "./MenuDropdownParts";

type NavbarProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
};

export default function Navbar({
  isSidebarOpen,
  onToggleSidebar,
}: NavbarProps) {
  // const [alerts, setAlerts] = useState<Alert[]>([]);
  const [alerts] = useState<Alert[]>([]);
  // const [totalAlerts, setTotalAlerts] = useState<number>(0);
  const [totalAlerts] = useState<number>(0);
  const { theme, setTheme } = useTheme();
  const isDarkTheme = theme === "dark";

  //Efecto que consulta las alertas del sistema para presentarlas en el submenu que las presenta
  //TODO: Validar por usuario
  //TODO: Evaluar la modalidad de consulta de avisos, setInterval?? Websocket??
  //TODO: Implementar esta funcionalidad en un hook por separado, useAvisosPolling??
  //DISABLED: Waiting for backend endpoint implementation at GET /alert/{userId}
  // useEffect(() => {
  //   const getAlerts = () => {
  //     AlertService.getUnreadAlerts(1)
  //       .then((data) => {
  //         setAlerts(data.alerts || []);
  //         setTotalAlerts(data.totalAlerts || 0);
  //       })
  //       .catch((error) => {
  //         console.error('Failed to load alerts:', error);
  //         setAlerts([]);
  //         setTotalAlerts(0);
  //       });
  //   };
  //   getAlerts();

  //   const interval = setInterval(getAlerts, 10000);
  //   return () => clearInterval(interval);
  // }, []);

  const alertProps = {
    botonProps: {
      estilos:
        "app-topbar-icon-button btn btn-ghost btn-circle text-primary hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary focus-visible:outline-none active:bg-primary/10 active:text-primary",
      icono: "notificaciones",
      deshabilitado: false,
      indicativo: { activo: true, cantidad: totalAlerts },
    },
    menuClassName:
      "app-shell-overlay-panel app-alert-panel mt-4 w-[24rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl p-0",
    renderItem: (items: Alert[]) => <AlertList items={items} />,
  };

  //Objeto de configuraci�n para presentaci�n del submenu de las opciones del perfil
  type PerfilItem = {
    label: string;
    onClick?: () => void;
  };

  //TODO: Mover estas configuraciones a archivos de configuracion por separado
  const itemsPerfil: PerfilItem[] = [
    {
      label: "Acerca de",
    },
    {
      label: "Cambiar Contraseña",
    },
    {
      label: "Cerrar Sesión",
      onClick: () => { },
    },
    {
      label: "Versión",
    },
  ];

  const propsPerfil = {
    items: itemsPerfil,
    menuClassName:
      "app-shell-overlay-panel app-profile-panel mt-4 w-[18rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl p-0",
    renderItem: (items: PerfilItem[]) => (
      <>
        <li className="!m-0 !list-none !p-0">
          <div className="app-profile-panel-theme">
            <div className="app-profile-panel-theme-copy">
              <p className="app-profile-panel-theme-label">Tema</p>
              <p className="app-profile-panel-theme-value">
                {isDarkTheme ? "Oscuro" : "Claro"}
              </p>
            </div>
            <button
              type="button"
              aria-label={
                isDarkTheme ? "Cambiar a tema claro" : "Cambiar a tema oscuro"
              }
              aria-pressed={isDarkTheme}
              onClick={() => setTheme(isDarkTheme ? "light" : "dark")}
              data-state={isDarkTheme ? "dark" : "light"}
              className="app-profile-panel-switch"
            >
              <span className="sr-only">Cambiar tema</span>
              <span
                aria-hidden="true"
                className="app-profile-panel-switch-mark app-profile-panel-switch-mark-light"
              >
                <Iconos
                  nombre="temaClaro"
                  estilo="app-profile-panel-switch-mark-icon"
                />
              </span>
              <span
                aria-hidden="true"
                className="app-profile-panel-switch-mark app-profile-panel-switch-mark-dark"
              >
                <Iconos
                  nombre="temaOscuro"
                  estilo="app-profile-panel-switch-mark-icon"
                />
              </span>
              <span
                aria-hidden="true"
                className="app-profile-panel-switch-thumb"
              >
                <Iconos
                  nombre={isDarkTheme ? "temaOscuro" : "temaClaro"}
                  estilo="app-profile-panel-switch-thumb-icon"
                />
              </span>
            </button>
          </div>
        </li>

        <li className="!m-0 !list-none !p-0">
          <ul className="app-profile-panel-list">
            {items.map((item, index) => (
              <li
                key={item.label}
                className={`app-profile-panel-item-shell !m-0 !list-none !p-0 ${index === 0 ? "app-profile-panel-list-start" : ""
                  }`}
              >
                <button
                  type="button"
                  onClick={item.onClick}
                  aria-disabled={item.onClick ? undefined : true}
                  className="app-profile-panel-item"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </li>
      </>
    ),
  };

  return (
    <>
      <div className="app-topbar navbar sticky top-0 z-30 min-h-16 border-b border-base-300 bg-base-100 px-4 text-base-content shadow-[0_8px_24px_rgba(15,23,42,0.10)] backdrop-blur md:px-6">
        {/* Botón del menú desplegable */}
        <div className="navbar-start gap-2">
          <MenuDropdown
            open={isSidebarOpen}
            onToggle={onToggleSidebar}
          />
        </div>
        {/* Título del navbar */}
        <div className="navbar-center">
          <a className="app-topbar-brand text-xl font-bold tracking-wide text-primary">
            SIGOC
          </a>
        </div>
        {/* Botones finales para alertas y perfil de usuario */}
        <div className="navbar-end gap-1">

          {/* Selector de rol (modo prueba, mientras no haya login real) */}
          <SelectorRolPruebas />

          {/* Botón para visualización rápida de alertas del usuario */}
          <SubMenuDropdown
            {...alertProps}
            items={alerts}
          />

          {/* Botón para visualización del estado del perfil de usuario que está logeado */}
          <SubMenuDropdown {...propsPerfil} />
        </div>
      </div>

      {/* Sidebar desplegable */}
      {/* {isSidebarOpen && (
        <div className="flex">
          <div 
            className="fixed inset-0 top-16 bg-black/20 z-10"
            onClick={onToggleSidebar}
          ></div>
          <aside className="app-sidebar fixed top-16 left-0 h-[calc(100vh-4rem)] z-50 flex flex-col overflow-hidden">
            <div className="app-shell-sidebar-scroll flex flex-col">
              <Header />
              <Content onNavigate={onToggleSidebar} />
            </div>
            <div className="mt-auto">
              <Footer />
            </div>
          </aside>
        </div>
      )} */}
    </>
  );
}
