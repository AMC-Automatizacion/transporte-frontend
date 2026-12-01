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
 * Modificado: 2026-11-26 — Design System de Ejecución: la barra es `ui/Topbar` (navy de 60 px, marca
 *   «SIGOC» y «Conectado» derivado de la sesión, D9). Sin migas de pan (D10): se retiró la ruta actual.
 * Modificado: 2026-11-26 — entrega 3a: la campana vuelve a verse (el número de avisos tapaba el
 *   icono; ahora va en la esquina, `app-topbar-contador`), su panel mide los 380 px del DS y los dos
 *   paneles toman sus medidas de `styles/layout/app-shell-theme-light.css`, sin estilos sueltos.
 */
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import MenuDropdown from "./MenuDropdown.tsx";
import UserInfoPerfil from "../common/UserInfoPerfil.tsx";
import TodasLasNotificaciones from "./TodasLasNotificaciones.tsx";
import type { PanelCampana } from "../../interfaces/Aprobacion.ts";
import { useCampana } from "../../hooks/useCampana.ts";
import { useUser } from "../../hooks/useUser.ts";
import Dropdown from "../ui/Dropdown.tsx";
import NotificationsPopover from "../ui/NotificationsPopover.tsx";
import Topbar from "../ui/Topbar.tsx";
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
  const navegar = useNavigate();
  const { user, estado, cerrarSesion } = useUser();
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

  const alertProps = {
    variante: "panel" as const,
    botonBarra: {
      label:
        pendientes > 0 ? `Notificaciones: ${pendientes} sin leer` : "Notificaciones",
      // excepción D6: botón de icono del armazón (barra superior); su aspecto vive en la hoja del armazón.
      estilos: "app-topbar-icon-button btn btn-ghost btn-square",
      // `as const` para que no se ensanche a `string` al pasar por la variable.
      icono: "notificaciones" as const,
      indicativo: { activo: pendientes > 0, cantidad: pendientes },
    },
    // 380 px (DS, sección 19), blanco y sin desplazamiento propio: el cuerpo decide qué se desplaza.
    menuClassName: "app-alert-panel",
    altoMaximo: ALTO_MAXIMO_CAMPANA,
    renderItem: ([panel]: PanelCampana[]) => (
      <NotificationsPopover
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
    // «panel»: contenido propio, sin la lista `menu` de daisyUI que había que anular a mano.
    variante: "panel" as const,
    items: itemsPerfil,
    menuClassName: "app-profile-panel",
    renderItem: (items: PerfilItem[]) => (
      <>
        {/* CABECERA DEL PANEL: quién es y con qué rol entró. Solo tema claro (2026-11-26, D1). */}
        <li>
          <UserInfoPerfil />
        </li>

        <li>
          <ul className="app-profile-panel-list">
            {items.map((item, index) => (
              <li
                key={item.label}
                className={index === 0 ? "app-profile-panel-list-start" : undefined}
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
      <Topbar
        inicio={<MenuDropdown open={isSidebarOpen} onToggle={onToggleSidebar} plegado={menuPlegado} />}
        // «Conectado» mientras la sesión es válida (D9): no hace ninguna consulta propia.
        conectado={estado === "conSesion" && user !== null}
        fin={
          <>
            {/* La campana y, después, el bloque nombre/rol + avatar que abre el panel de perfil. */}
            <Dropdown {...alertProps} items={[campana.panel]} />
            <Dropdown {...propsPerfil} />
          </>
        }
      />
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
