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
 * Modificado: 2026-11-19 — ciclo de vida de la campana: el panel recibe `sinLeer` y `masAntiguas`
 *   del servidor y «Ver todas →» abre el cajón `TodasLasNotificaciones`.
 * Modificado: 2026-11-19 — prototipo «Notificaciones · operativos»: la campana usa la variante
 *   `panel` de `SubMenuDropdown` (sin la clase `menu` de daisyUI, que apilaba el encabezado y las
 *   pestañas), el panel ya no recibe `masAntiguas` y el cajón dice el nombre de la sesión.
 * Modificado: 2026-11-23 — panel compacto de la campana: 400 px de ancho, alto máximo
 *   `min(520px, 100vh − 120px)` (`altoMaximo`) y el panel del servidor en tres secciones.
 */
import { useContext, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import MenuDropdown from "./MenuDropdown";
import SubMenuDropdown from "../common/SubMenuDropdown";
import Iconos from "../common/Iconos";
import UserInfoPerfil from "../common/UserInfoPerfil.tsx";
import ListaCampana from "./ListaCampana.tsx";
import TodasLasNotificaciones from "./TodasLasNotificaciones.tsx";
import type { PanelCampana } from "../../interfaces/Aprobacion.ts";
import { useCampana } from "../../hooks/useCampana.ts";
import { useTheme } from "../../hooks/useTheme";
import { useUser } from "../../hooks/useUser";
import { RutaActualContext } from "../../context/RutaActualContext.tsx";
import { useCentroDescargas } from "../../hooks/useCentroDescargas.ts";
import { RUTA_CENTRO_LISTOS } from "../../utils/reportes.util.ts";
import { rutaDelAviso } from "../../utils/campana.util.ts";

/** El panel de la campana no crece con la cantidad: como mucho 520 px o el alto de la ventana − 120. */
const ALTO_MAXIMO_CAMPANA = (altoVentana: number): number => Math.min(520, altoVentana - 120);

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
  const { theme, setTheme } = useTheme();
  /**
   * REPORTES LISTOS (2026-11-10). Para quien tiene reportes (por ahora, la Dirección), la campana
   * cuenta los reportes de segundo plano listos que aún no vio y lleva al centro de descargas
   * filtrado en «Listos». Para los demás roles sigue como estaba.
   */
  const reportes = useCentroDescargas();
  /**
   * LA CAMPANA DEJA DE ESTAR VACÍA (2026-11-12). Los canales NOT-01 a NOT-07 siguen pendientes; el
   * primero que llega es la aprobación de la Jornada del Día (`GET /campana`): al Aprobador, los
   * envíos y retiros; a quien llena, las devoluciones y aprobaciones.
   *
   * UNA SOLA CAMPANA PARA TODOS (2026-11-13). Hasta hoy, quien tenía reportes (la Dirección) veía en
   * su lugar el botón del centro de descargas: no consultaba `GET /campana` y una cuenta con
   * DIRECTOR y DMIP Operativos nunca se enteraba de que le devolvieron la jornada. Ahora la campana
   * consulta siempre, y para quien tiene reportes suma «Reportes listos» como primera línea.
   */
  const campana = useCampana(true);
  /** «Todas las notificaciones» (2026-11-19): se monta en cada apertura, con la página 1. */
  const [todasAbierto, setTodasAbierto] = useState(false);
  const reportesSinVer = reportes.habilitado ? reportes.centro.noVistos : 0;
  const pendientes = campana.noLeidos + reportesSinVer;
  const { ruta } = useContext(RutaActualContext);
  const navegar = useNavigate();
  const { user, cerrarSesion } = useUser();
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
    variante: "panel" as const,
    botonBarra: {
      label:
        pendientes > 0 ? `Notificaciones: ${pendientes} sin leer` : "Notificaciones",
      // excepción D6: botón redondo del armazón (barra superior), con su estilo propio.
      estilos:
        "app-topbar-icon-button btn btn-ghost btn-circle text-primary hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary focus-visible:outline-none active:bg-primary/10 active:text-primary",
      // `as const` para que no se ensanche a `string` al pasar por la variable.
      icono: "notificaciones" as const,
      indicativo: { activo: pendientes > 0, cantidad: pendientes },
    },
    menuClassName:
      "app-shell-overlay-panel app-alert-panel mt-4 w-[25rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-card",
    altoMaximo: ALTO_MAXIMO_CAMPANA,
    renderItem: ([panel]: PanelCampana[]) => (
      <ListaCampana
        panel={panel}
        onVerTodas={() => setTodasAbierto(true)}
        reportesListos={reportes.habilitado ? reportesSinVer : null}
        onIrReportes={() => navegar(RUTA_CENTRO_LISTOS)}
        onIr={(aviso) => {
          // Marca leído el aviso y abre el Historial de su jornada (el enlace trae `historial=1`).
          void campana.marcarLeida(aviso.id);
          const ruta = rutaDelAviso(aviso);
          if (ruta) navegar(ruta);
        }}
        onMarcarLeidos={() => void campana.marcarTodas()}
      />
    ),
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
      <div className="app-topbar navbar sticky top-0 z-30 min-h-16 border-b border-base-300 bg-base-100 px-4 text-base-content shadow-lg backdrop-blur md:px-6">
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
          <SubMenuDropdown {...alertProps} items={[campana.panel]} />

          {/* Botón para visualización del estado del perfil de usuario que está logeado */}
          <SubMenuDropdown {...propsPerfil} />
        </div>
      </div>
      {todasAbierto && (
        <TodasLasNotificaciones
          abierto
          nombreUsuario={user?.usuFullName}
          onCerrar={() => setTodasAbierto(false)}
        />
      )}
    </>
  );
}
