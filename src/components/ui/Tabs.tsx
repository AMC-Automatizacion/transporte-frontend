/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Tabs.tsx
 * Responsabilidad: Las pestañas que cambian de vista dentro de una página, con teclado de tablist.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 11 del DS: 2.5rem, texto muted 600 y, la activa, azul con un borde inferior de 2 px.
 * API de `Pestanas`, que reemplaza: `etiqueta` (nombre de la lista), `pestanas` (id, título,
 * cuenta opcional con su lectura, marca opcional), `activa`, `onElegir` y `sobreBarra`.
 *
 * TECLADO (patrón tablist del W3C): ← y → recorren en círculo, Inicio y Fin van a los extremos;
 * la pestaña elegida es la única con `tabIndex` 0. Cada una se llama `pestana-<id>` y controla
 * `panel-<id>`.
 *
 * `sobreBarra` (pestañas en la cabecera azul del panel heredado) conserva las clases de esa barra
 * hasta que `DataPanel` reemplace a `PanelTabla`.
 *
 * `detalle` (2026-11-26, Jornada del Día «Jornada de»): un contenido bajo el título dentro de la
 * misma pestaña —el distintivo de estado y la línea de a quién se envía—; la pestaña crece en alto
 * (`data-con-detalle`) y su nombre accesible incluye ese texto.
 *
 * `deshabilitada` + `motivo` (2026-11-26, selector de personal): la pestaña se ve apagada
 * (`aria-disabled`), no responde al clic y las flechas la saltan; el motivo va en el `title`, que
 * también es su descripción accesible. La elegida sigue siendo enfocable aunque esté apagada, para que la
 * lista no salga del tabulador.
 *
 * `marcaVisible` (2026-11-26): la marca se escribe junto al punto («Falta»), no solo para el lector.
 *
 * `prefijoId` y `sinPaneles` (2026-11-26): con dos listas iguales en la misma pantalla el prefijo
 * evita ids repetidos; `sinPaneles` quita `aria-controls` cuando las pestañas filtran una lista y
 * no hay un `panel-<id>` que controlar.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useRef, type KeyboardEvent, type ReactNode } from "react";

export type DefinicionPestana<T extends string> = {
  id: T;
  titulo: string;
  /** El número del distintivo (activos, vigentes…). Opcional. */
  cuenta?: number;
  /** Cómo se lee el número: «3 activos», «6 vigentes». */
  etiquetaCuenta?: string;
  /** Una marca de estado junto al nombre («Cambios sin guardar»): punto con su texto oculto. */
  marca?: string;
  /** La marca se LEE además del punto («Falta»): el color no va solo (regla 6). Opcional. */
  marcaVisible?: boolean;
  /** Contenido bajo el título, dentro de la pestaña (estado, una línea de contexto). Opcional. */
  detalle?: ReactNode;
  /** Apagada: no se elige ni con el clic ni con las flechas. Opcional. */
  deshabilitada?: boolean;
  /** Por qué está apagada: va al `title` y a la descripción accesible. */
  motivo?: string;
};

export type TabsProps<T extends string> = {
  /** Nombre accesible de la lista: «Maestro», «Catálogo». */
  etiqueta: string;
  pestanas: DefinicionPestana<T>[];
  activa: T;
  onElegir: (id: T) => void;
  /** Sobre la cabecera azul del panel heredado. */
  sobreBarra?: boolean;
  /** Prefijo de los ids (`pestana-<prefijo><id>`) cuando hay dos listas iguales a la vez. */
  prefijoId?: string;
  /** Las pestañas filtran una lista: sin `aria-controls` hacia un panel que no existe. */
  sinPaneles?: boolean;
  /** Cada pestaña es una tarjeta (nombre, distintivo y línea); la activa con anillo (2026-12-01). */
  tarjetas?: boolean;
};

/** Las clases de la barra azul heredada (`styles/ui/componentes-propios.css`). */
const CLASE_BARRA = "tab gap-2 cursor-pointer";

function Tabs<T extends string>({
  etiqueta,
  pestanas,
  activa,
  onElegir,
  sobreBarra = false,
  prefijoId = "",
  sinPaneles = false,
  tarjetas = false,
}: TabsProps<T>) {
  const refs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});

  const alTeclear = (evento: KeyboardEvent<HTMLButtonElement>) => {
    // Solo las habilitadas entran en el recorrido de las flechas.
    const elegibles = pestanas.filter((una) => !una.deshabilitada);
    if (elegibles.length === 0) return;
    const indice = elegibles.findIndex((una) => una.id === activa);
    let destino = -1;
    if (evento.key === "ArrowRight") destino = (indice + 1) % elegibles.length;
    else if (evento.key === "ArrowLeft")
      destino = indice < 0 ? elegibles.length - 1 : (indice - 1 + elegibles.length) % elegibles.length;
    else if (evento.key === "Home") destino = 0;
    else if (evento.key === "End") destino = elegibles.length - 1;
    if (destino < 0) return;
    evento.preventDefault();
    const id = elegibles[destino].id;
    onElegir(id);
    refs.current[id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      className={sobreBarra ? "tabs" : tarjetas ? "ds-tabs-tarjetas" : "ds-tabs"}
    >
      {pestanas.map((una) => {
        const elegida = una.id === activa;
        const clase = sobreBarra
          ? `${CLASE_BARRA} ${elegida ? "tab-active app-pestana-barra-activa" : "app-pestana-barra"}`
          : tarjetas
            ? "ds-tab-tarjeta"
            : "ds-tab";
        const idPestana = `pestana-${prefijoId}${una.id}`;
        return (
          <button
            key={una.id}
            ref={(nodo) => {
              refs.current[una.id] = nodo;
            }}
            id={idPestana}
            type="button"
            role="tab"
            aria-selected={elegida}
            aria-controls={sinPaneles ? undefined : `panel-${prefijoId}${una.id}`}
            aria-disabled={una.deshabilitada || undefined}
            title={una.deshabilitada ? una.motivo : undefined}
            tabIndex={elegida ? 0 : -1}
            className={clase}
            data-con-detalle={una.detalle !== undefined || undefined}
            onClick={() => {
              if (!una.deshabilitada) onElegir(una.id);
            }}
            onKeyDown={alTeclear}
          >
            {/* El título se acorta con «…» (2026-11-27); el contador nunca. */}
            <span className="ds-tab-titulo" title={typeof una.titulo === "string" ? una.titulo : undefined}>
              {una.titulo}
            </span>
            {una.detalle}
            {una.marca && !una.marcaVisible && (
              <span className="ds-tab-marca" title={una.marca} data-marca-pestana>
                <span className="sr-only">{una.marca}</span>
              </span>
            )}
            {una.marca && una.marcaVisible && (
              <span className="inline-flex items-center gap-1" data-marca-pestana>
                <span className="ds-tab-marca" aria-hidden="true" />
                {una.marca}
              </span>
            )}
            {una.cuenta !== undefined && (
              <span
                className={`badge ${
                  sobreBarra
                    ? "app-pestana-barra-cuenta"
                    : elegida
                      ? "badge-primary"
                      : "badge-ghost"
                }`}
                aria-label={`${una.cuenta} ${una.etiquetaCuenta ?? ""}`.trim()}
              >
                {una.cuenta}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
