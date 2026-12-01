/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · datos
 * Archivo: DataPanel.tsx
 * Responsabilidad: El panel de datos: caja blanca de radio 1.5rem con cabecera en degradado
 *                  (título o pestañas, contador, buscador y botones), filtros, cuerpo, nota y pie.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 13 del DS. Reemplaza a `common/PanelTabla`, `catalogos/PanelCatalogo` y al marco de
 * `planificar/TarjetaPaso`, que quedan como adaptadores de este.
 *   · Los botones de la cabecera van dentro de `BarraOscuraContexto`: los `Boton` toman solos las
 *     variantes de barra azul.
 *   · El título es un `<h2>`: el `<h1>` es el de la página.
 *   · El aspecto vive en `styles/ui/panels-theme.css` con los nombres de siempre
 *     (`app-data-panel`, `app-section-header`, `app-data-panel-body`).
 */

import type { FC, ReactNode } from "react";

import { BarraOscuraContexto } from "../common/barraOscura.ts";
import NotaPanel from "./NotaPanel.tsx";

export type BuscadorPanel = {
  valor: string;
  onCambio: (valor: string) => void;
  placeholder?: string;
  /** Nombre accesible; por omisión, el placeholder o «Buscar». */
  etiqueta?: string;
};

export type DataPanelProps = {
  /** El título de la cabecera (se pinta en mayúsculas). */
  titulo?: ReactNode;
  /** En lugar del título: las pestañas (`Tabs` sobre la barra). */
  cabecera?: ReactNode;
  /** El total junto al título, en una pastilla. */
  contador?: ReactNode;
  /** El buscador a la derecha de la cabecera. */
  buscador?: BuscadorPanel;
  /** Los botones de la cabecera, a la derecha. */
  acciones?: ReactNode;
  /** A todo lo ancho bajo la cabecera, sin relleno propio (la franja de la jornada, 2026-12-01). */
  franja?: ReactNode;
  /** La barra blanca de filtros, bajo la cabecera. */
  filtros?: ReactNode;
  /** La nota de ayuda al pie del cuerpo. */
  nota?: ReactNode;
  /** El pie gris de acciones, bajo el cuerpo. */
  pie?: ReactNode;
  /** El pie queda pegado al borde inferior mientras se desplaza (`sticky`). */
  pieFijo?: boolean;
  /** Atributos del cuerpo cuando es el panel de unas pestañas. */
  cuerpo?: { id: string; role: "tabpanel"; "aria-labelledby": string };
  /** Nombre accesible del panel. */
  etiqueta?: string;
  children: ReactNode;
};

const DataPanel: FC<DataPanelProps> = ({
  titulo,
  cabecera,
  contador,
  buscador,
  acciones,
  franja,
  filtros,
  nota,
  pie,
  pieFijo = false,
  cuerpo,
  etiqueta,
  children,
}) => (
  <section aria-label={etiqueta} className="app-data-panel">
    <div className="app-section-header">
      {cabecera ?? <h2 className="app-section-heading">{titulo}</h2>}
      {contador !== undefined && contador !== null && (
        <span className="ds-panel-contador">{contador}</span>
      )}
      {(buscador || acciones) && (
        <div className="ds-panel-extremo">
          {buscador && (
            <input
              type="search"
              className="ds-panel-buscador"
              value={buscador.valor}
              placeholder={buscador.placeholder}
              aria-label={buscador.etiqueta ?? buscador.placeholder ?? "Buscar"}
              onChange={(evento) => buscador.onCambio(evento.target.value)}
            />
          )}
          {acciones && (
            <BarraOscuraContexto.Provider value>
              <div className="flex flex-wrap items-center gap-2">{acciones}</div>
            </BarraOscuraContexto.Provider>
          )}
        </div>
      )}
    </div>
    {franja}
    {filtros && <div className="ds-panel-filtros">{filtros}</div>}
    <div {...cuerpo} className="app-data-panel-body">
      {children}
      {nota && <NotaPanel>{nota}</NotaPanel>}
    </div>
    {pie && (
      <div className={pieFijo ? "ds-panel-pie ds-panel-pie-fijo" : "ds-panel-pie"} data-pie-fijo={pieFijo || undefined}>
        {pie}
      </div>
    )}
  </section>
);

export default DataPanel;
