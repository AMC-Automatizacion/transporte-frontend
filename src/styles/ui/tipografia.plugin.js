/*
  App: Cuadro de Colores
  Módulo: Cuadro de Colores
  Feature: Sistema visual
  Archivo: tipografia.plugin.js
  Responsabilidad: Corregir UNA vez etiquetas, encabezados, botón apagado y badge de daisyUI.
  Desarrollador: Jose Sosa
  Fecha: 2026-10-08

  POR QUÉ UN PLUGIN Y NO UNA REGLA EN LA HOJA. daisyUI 5 emite `.label` y el `thead` de
  `.table` como COMPONENTES dentro de la capa `utilities`, antes de las utilidades de
  Tailwind. La corrección tiene que quedar justo ahí: DESPUÉS de daisyUI (para ganarle) y
  ANTES de `text-error`, `text-xs`… (para que una utilidad puesta en el mismo elemento
  —«label-text-alt text-error», el error del campo— siga mandando). Una regla en la hoja
  cae al final de la capa y le ganaría a `text-error`; sin capa, también. `addComponents`
  es lo que la deja en su sitio. Sin dependencias: solo la API de plugins de Tailwind.
  Comprobado sobre el CSS compilado.
*/

/** @type {import('tailwindcss/plugin').PluginCreator} */
export default function tipografia({ addComponents }) {
  addComponents({
    // Etiquetas: color pleno, 14 px, 600 (daisyUI las deja al 60 %).
    ".label, .label-text, .fieldset-legend": {
      color: "var(--app-text-label)",
      "font-size": "0.875rem",
      "font-weight": "600",
    },
    // Texto de ayuda junto a la etiqueta: secundario, 12 px.
    ".label-text-alt": {
      color: "var(--app-text-muted)",
      "font-size": "0.75rem",
      "font-weight": "400",
    },
    /*
      DESIGN SYSTEM DE EJECUCIÓN (2026-11-26, sección 03 y 12). Encabezado de tabla .75rem 700 .16em
      en mayúsculas; celda .95rem; botón apagado al 45 %; badge sólido de daisyUI (el tema ya trae
      cada par fondo/texto con su contraste) en píldora de 1.5rem, .78rem 600. Se retiraron las
      insignias tenues, la acción de fila «fantasma» y el gris del botón deshabilitado.
    */
    ".table thead th, .table thead td, .app-data-table thead th": {
      color: "var(--app-text-strong)",
      "font-size": "0.75rem",
      "font-weight": "700",
      "letter-spacing": "0.16em",
      "text-transform": "uppercase",
      "white-space": "nowrap",
    },
    ":where(.table, .app-data-table) tbody td": {
      color: "var(--app-text-strong)",
      "font-size": "0.95rem",
    },
    ".btn:is(:disabled, [disabled], .btn-disabled), .btn[aria-disabled=\"true\"]": {
      opacity: "0.45",
      cursor: "not-allowed",
    },
    '.btn[aria-disabled="true"]:hover': {
      "--btn-bg": "var(--btn-color, var(--color-base-200))",
    },
    ".badge": {
      "border-radius": "var(--radius-badge)",
      "--size": "1.5rem",
      "padding-inline": "0.6rem",
      "font-size": "0.78rem",
      "font-weight": "600",
      gap: "5px",
    },

    /*
      ETIQUETAS DE TRANSPORTE (2026-11-26, Design System de Ejecución). Las escribe
      `tipoTransporte.util.ts` y toman el aspecto del DS por variables de `.badge`, así la caja no
      se mueve: la que pide vehículo = badge outline; la neutra («Propios medios») = badge ghost.
      Se retiraron el interruptor (`.app-interruptor` vive en `ds-controles.css` junto a
      `ui/Toggle`), el grupo de ancho fijo `.app-acciones-operativo`, la insignia suave y la acción
      secundaria, que ya nadie usaba.
    */
    ".app-etiqueta-transporte": {
      "--badge-bg": "transparent",
      "--badge-fg": "var(--color-primary)",
      "border-color": "var(--color-primary)",
    },
    ".app-etiqueta-transporte-neutra": {
      "--badge-bg": "var(--color-base-200)",
      "--badge-fg": "var(--app-muted)",
      "border-color": "var(--color-base-200)",
    },

    // Ayuda bajo el encabezado de un panel y nota al pie de su tabla: secundario a 13 px.
    // Especificidad 0,2,1 A PROPÓSITO: el marcado los escribe con `text-xs` (12 px).
    ".app-data-panel-body > p.text-app-muted": {
      "font-size": "0.8125rem",
      "line-height": "1.25rem",
    },
  });
}
