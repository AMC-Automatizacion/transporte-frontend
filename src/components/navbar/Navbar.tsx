/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Barra de navegación
 * Archivo: Navbar.tsx
 * Responsabilidad: Presentar la barra superior con avisos, nombre y rol de la sesión, tema y
 *                  selector de perfil.
 * Desarrollador: Johan Freire · adaptado por Jose Sosa
 * Fecha: 2026-08-04
 * Modificado: 2026-11-06 — nombre y rol junto al avatar (`UserProfileButton`), cabecera del panel con
 *   `UserInfoPerfil` e interruptor de tema restaurado.
 */
import { useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";

import MenuDropdown from "./MenuDropdown";
import SubMenuDropdown from "../common/SubMenuDropdown";
import Iconos from "../common/Iconos";
import UserInfoPerfil from "../common/UserInfoPerfil.tsx";
import AlertList from "./AlertList";
import type { Alert } from "../../interfaces/Alert";
import { useTheme } from "../../hooks/useTheme";
import { useUser } from "../../hooks/useUser";
import { RutaActualContext } from "../../context/RutaActualContext.tsx";
import { useCentroDescargas } from "../../hooks/useCentroDescargas.ts";
import { RUTA_CENTRO_LISTOS } from "../../utils/reportes.util.ts";

type NavbarProps = {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  /** Barra plegada en esta pantalla (Mis operativos bajo 1700 px): el botón dice «Menú». */
  menuPlegado?: boolean;
};

export default function Navbar({
  isSidebarOpen,
  onToggleSidebar,
  menuPlegado = false,
}: NavbarProps) {
  // Los canales de notificación (NOT-01 a NOT-07) están pendientes de definición del
  // negocio, así que la campana no consulta nada todavía y la lista llega vacía.
  // Ver docs/implementacion/PENDIENTES-VALIDACION.md y
  // docs/FASE2-documentacion-funcional.md §18.
  const alerts: Alert[] = [];
  const totalAlerts = 0;
  const { theme, setTheme } = useTheme();
  /**
   * REPORTES LISTOS (2026-11-10). Para quien tiene reportes (por ahora, la Dirección), la campana
   * cuenta los reportes de segundo plano listos que aún no vio y lleva al centro de descargas
   * filtrado en «Listos». Para los demás roles sigue como estaba.
   */
  const reportes = useCentroDescargas();
  const { ruta } = useContext(RutaActualContext);
  const navegar = useNavigate();
  const { cerrarSesion } = useUser();
  /**
   * Evita el doble cierre, que pide el contrato compartido.
   *
   * Sin esto, dos clics seguidos lanzan dos POST de cierre y la segunda respuesta puede
   * llegar despues de la redireccion, con la cookie ya borrada. Se ignora el segundo en
   * lugar de deshabilitar el boton: el menu se cierra al pulsar y el usuario no vuelve a
   * verlo, asi que un estado deshabilitado no se llegaria a percibir.
   */
  const cerrando = useRef(false);
  const cerrarUnaVez = () => {
    if (cerrando.current) return;
    cerrando.current = true;
    void cerrarSesion();
  };
  const isDarkTheme = theme === "dark";

  const alertProps = {
    botonBarra: {
      label: "Alertas",
      // excepción D6: botón redondo del armazón (barra superior), con su estilo propio.
      estilos:
        "app-topbar-icon-button btn btn-ghost btn-circle text-primary hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary focus-visible:outline-none active:bg-primary/10 active:text-primary",
      // `as const` para que no se ensanche a `string` al pasar por la variable.
      icono: "notificaciones" as const,
      indicativo: { activo: true, cantidad: totalAlerts },
    },
    menuClassName:
      "app-shell-overlay-panel app-alert-panel mt-4 w-[24rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl p-0",
    renderItem: (items: Alert[]) => <AlertList items={items} />,
  };

  // Opciones del submenú de perfil.
  type PerfilItem = {
    label: string;
    onClick?: () => void;
  };

  /**
   * CERRAR SESIÓN LLEGÓ CON LA IDENTIDAD REAL (etapa E12). Hasta entonces no existía
   * porque no había sesión que cerrar: el perfil se elegía en un desplegable de pruebas,
   * retirado junto con este cambio.
   *
   * CAMBIAR LA CONTRASEÑA NO SE INCORPORA, y es deliberado: se hace en el portal
   * institucional. Ofrecerlo aquí sugeriría que este módulo custodia credenciales, que
   * es justo lo que el patrón de cookie existe para evitar.
   */
  const itemsPerfil: PerfilItem[] = [
    {
      label: "Acerca de",
    },
    {
      label: "Versión",
    },
    {
      label: "Cerrar sesión",
      onClick: cerrarUnaVez,
    },
  ];

  const propsPerfil = {
    items: itemsPerfil,
    menuClassName:
      "app-shell-overlay-panel app-profile-panel mt-4 w-[18rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl p-0",
    renderItem: (items: PerfilItem[]) => (
      <>
        {/*
          CABECERA DEL PANEL (2026-11-06): quién es y con qué rol entró (`UserInfoPerfil`) y la fila
          del tema, como en Ejecución, con sus mismas clases `app-profile-panel-theme*` y
          `app-profile-panel-switch*`. Ejecución apagó el modo oscuro (reunión del 2026-09-16);
          Transporte lo conserva por decisión del negocio desde el 2026-11-06:
          `MODO_OSCURO_HABILITADO` en providers/ThemeProvider.tsx está en true.
        */}
        <li className="!m-0 !list-none !p-0">
          <UserInfoPerfil />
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
            plegado={menuPlegado}
          />
        </div>
        {/* La ruta de la pantalla abierta (2026-11-10); sin ella, «SIGOC». */}
        <div className="navbar-center min-w-0">
          {ruta ? (
            <nav
              aria-label="Ruta actual"
              className="app-topbar-brand flex min-w-0 items-center gap-2 text-base font-semibold"
              data-ruta-actual
            >
              <span className="hidden truncate font-normal sm:inline">{ruta.modulo}</span>
              <span className="hidden font-normal sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate" aria-current="page">
                {ruta.titulo}
              </span>
            </nav>
          ) : (
            <a className="app-topbar-brand text-xl font-semibold tracking-wide text-primary">
              SIGOC
            </a>
          )}
        </div>
        {/* Botones finales para alertas y perfil de usuario */}
        {/* Campana · nombre y rol · avatar. El bloque nombre/rol + avatar abre el panel de perfil. */}
        <div className="navbar-end gap-1">
          {/* Botón para visualización rápida de alertas del usuario */}
          {reportes.habilitado ? (
            <button
              type="button"
              className={`${alertProps.botonBarra.estilos} relative`}
              title="Reportes listos"
              aria-label={
                reportes.centro.noVistos > 0
                  ? `Reportes listos: ${reportes.centro.noVistos} sin ver`
                  : "Reportes listos"
              }
              onClick={() => navegar(RUTA_CENTRO_LISTOS)}
              data-campana-reportes
            >
              <Iconos nombre="notificaciones" />
              {reportes.centro.noVistos > 0 && (
                <span
                  className="badge badge-warning badge-xs absolute top-0 right-0"
                  aria-hidden="true"
                >
                  {reportes.centro.noVistos > 9 ? "+9" : reportes.centro.noVistos}
                </span>
              )}
            </button>
          ) : (
            <SubMenuDropdown {...alertProps} items={alerts} />
          )}

          {/* Botón para visualización del estado del perfil de usuario que está logeado */}
          <SubMenuDropdown {...propsPerfil} />
        </div>
      </div>
    </>
  );
}
