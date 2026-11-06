/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Barra de navegación
 * Archivo: UserProfileButton.tsx
 * Responsabilidad: Botón de la barra superior que muestra quién está en la sesión (nombre, rol y
 *                  avatar con sus iniciales) y abre el panel de perfil.
 * Desarrollador: Johan Freire · adaptado por Jose Sosa
 * Fecha: 2026-11-06
 *
 * TODO EL BLOQUE ES EL BOTÓN (2026-11-06). Antes era un `<div onClick>` con el avatar: no se
 * alcanzaba con el teclado ni anunciaba que abre un menú. Ahora nombre, rol y avatar están dentro
 * de un `<button>` con `aria-haspopup` y `aria-expanded`, así que el área de clic es el bloque
 * entero. Por debajo de `md` solo se ve el avatar.
 *
 * COLOR: el texto va en `--app-shell-chrome-fg` (claro sobre el azul de la barra en los dos temas)
 * y el rol al 75 % con `color-mix`, no con `opacity-75`, que el lint prohíbe sobre texto. Medido
 * sobre #20347d queda cerca de 7:1.
 */
import { type FC } from "react";

import { useRolesDeSesion } from "../../hooks/useRolesDeSesion.ts";
import { useUser } from "../../hooks/useUser.ts";

type PerfilUsuarioBotonProps = {
  onClick: () => void;
  /** Si el panel de perfil está abierto (`aria-expanded`). */
  abierto: boolean;
};

/** Iniciales de las dos primeras palabras («Doris Villavicencio» → «DV»). */
const iniciales = (nombre: string): string =>
  nombre
    .split(" ")
    .filter(Boolean)
    .map((palabra) => palabra[0])
    .join("")
    .toUpperCase()
    .substring(0, 2) || "U";

const UserProfileButton: FC<PerfilUsuarioBotonProps> = ({ onClick, abierto }) => {
  const { user } = useUser();
  const { principal, todos } = useRolesDeSesion();
  const nombre = user?.usuFullName ?? "";
  // Con varios roles se muestra el principal y el `title` los dice todos.
  const rolesEnTitulo = todos.length > 1 ? todos.join(" · ") : undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="menu"
      aria-expanded={abierto}
      aria-label={
        nombre
          ? `Perfil de ${nombre}${todos.length ? ` · ${todos.join(" · ")}` : ""}`
          : "Perfil"
      }
      className="ml-2 flex min-w-0 cursor-pointer items-center gap-3 rounded-full py-1 pr-1 pl-1 text-right transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--app-shell-chrome-fg)] md:pl-3"
    >
      {nombre && (
        <span className="hidden min-w-0 flex-col items-end leading-tight md:flex">
          <span
            className="max-w-[18rem] truncate text-sm font-semibold text-[color:var(--app-shell-chrome-fg)]"
            title={nombre}
          >
            {nombre}
          </span>
          {principal && (
            <span
              className="max-w-[18rem] truncate text-xs text-[color:color-mix(in_srgb,var(--app-shell-chrome-fg)_75%,transparent)]"
              title={rolesEnTitulo}
            >
              {principal}
            </span>
          )}
        </span>
      )}
      <span className="avatar avatar-online avatar-placeholder shrink-0">
        {/* `span` y no `div` (dentro de un botón solo cabe contenido de frase): el tamaño se fija
            a mano porque los estilos de daisyUI apuntan a `.avatar > div`. */}
        <span className="bg-primary text-primary-content flex h-8 w-8 items-center justify-center rounded-full">
          <span className="text-xs">{iniciales(nombre)}</span>
        </span>
      </span>
    </button>
  );
};

export default UserProfileButton;
