/**
 * App: Cuadro de Colores
 * Módulo: App Shell
 * Feature: Páginas de error
 * Archivo: PaginaDeError.tsx
 * Responsabilidad: El marco común de las tres páginas de error (404, 403 y 500): una tarjeta
 *                  centrada con el `EmptyState` del DS, el código del error y sus acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Se pinta DENTRO del armazón (la barra superior y el menú siguen a la vista): quien llega aquí
 * tiene sesión y puede seguir navegando sin volver a entrar.
 */

import type { FC, ReactNode } from "react";

import type { NombreIcono } from "../../components/common/Iconos.tsx";
import Badge from "../../components/ui/Badge.tsx";
import EmptyState from "../../components/ui/EmptyState.tsx";

type PaginaDeErrorProps = {
  /** «404», «403», «500»: va como etiqueta sobre la tarjeta. */
  codigo: string;
  icono: NombreIcono;
  titulo: string;
  texto: ReactNode;
  /** Los botones: a lo sumo uno `primary`, el resto `outline`. */
  acciones: ReactNode;
};

const PaginaDeError: FC<PaginaDeErrorProps> = ({ codigo, icono, titulo, texto, acciones }) => (
  <section className="app-page-shell" data-pagina-error={codigo}>
    <div className="mx-auto mt-8 flex w-full max-w-lg flex-col items-center rounded-panel border border-base-300 bg-base-100 px-6 pt-6 shadow-card">
      <Badge variante="outline">Error {codigo}</Badge>
      <EmptyState
        icono={icono}
        titulo={titulo}
        texto={texto}
        accion={<div className="flex flex-wrap justify-center gap-2">{acciones}</div>}
      />
    </div>
  </section>
);

export default PaginaDeError;
