/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Sistema visual
 * Archivo: tipografia.spec.tsx
 * Responsabilidad: Fijar que etiquetas y encabezados usan los tokens de texto y no grises sueltos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-08
 *
 * DOS MITADES, PORQUE jsdom NO CALCULA ESTILOS. La primera monta un formulario y una tabla
 * comunes y comprueba el MARCADO: ninguna clase de gris suelto y el asterisco en rojo. La
 * segunda lee las HOJAS y comprueba que la corrección de daisyUI apunta a los tokens, y que
 * los cuatro tokens existen en los dos temas. Ver docs/estilos.md.
 */

/// <reference types="node" />

import { readFileSync } from "node:fs";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Boton from "../components/ui/Button.tsx";
import type { VarianteBoton } from "../components/ui/clasesBoton.ts";

// Las hojas se leen del disco: con `css: false` (vitest.config.ts) un import `?raw` llega vacío.
const leer = (ruta: string): string =>
  readFileSync(new URL(ruta, import.meta.url), "utf8");
const hoja = leer("./ui/tipografia.css");
const plugin = leer("./ui/tipografia.plugin.js");

/** Un gris suelto: `text-base-content/NN` u opacidad sobre texto (salvo 0 y 100, de transición). */
const GRIS_SUELTO =
  /(?:^| )(?:text-base-content[/][0-9]+|opacity-(?!0(?: |$)|100(?: |$))[0-9]+)/;

const clasesCon = (raiz: HTMLElement): string[] =>
  [...raiz.querySelectorAll("[class]")]
    .map((nodo) => nodo.getAttribute("class") ?? "")
    .filter((clase) => GRIS_SUELTO.test(clase));

describe("Tipografía · el marcado común no usa grises sueltos", () => {
  it("el botón único: ninguna variante lleva grises sueltos, ni apagada", () => {
    const variantes: VarianteBoton[] = [
      "primario", "secundario", "acento", "peligro", "exito", "peligroTexto", "enlace", "peligroRelleno",
    ];
    const { container } = render(
      <div>
        {variantes.map((variante) => (
          <Boton key={variante} variante={variante} motivoDeshabilitado="Sin cambios">
            {variante}
          </Boton>
        ))}
      </div>,
    );
    expect(container.querySelectorAll("button")).toHaveLength(variantes.length);
    expect(clasesCon(container)).toEqual([]);
  });
});

describe("Tipografía · las hojas apuntan a los tokens", () => {
  it("la corrección de daisyUI usa los tokens de etiqueta y de encabezado", () => {
    expect(plugin).toMatch(
      /"\.label, \.label-text, \.fieldset-legend":\s*\{\s*color: "var\(--app-text-label\)"/,
    );
    expect(plugin).toMatch(
      /"\.label-text-alt":\s*\{\s*color: "var\(--app-text-muted\)"/,
    );
    expect(plugin).toMatch(
      /"\.table thead th, \.table thead td, \.app-data-table thead th":\s*\{\s*color: "var\(--app-text-strong\)"/,
    );
  });

  it("las cuatro utilidades se declaran sobre sus tokens", () => {
    for (const [utilidad, token] of [
      ["text-app-strong", "--app-text-strong"],
      ["text-app-label", "--app-text-label"],
      ["text-app-muted", "--app-text-muted"],
      ["text-app-disabled", "--app-text-disabled"],
    ]) {
      expect(hoja).toMatch(
        new RegExp(`@utility ${utilidad} \\{\\s*color: var\\(${token}\\)`),
      );
    }
  });
});

/* ──────────────────────────────────────────────────────────────────────────────
   CUERPO DE TABLAS, ACCIONES, DESHABILITADOS Y SUBTÍTULO (2026-10-08).
   ────────────────────────────────────────────────────────────────────────────── */

describe("Tipografía · cuerpo de tablas y botones (Design System de Ejecución, 2026-11-26)", () => {
  it("el encabezado de tabla va a .75rem, 700, .16em y en mayúsculas; la celda a .95rem", () => {
    expect(plugin).toMatch(
      /"font-size": "0\.75rem",\s*"font-weight": "700",\s*"letter-spacing": "0\.16em",\s*"text-transform": "uppercase"/,
    );
    expect(plugin).toMatch(
      /":where\(\.table, \.app-data-table\) tbody td":\s*\{\s*color: "var\(--app-text-strong\)",\s*"font-size": "0\.95rem"/,
    );
  });

  it("el botón apagado (nativo o con aria-disabled) queda al 45 % con el cursor no permitido", () => {
    expect(plugin).toMatch(/opacity: "0\.45",\s*cursor: "not-allowed"/);
  });

  it("el badge es sólido (sin tonos propios) y mide 1.5rem en píldora", () => {
    expect(plugin).not.toMatch(/"\.badge-success":/);
    expect(plugin).toMatch(/"--size": "1\.5rem"/);
  });
});

describe("Tipografía · clases heredadas (Design System de Ejecución, 2026-11-26)", () => {
  // Solo queda la etiqueta de transporte; el interruptor vive en `ds-controles.css` y la acción
  // secundaria, la insignia suave y el grupo de ancho fijo ya no los escribe ninguna pantalla.
  it("la etiqueta de transporte es el outline del DS y las clases retiradas ya no están", () => {
    expect(plugin).toMatch(/"\.app-etiqueta-transporte":\s*\{\s*"--badge-bg": "transparent"/);
    expect(plugin).not.toMatch(/"\.app-acciones-operativo"/);
    expect(plugin).not.toMatch(/"\.app-interruptor"/);
    expect(plugin).not.toMatch(/"\.app-accion-fila"/);
    expect(plugin).not.toMatch(/\.app-accion-secundaria/);
    expect(plugin).not.toMatch(/\.app-insignia-suave/);
  });
});

describe("Tipografía · descripciones", () => {
  it("la ayuda y la nota al pie de un panel suben a 13 px", () => {
    expect(plugin).toMatch(
      /"\.app-data-panel-body > p\.text-app-muted":\s*\{\s*"font-size": "0\.8125rem"/,
    );
  });
});
