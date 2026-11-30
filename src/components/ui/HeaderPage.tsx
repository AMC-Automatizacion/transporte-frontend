/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · estructura
 * Archivo: HeaderPage.tsx
 * Responsabilidad: La cabecera de página: antetítulo, título, subtítulo y chips a la izquierda; las
 *                  acciones a la derecha; y lo que va debajo a todo el ancho.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Sección 06 del DS. Reemplaza a `common/EncabezadoPagina` (que queda como adaptador).
 *   · En `acciones` va UNA sola acción primaria; el resto, contorno. El `ChipPlazo` va aquí.
 *   · Sin migas de pan (D10): ni aquí ni en la barra superior.
 *   · Los chips van en el orden perfil · código · fecha · semana · estado: los arma quien llama;
 *     `perfil` pinta el primero («Perfil: …»).
 *   · `scroll-mt-20` deja el título a la vista bajo la barra fija cuando se navega hasta él.
 *   · `refTitulo` (opcional): el título recibe el foco al abrir una vista que reemplaza la página
 *     (el editor de la plantilla de órdenes); con él, el `h1` lleva `tabIndex={-1}`.
 */

import type { FC, ReactNode, Ref } from "react";

export type HeaderPageProps = {
  /** El antetítulo: el módulo («Cuadro de Colores», «Administración»…). */
  kicker?: ReactNode;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  /** Botones, selectores de contexto y el `ChipPlazo`, a la derecha. */
  acciones?: ReactNode;
  /** El rol con que entró la persona: primer chip, «Perfil: …». */
  perfil?: string | null;
  /** Los chips de la pantalla, ya en orden. */
  chips?: ReactNode;
  /** Bajo el título, a todo el ancho: lo que gobierna la pantalla entera. */
  debajo?: ReactNode;
  /** Para llevar el foco al título (vistas que reemplazan la página). */
  refTitulo?: Ref<HTMLHeadingElement>;
};

const HeaderPage: FC<HeaderPageProps> = ({
  kicker,
  titulo,
  subtitulo,
  acciones,
  perfil,
  chips,
  debajo,
  refTitulo,
}) => (
  <header className="ds-encabezado scroll-mt-20">
    <div className="ds-encabezado-fila">
      <div className="ds-encabezado-texto">
        {kicker && <p className="page-heading-kicker">{kicker}</p>}
        <h1
          ref={refTitulo}
          tabIndex={refTitulo ? -1 : undefined}
          className={`page-heading-title${refTitulo ? " focus:outline-none" : ""}`}
        >
          {titulo}
        </h1>
        {subtitulo && <p className="page-heading-subtitle">{subtitulo}</p>}
        {(perfil || chips) && (
          <div className="flex flex-wrap items-center gap-2 pt-1" data-chips-encabezado>
            {perfil && (
              <span className="badge badge-ghost badge-sm" title={`Perfil: ${perfil}`}>
                Perfil: {perfil}
              </span>
            )}
            {chips}
          </div>
        )}
      </div>
      {acciones && <div className="app-page-header-actions">{acciones}</div>}
    </div>
    {debajo}
  </header>
);

export default HeaderPage;
