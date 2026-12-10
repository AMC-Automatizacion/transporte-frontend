/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: Dropdown.tsx
 * Responsabilidad: El menú desplegable del sistema de diseño (la API de `SubMenuDropdown`, que queda
 *   como adaptador): el menú va en un PORTAL con posición fija para que no lo recorte el contenedor con
 *   desplazamiento, abre hacia abajo o hacia arriba según el espacio y limita su alto con desplazamiento
 *   interno. Superficie blanca con el filete de la línea, radio de tarjeta y sombra de capa (DS §19).
 * Desarrollador: Jose Sosa (sobre el original de Johan Freire, 2026-03-19)
 * Fecha: 2026-11-26
 *
 * DISPARADOR: `disparador` pinta el «⋮» de las filas con `<Button variante="secundario" tamano="sm">`
 * (o con texto, el «Más acciones» del pie del cajón); `botonBarra`, los iconos de la barra superior; sin
 * ninguno, el botón del perfil.
 *
 * TECLADO: al abrir, el foco pasa a la primera opción; las flechas, Inicio y Fin recorren las opciones;
 * Escape y Tab cierran y devuelven el foco al disparador, igual que elegir una opción.
 *
 * VARIANTE «panel» (la campana): el `<ul>` va sin la clase `menu` de daisyUI (que apilaba y centraba el
 * contenido), en columna y sin desplazamiento propio: el contenido decide qué parte se desplaza.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Button from "./Button.tsx";
import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import UserProfileButton from "../common/UserProfileButton.tsx";

/** Lo que se recorre con las flechas: los botones y enlaces de cada opción. */
const SELECTOR_OPCION = "li > button, li > a";

export type DropdownProps<T> = {
  /** El «⋮» de una fila o tarjeta: botón secundario de 32 px, sin texto. */
  disparador?: {
    /** Nombre accesible: «Más acciones de PBA-1235». */
    etiqueta: string;
    deshabilitado?: boolean;
    motivo?: string | null;
    /** Con texto visible («Más acciones» del pie del cajón) y su tamaño; sin él, solo el «⋮». */
    texto?: string;
    tamano?: "sm" | "lg";
  };
  /** Icono de la barra superior (alertas): su estilo es el de la barra, no el de una acción. */
  botonBarra?: {
    estilos: string;
    icono: NombreIcono;
    label?: string;
    indicativo?: { activo: boolean; cantidad: number };
  };
  menuClassName?: string;
  /** «menu» (por omisión): lista de opciones de daisyUI. «panel»: contenido propio (la campana). */
  variante?: "menu" | "panel";
  /**
   * Tope del alto según el alto de la ventana (2026-11-23, campana compacta: `min(520, alto − 120)`).
   * El menú nunca pasa del espacio disponible; con esto, tampoco de este tope.
   */
  altoMaximo?: (altoVentana: number) => number;
  items: T[];
  renderItem: (items: T[]) => ReactNode;
};

const Dropdown = <T,>({
  disparador,
  botonBarra,
  menuClassName,
  variante = "menu",
  altoMaximo,
  items,
  renderItem,
}: DropdownProps<T>) => {
  const esPanel = variante === "panel";
  const [abierto, setAbierto] = useState<boolean>(false);
  // top/right en px (portal fijo) + alto máximo para no salirse del viewport.
  const [pos, setPos] = useState<{ top: number; right: number; maxHeight: number }>({
    top: -9999,
    right: 0,
    maxHeight: 0,
  });
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const alternar = () => setAbierto((v) => !v);

  /** El botón que abrió el menú: a él vuelve el foco al cerrar. */
  const botonDisparador = (): HTMLElement | null =>
    triggerRef.current?.querySelector<HTMLElement>("button") ?? null;
  const cerrarYVolver = () => {
    setAbierto(false);
    botonDisparador()?.focus();
  };
  const opciones = (): HTMLElement[] =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>(SELECTOR_OPCION) ?? []);

  // Al abrir, el foco va a la primera opción: con teclado se sigue sin buscarla.
  useEffect(() => {
    if (abierto) menuRef.current?.querySelector<HTMLElement>(SELECTOR_OPCION)?.focus();
  }, [abierto]);

  const alTeclear = (evento: KeyboardEvent<HTMLUListElement>) => {
    const lista = opciones();
    const actual = lista.indexOf(document.activeElement as HTMLElement);
    const ir = (indice: number) => {
      evento.preventDefault();
      lista[(indice + lista.length) % lista.length]?.focus();
    };
    if (evento.key === "Escape" || evento.key === "Tab") {
      evento.preventDefault();
      cerrarYVolver();
    } else if (evento.key === "ArrowDown") ir(actual + 1);
    else if (evento.key === "ArrowUp") ir(actual < 0 ? lista.length - 1 : actual - 1);
    else if (evento.key === "Home") ir(0);
    else if (evento.key === "End") ir(lista.length - 1);
  };

  // Al abrir, se mide el menú y se decide dirección: si NO cabe hacia abajo (fila cercana al fondo)
  // pero sí hay más espacio arriba, se abre hacia arriba. En cualquier caso el alto se limita al
  // espacio disponible con scroll interno. useLayoutEffect posiciona antes de pintar (sin parpadeo).
  useLayoutEffect(() => {
    if (!abierto) return;
    const el = triggerRef.current;
    const menuEl = menuRef.current;
    if (!el || !menuEl) return;
    const r = el.getBoundingClientRect();
    const margen = 8;
    const alturaMenu = menuEl.scrollHeight; // alto total del contenido (aunque tenga scroll)
    const espacioAbajo = window.innerHeight - r.bottom - margen - 6;
    const espacioArriba = r.top - margen - 6;
    const abrirAbajo = alturaMenu <= espacioAbajo || espacioAbajo >= espacioArriba;
    const disponible = Math.max(120, abrirAbajo ? espacioAbajo : espacioArriba);
    const maxHeight = altoMaximo ? Math.min(disponible, altoMaximo(window.innerHeight)) : disponible;
    const altoFinal = Math.min(alturaMenu, maxHeight);
    const top = abrirAbajo ? r.bottom + 6 : Math.max(margen, r.top - altoFinal - 6);
    const right = Math.max(margen, window.innerWidth - r.right);
    setPos({ top, right, maxHeight });
  }, [abierto, altoMaximo]);

  // Cierra al hacer clic fuera, al hacer scroll (el menú es fijo y no seguiría al botón) o al redimensionar.
  useEffect(() => {
    if (!abierto) return;
    const cerrar = () => setAbierto(false);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      cerrar();
    };
    // EN CAPTURA Y **PASIVO**. En captura porque el desplazamiento que hay que atender
    // ocurre dentro de la tabla, no en la ventana, y sin capturar no llegaría aquí.
    // Pasivo porque `cerrar` no cancela nada: sin la promesa de que no llamará a
    // `preventDefault`, el navegador retiene cada fotograma de desplazamiento hasta que
    // este manejador termina, y la tabla se arrastra mientras el menú está abierto.
    const enCapturaYPasivo = { capture: true, passive: true } as const;

    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", cerrar, enCapturaYPasivo);
    window.addEventListener("resize", cerrar);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", cerrar, { capture: true });
      window.removeEventListener("resize", cerrar);
    };
  }, [abierto]);

  const menu = (
    <ul
      ref={menuRef}
      tabIndex={-1}
      style={{
        position: "fixed",
        top: pos.top,
        right: pos.right,
        zIndex: "var(--z-menu)",
        maxHeight: pos.maxHeight ? pos.maxHeight : undefined,
        overflowY: esPanel ? "hidden" : "auto",
      }}
      onClick={cerrarYVolver}
      onKeyDown={alTeclear}
      className={`app-shell-surface app-dropdown-surface min-w-56 rounded-card border border-[var(--app-line)] bg-base-100 text-sm text-base-content shadow-pop ${
        esPanel ? "flex flex-col" : "menu p-2"
      } ${menuClassName ?? ""}`}
    >
      {renderItem(items)}
    </ul>
  );

  return (
    <div className="inline-flex">
      <div
        ref={triggerRef}
        // Escape sobre el disparador también cierra un menú abierto.
        onKeyDown={(evento) => {
          if (abierto && evento.key === "Escape") cerrarYVolver();
        }}
      >
        {disparador ? (
          <Button
            variante="secundario"
            tamano={disparador.tamano ?? "sm"}
            icono={disparador.texto ? "desplegar" : "subMenu"}
            aria-label={disparador.texto ? undefined : disparador.etiqueta}
            title={disparador.texto ? undefined : disparador.etiqueta}
            deshabilitado={disparador.deshabilitado}
            motivoDeshabilitado={disparador.motivo}
            expandido={abierto}
            onClick={alternar}
          >
            {disparador.texto}
          </Button>
        ) : botonBarra ? (
          <button
            type="button"
            // `relative`: el número se ancla a la campana y no a la barra (2026-11-13).
            className={`${botonBarra.estilos} relative`}
            title={botonBarra.label}
            aria-label={botonBarra.label}
            aria-haspopup="menu"
            aria-expanded={abierto}
            onClick={alternar}
          >
            <Iconos nombre={botonBarra.icono} />
            {botonBarra.indicativo?.activo && botonBarra.indicativo.cantidad > 0 && (
              <span
                className="badge badge-warning badge-xs absolute top-0 right-0"
                aria-hidden="true"
              >
                {botonBarra.indicativo.cantidad > 5 ? "+5" : botonBarra.indicativo.cantidad}
              </span>
            )}
          </button>
        ) : (
          <UserProfileButton onClick={alternar} abierto={abierto} />
        )}
      </div>
      {abierto && createPortal(menu, document.body)}
    </div>
  );
};

export default Dropdown;
