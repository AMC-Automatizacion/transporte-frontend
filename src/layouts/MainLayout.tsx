/**
 * App: Cuadro de Colores
 * Módulo: N/A
 * Feature: Layout principal
 * Archivo: MainLayout.tsx
 * Responsabilidad: Montar el armazón (`ui/AppShell`) con la barra superior, el menú lateral y el
 *                  contenido, y decidir cuándo el menú está abierto o plegado.
 * Desarrollador: Johan Freire
 * Fecha: 2026-03-19
 * Modificado: 2026-11-26 — Design System de Ejecución: el aspecto pasa a `ui/AppShell` (barra
 *   superior a todo el ancho y menú navy debajo). Se retiró `RutaActualProvider` (D10: sin migas de
 *   pan en la barra superior).
 * Modificado: 2026-11-26 — entrega 3a: el contenido va dentro de `LimiteDeError` (página 500).
 */
import { useEffect, useRef, useState, type FC } from "react";
import { Outlet, useLocation } from "react-router-dom";

import AvisoPersonalPendiente from "../components/jornada/AvisoPersonalPendiente.tsx";
import LimiteDeError from "../components/common/LimiteDeError.tsx";
import Navbar from "../components/navbar/Navbar.tsx";
import Sidebar from "../components/navbar/Sidebar.tsx";
import AppShell from "../components/ui/AppShell.tsx";
import { CentroDescargasProvider } from "../providers/CentroDescargasProvider.tsx";
import { ID_BOTON_MENU, ID_MENU_FLOTANTE, useBarraPlegada } from "../hooks/useBarraPlegada.ts";

const menuAbiertoAlEntrar = () => {
  if (typeof window === "undefined") {
    return true;
  }
  return window.matchMedia("(min-width: 1024px)").matches;
};

const MainLayout: FC = () => {
  /*
    BARRA PLEGADA EN MIS OPERATIVOS Y REGISTRO (2026-10-13, opción B). Bajo su umbral esas pantallas
    no reservan columna para el menú: se abre como menú flotante —el mismo del móvil— desde el
    botón «Menú». Al entrar se pliega (cerrado); al salir vuelve al estado de siempre según el ancho.
  */
  const { pathname } = useLocation();
  const plegada = useBarraPlegada(pathname);
  const panelFlotante = useRef<HTMLDivElement>(null);

  const [menuAbierto, setMenuAbierto] = useState<boolean>(() => !plegada && menuAbiertoAlEntrar());

  // Se ajusta durante el render al cambiar `plegada` (patrón «estado previo» de React), no en un
  // efecto: así no hay un render intermedio con el menú abierto encima de la tabla.
  const [plegadaPrevia, setPlegadaPrevia] = useState(plegada);
  if (plegadaPrevia !== plegada) {
    setPlegadaPrevia(plegada);
    setMenuAbierto(plegada ? false : menuAbiertoAlEntrar());
  }

  // Al abrirse plegado, el foco entra en el menú; Esc lo cierra y devuelve el foco al botón.
  useEffect(() => {
    if (!plegada || !menuAbierto) return undefined;
    panelFlotante.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled])")
      ?.focus();
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key !== "Escape") return;
      setMenuAbierto(false);
      document.getElementById(ID_BOTON_MENU)?.focus();
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [plegada, menuAbierto]);

  const cerrarMenu = () => setMenuAbierto(false);

  return (
    // El centro de descargas de Reportes (2026-11-10): un solo sondeo para la campana y la pantalla.
    <CentroDescargasProvider>
      <AppShell
        barraSuperior={
          <Navbar
            isSidebarOpen={menuAbierto}
            onToggleSidebar={() => setMenuAbierto((actual) => !actual)}
            menuPlegado={plegada}
          />
        }
        menuFijo={plegada ? null : <Sidebar />}
        menuFlotante={<Sidebar className="rounded-r-panel" onNavigate={cerrarMenu} />}
        menuAbierto={menuAbierto}
        plegado={plegada}
        onCerrarMenu={cerrarMenu}
        idMenuFlotante={ID_MENU_FLOTANTE}
        refMenuFlotante={panelFlotante}
      >
        {/*
          VA EN EL MARCO PARA QUE SE VEA EN TODAS LAS PANTALLAS (ALV-08): si solo apareciera en la
          pantalla a la que hay que entrar para verlo, no avisaría de nada. El propio componente
          decide si le toca pintarse; para quien no participa devuelve `null` sin pedir nada.
        */}
        <AvisoPersonalPendiente />
        {/* Un error inesperado al dibujar la pantalla muestra la página 500 sin tirar el armazón;
            al cambiar de ruta el límite vuelve a intentar. */}
        <LimiteDeError claveReinicio={pathname}>
          <Outlet />
        </LimiteDeError>
      </AppShell>
    </CentroDescargasProvider>
  );
};

export default MainLayout;
