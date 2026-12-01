/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Sistema de diseño
 * Archivo: DesignSystemPage.tsx
 * Responsabilidad: Mostrar en una sola página las piezas del Design System de Ejecución, para revisarlas
 *   a ojo y capturarlas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 * Modificado: 2026-11-26 — Design System de Ejecución (`docs/design-system-ejecucion.md`): la base
 *   (paleta, tipografía, radios, sombras) y las tres secciones de `components/ui`.
 *
 * SOLO EN DESARROLLO. La ruta `/dev/design-system` se declara únicamente con `import.meta.env.DEV`
 * (`config/routes.tsx`), así que esta página no llega al paquete de producción. No consulta el
 * servidor ni muestra datos reales.
 */

import type { FC, ReactNode } from "react";

import HeaderPage from "../components/ui/HeaderPage.tsx";
import SeccionCapas from "./design-system/SeccionCapas.tsx";
import SeccionControles from "./design-system/SeccionControles.tsx";
import SeccionDatos from "./design-system/SeccionDatos.tsx";

const PALETA = [
  ["bg-secondary", "secondary", "Títulos, barra superior, menú"],
  ["bg-primary", "primary", "Acción principal, enlaces, foco"],
  ["bg-accent", "accent", "Énfasis puntual"],
  ["bg-neutral", "neutral", "Acentos de menú y pasos"],
  ["bg-success", "success", "Aprobado, disponible"],
  ["bg-warning", "warning", "Pendiente, por vencer"],
  ["bg-info", "info", "En revisión, nueva"],
  ["bg-error", "error", "Rechazado, vencida"],
  ["bg-base-200", "base-200", "Fondo de la aplicación"],
  ["bg-base-300", "base-300", "Bordes de campos"],
] as const;

const RADIOS = [
  ["rounded-field", "field · .5rem"],
  ["rounded-control", "control · .85rem"],
  ["rounded-card", "card · 1rem"],
  ["rounded-modal", "modal · 1.05rem"],
  ["rounded-kpi", "kpi · 1.25rem"],
  ["rounded-panel", "panel · 1.5rem"],
] as const;

const SOMBRAS = [
  ["shadow-card", "card"],
  ["shadow-pop", "pop (capas)"],
  ["shadow-panel", "panel"],
] as const;

/** Un bloque de la base, con su título en el estilo de sección del DS. */
const Bloque: FC<{ titulo: string; children: ReactNode }> = ({ titulo, children }) => (
  <section className="mb-8" aria-label={titulo}>
    <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-secondary">{titulo}</h2>
    {children}
  </section>
);

const DesignSystemPage: FC = () => (
  <div className="app-page-shell">
    <HeaderPage
      kicker="Compartido"
      titulo="Design System de Ejecución"
      subtitulo="Tokens, tipografía y componentes de components/ui. Solo tema claro."
    />

    <Bloque titulo="Paleta (sección 02)">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {PALETA.map(([clase, nombre, uso]) => (
          <div key={nombre} className="rounded-card border border-base-300 bg-base-100 p-3 shadow-card">
            <div className={`mb-2 h-10 rounded-field ${clase}`} />
            <b className="block text-13 text-secondary">{nombre}</b>
            <span className="text-xs text-ayuda">{uso}</span>
          </div>
        ))}
      </div>
    </Bloque>

    <Bloque titulo="Tipografía (sección 03)">
      <div className="grid gap-2 rounded-card border border-base-300 bg-base-100 p-4">
        <span className="page-heading-kicker">Kicker de página</span>
        <span className="page-heading-title">Título de página</span>
        <span className="page-heading-subtitle">Subtítulo o ayuda, en gris muted.</span>
        <span className="app-id">PMA-3370</span>
      </div>
    </Bloque>

    <Bloque titulo="Radios y sombras (sección 04)">
      <div className="flex flex-wrap gap-4">
        {RADIOS.map(([clase, nombre]) => (
          <div key={nombre} className={`grid h-20 w-36 place-items-center border border-base-300 bg-base-100 text-xs text-ayuda ${clase}`}>
            {nombre}
          </div>
        ))}
        {SOMBRAS.map(([clase, nombre]) => (
          <div key={nombre} className={`grid h-20 w-36 place-items-center rounded-card bg-base-100 text-xs text-ayuda ${clase}`}>
            sombra {nombre}
          </div>
        ))}
      </div>
    </Bloque>

    <SeccionControles />
    <SeccionCapas />
    <SeccionDatos />
  </div>
);

export default DesignSystemPage;
