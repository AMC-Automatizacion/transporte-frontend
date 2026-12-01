/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Design System de Ejecución · estructura
 * Archivo: AppShell.tsx
 * Responsabilidad: El armazón de la aplicación: barra superior a todo el ancho, menú lateral navy
 *                  (fijo desde `lg` o flotante) y el contenido sobre el fondo de la AMC.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 05 del DS. Solo pinta: cuándo está abierto el menú, si va plegado y qué hace Esc lo decide
 * `layouts/MainLayout.tsx`.
 *   · El marco mide una pantalla y solo `<main>` se desplaza (`app-shell-layout.css`).
 *   · «Saltar al contenido» es el primer enfocable: no se recorre el menú en cada pantalla.
 *   · Plegado, la columna del menú mide 0 y queda vacía: no hay un segundo menú oculto al que
 *     llegue el foco. El menú flotante (móvil, o plegado) entra desde la izquierda sobre un velo.
 */

import type { FC, ReactNode, Ref } from "react";

type AppShellProps = {
  /** La barra superior (`Navbar`). */
  barraSuperior: ReactNode;
  /** El menú de la columna fija; `null` cuando va plegado. */
  menuFijo: ReactNode | null;
  /** El menú del panel flotante. */
  menuFlotante: ReactNode;
  /** El menú está abierto (columna desde `lg`, o panel flotante). */
  menuAbierto: boolean;
  /** El menú va plegado en esta pantalla: solo flotante, también desde `lg`. */
  plegado: boolean;
  onCerrarMenu: () => void;
  /** `id` y referencia del panel flotante (el botón del menú lo controla). */
  idMenuFlotante: string;
  refMenuFlotante?: Ref<HTMLDivElement>;
  children: ReactNode;
};

const AppShell: FC<AppShellProps> = ({
  barraSuperior,
  menuFijo,
  menuFlotante,
  menuAbierto,
  plegado,
  onCerrarMenu,
  idMenuFlotante,
  refMenuFlotante,
  children,
}) => {
  const columnaAbierta = menuAbierto && !plegado;
  return (
    <div className="app-shell-frame bg-system relative overflow-hidden bg-base-200 text-base-content">
      <a href="#contenido-principal" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-field focus:bg-base-100 focus:px-4 focus:py-2 focus:font-semibold focus:text-base-content focus:shadow-pop">
        Saltar al contenido
      </a>
      <div className="app-shell-overlay pointer-events-none absolute inset-0" />
      <div className="app-shell-frame relative z-10 flex min-h-full flex-col overflow-hidden">
        {barraSuperior}
        <div
          className={`app-shell-cuerpo flex lg:grid lg:transition-[grid-template-columns] lg:duration-460 lg:ease-[cubic-bezier(0.16,1,0.3,1)] ${
            columnaAbierta
              ? "lg:grid-cols-[var(--app-sidebar-width)_minmax(0,1fr)]"
              : "lg:grid-cols-[0rem_minmax(0,1fr)]"
          }`}
        >
          <div className="hidden h-full min-h-0 overflow-hidden lg:block" data-barra-fija={plegado ? undefined : ""}>
            {menuFijo}
          </div>

          <div
            className={`fixed inset-0 z-40 transition-opacity duration-420 ease-[cubic-bezier(0.16,1,0.3,1)] ${plegado ? "" : "lg:hidden"} ${
              menuAbierto ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <button
              type="button"
              aria-label="Cerrar menú lateral"
              className="app-menu-flotante-velo absolute inset-0"
              onClick={onCerrarMenu}
            />
            <div
              ref={refMenuFlotante}
              id={idMenuFlotante}
              className={`absolute inset-y-0 left-0 w-sidebar max-w-[calc(100vw-1rem)] transition-transform duration-460 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                menuAbierto ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              {menuFlotante}
            </div>
          </div>

          <main id="contenido-principal" tabIndex={-1} className="app-shell-main-content px-4 py-6 md:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

export default AppShell;
