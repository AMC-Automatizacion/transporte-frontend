/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Partes del menu
 * Archivo: MenuDropdownParts.tsx
 * Responsabilidad: Proveer los diferentes componentes que formará parte del menu principal del navbar
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-11-26 — Design System de Ejecución (sección 05): la marca pasó a la barra
 *   superior (`ui/Topbar`) y cada grupo es un rótulo en mayúsculas que sigue plegando su lista.
 */
import { NavLink, useLocation } from "react-router-dom";
import Iconos from "../common/Iconos.tsx";
import type { FC } from "react";
import {
  shellNavigationItems,
  type NavigationItem,
} from "../../config/navigation.ts";
import { useUser } from "../../hooks/useUser.ts";
import { tieneRol } from "../../hooks/usePermiso.ts";
import { useFechaDafContexto } from "../../context/FechaDafContext.tsx";

const resolveNavigationPath = (path: string, parentPath = "") => {
  const resolvedPath = path || parentPath;

  if (!resolvedPath) {
    return "";
  }

  if (resolvedPath.startsWith("/")) {
    return resolvedPath;
  }

  return `/home/${resolvedPath}`;
};

const isPathActive = (pathname: string, path: string) => {
  if (!path) {
    return false;
  }

  return pathname === path || pathname.startsWith(`${path}/`);
};

type ContentProps = {
  onNavigate?: () => void;
};

//Contenido del menu desplegable
//TODO: Utilizar las rutas que configuremos para presentar los menus disponibles??
const Content: FC<ContentProps> = ({ onNavigate }) => {
  const { user } = useUser();
  const { pathname } = useLocation();
  // La fecha de trabajo compartida de la DAF: sus enlaces la llevan para no perderla (2026-10-06).
  const fechaDaf = useFechaDafContexto();

  /**
   * PER-07 · los ítems ajenos se muestran ATENUADOS, NO OCULTOS.
   *
   * Hasta M-21 se filtraban, y eso contradice la regla: el usuario tiene que comprender
   * que la opción existe y no le corresponde. Un menú que cambia de tamaño según el
   * perfil hace pensar que la aplicación es distinta para cada quien, y quien busca
   * «Matriz Consolidada» sin encontrarla acaba preguntando por teléfono.
   *
   * Ver docs/FASE5-diseno-interfaz.md §3.2.
   */
  const puedeEntrar = (item: NavigationItem) =>
    (!item.requiredPermissions ||
      (user != null &&
        item.requiredPermissions.some((permiso) =>
          user.permisos.includes(permiso),
        ))) &&
    // Rol exigido además del permiso (Órdenes de servicio → DIRECTOR, igual que la ruta).
    (!item.requiredRoles ||
      (user != null && tieneRol(user.rolCodes, item.requiredRoles)));

  /**
   * Un grupo es útil cuando ALGO de dentro es alcanzable.
   *
   * SE MIRA A LOS HIJOS Y NO AL PROPIO GRUPO. La cabecera no es un destino —es el tirador
   * de un `<details>`— así que lo que decide si sirve es si hay algo dentro que abrir.
   * Con `allowedRoles` del grupo bastaría hoy, porque coincide con el de sus hijos, pero
   * el día que un grupo tenga hijos de roles distintos esa comprobación mentiría.
   *
   * HASTA HOY LA CABECERA NO COMPROBABA NADA. Los hijos sí se atenuaban, pero
   * «Administración» se pintaba a plena opacidad para cualquiera: un Director la veía
   * igual que un Administrador y solo al desplegarla descubría que las cinco opciones
   * estaban apagadas. Detectado el 2026-08-20 al entrar con Dirección y Operativos.
   */
  const grupoUtil = (item: NavigationItem) =>
    item.children ? item.children.some(puedeEntrar) : puedeEntrar(item);
  /*
   * LO QUE EL PERFIL NO ABRE SE OCULTA, NO SE ATENÚA (2026-10-06, decisión del negocio para TODO el
   * menú). Antes se pintaba apagado con su explicación; ahora un grupo sin ninguna opción alcanzable
   * desaparece entero, y dentro de un grupo solo quedan las opciones que el perfil puede abrir. La
   * ruta sigue protegida igual (RutaProtegida): esto solo deja de ofrecer lo que daría 403.
   */
  const menuItems = shellNavigationItems.filter(grupoUtil);

  /**
   * Destino del enlace: en los grupos de la DAF lleva la fecha de trabajo compartida, salvo el hijo
   * que no depende de ninguna jornada (`sinFechaDaf`, «Flota y garajes»).
   */
  const destino = (subitem: NavigationItem, grupo: NavigationItem): string => {
    const base = subitem.path || grupo.path;
    return grupo.conFechaDaf && !subitem.sinFechaDaf && fechaDaf ? `${base}?fecha=${fechaDaf}` : base;
  };

  return (
    <ul className="app-sidebar-menu">
      {menuItems.map((item) => (
        <li key={item.id} className="app-sidebar-group">
          {item.children ? (
            <details
              open={
                item.children.some((subitem) =>
                  isPathActive(pathname, resolveNavigationPath(subitem.path, item.path)),
                ) || item.defaultOpen
              }
              className="app-sidebar-details"
            >
              {/* El grupo es un rótulo en mayúsculas que pliega su lista (sección 05 del DS). */}
              <summary className="app-sidebar-summary">
                <span className="app-sidebar-summary-label">{item.label}</span>
                <span aria-hidden="true" className="app-sidebar-summary-icon">
                  <Iconos nombre="acordeon" />
                </span>
              </summary>
              <ul className="app-sidebar-sublist">
                {item.children.filter(puedeEntrar).map((subitem, indice) => [
                  /*
                    DIVISOR (2026-10-08): una línea fina, sin texto, antes del ítem que lo pide
                    («Flota…» en «Transporte · DAF»). No se pinta si no hay nada visible antes.
                  */
                  subitem.divisorAntes && indice > 0 ? (
                    <li key={`divisor-${subitem.id}`} role="separator" />
                  ) : null,
                  <li key={subitem.id}>
                    <NavLink
                      to={destino(subitem, item)}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `app-sidebar-link${isActive ? " app-sidebar-link-activo" : ""}`
                      }
                    >
                      <Iconos nombre={subitem.icon} estilo="text-current" />
                      {subitem.label}
                    </NavLink>
                  </li>,
                ])}
              </ul>
            </details>
          ) : (
            <NavLink
              to={item.path}
              onClick={onNavigate}
              className={({ isActive }) =>
                `app-sidebar-link${isActive ? " app-sidebar-link-activo" : ""}`
              }
            >
              <Iconos nombre={item.icon} estilo="text-current" />
              {item.label}
            </NavLink>
          )}
        </li>
      ))}
    </ul>
  );
};

export { Content };
