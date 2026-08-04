/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Partes del menu
 * Archivo: MenuDropdownParts.tsx
 * Responsabilidad: Proveer los diferentes componentes que formará parte del menu principal del navbar
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 */
import { NavLink, useLocation } from "react-router-dom";
import Iconos from "../common/Iconos";
import logoQuito from "../../assets/logo_quito.png";
import type { FC } from "react";
import {
  shellNavigationItems,
  type NavigationItem,
} from "../../config/navigation";
import { useUser } from "../../hooks/useUser";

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

// Cabecera del menu
const Header = () => (
  <div className="app-sidebar-header">
    <div className="app-sidebar-brand">
      <div className="app-sidebar-brand-logo-wrap">
        <img
          src={logoQuito}
          alt="Logo Quito"
          className="app-sidebar-brand-logo"
        />
      </div>

      <div className="app-sidebar-brand-copy">
        <p className="app-sidebar-title app-sidebar-brand-acronym">SIGOC</p>
        <h2 className="app-sidebar-title app-sidebar-brand-name">
          <span className="block">Sistema de Gestión</span>
          <span className="block">Orden y Control</span>
        </h2>
      </div>
    </div>
  </div>
);

type ContentProps = {
  onNavigate?: () => void;
};

//Contenido del menu desplegable
//TODO: Utilizar las rutas que configuremos para presentar los menus disponibles??
const Content: FC<ContentProps> = ({ onNavigate }) => {
  const { user } = useUser();
  const { pathname } = useLocation();

  // Un ítem es visible si no restringe roles, o si el rol actual está permitido.
  const puedeVer = (item: NavigationItem) =>
    !item.allowedRoles ||
    (user != null && item.allowedRoles.includes(user.rolCode));

  const visibleMenuItems = shellNavigationItems
    .filter(puedeVer)
    .map((item) => ({
      ...item,
      children: item.children?.filter(puedeVer),
    }))
    .filter((item) => (item.children ? item.children.length > 0 : true));

  if (visibleMenuItems.length === 0) {
    return (
      <div className="app-sidebar-empty">
        No hay opciones de navegacion disponibles para este usuario.
      </div>
    );
  }

  return (
    <ul className="app-sidebar-menu app-sidebar-menu-list menu">
      {visibleMenuItems.map((item) => {
        const hasActiveChild = item.children?.some((subitem) =>
          isPathActive(
            pathname,
            resolveNavigationPath(subitem.path, item.path),
          ),
        );

        return (
          <li
            key={item.id}
            className="app-sidebar-group rounded-[1.35rem] border border-transparent bg-base-200 p-1.5"
          >
            {item.children ? (
              <details
                open={hasActiveChild || item.defaultOpen}
                className="app-sidebar-details"
              >
                <summary
                  className={[
                    "app-sidebar-summary",
                    hasActiveChild ? "app-sidebar-summary-current" : "",
                  ].join(" ")}
                >
                  <span className="app-sidebar-summary-main">
                    <span className="app-sidebar-summary-leading">
                      <Iconos
                        nombre={item.icon}
                        estilo="text-current"
                      />
                    </span>
                    <span className="app-sidebar-summary-label">
                      {item.label}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="app-sidebar-summary-icon"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M7.5 5.5L12 10L7.5 14.5"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </summary>
                {item.children.map((subitem) => (
                  <ul
                    key={subitem.id}
                    className="app-sidebar-sublist"
                  >
                    <li>
                      <NavLink
                        to={subitem.path || item.path}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          [
                            "app-sidebar-link app-sidebar-subitem-link",
                            isActive
                              ? "menu-active app-sidebar-subitem-active"
                              : "",
                          ].join(" ")
                        }
                      >
                        <Iconos
                          nombre={subitem.icon}
                          estilo="text-current"
                        />
                        {subitem.label}
                      </NavLink>
                    </li>
                  </ul>
                ))}
              </details>
            ) : (
              <NavLink
                to={item.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  [
                    "app-sidebar-link app-sidebar-root-link",
                    isActive ? "menu-active" : "",
                  ].join(" ")
                }
              >
                <Iconos
                  nombre={item.icon}
                  estilo="text-current"
                />
                {item.label}
              </NavLink>
            )}
          </li>
        );
      })}
    </ul>
  );
};

// Pie del menu para evaluar si se alcanza a poner opciones de configuracion
const Footer = () => null;

export { Header, Content, Footer };
