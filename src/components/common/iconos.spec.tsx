/**
 * App: Cuadro de Colores
 * Módulo: N/A
 * Feature: Iconografía
 * Archivo: iconos.spec.tsx
 * Responsabilidad: Que un nombre de icono que no existe no pase inadvertido.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-27
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ESTA PRUEBA EXISTE POR UN DEFECTO CONOCIDO Y DOCUMENTADO, NO POR PRECAUCIÓN.
 *
 * `Iconos` recibe `nombre: string` en lugar del tipo de las claves del mapa, y cualquier
 * nombre que no esté cae en el respaldo `sinIcono`, que **pinta un signo de interrogación
 * sin registrar nada**. No falla la compilación, no falla el lint y no falla ninguna
 * prueba: la única señal es mirar la pantalla.
 *
 * Es exactamente lo que le ocurre hoy al interruptor de tema del panel de perfil, que
 * pide `temaClaro` y `temaOscuro` y recibe dos interrogantes. Está reportado en la regla
 * 13 de `CLAUDE.md` y no corregido, porque tiparlo mueve la barra lateral entera.
 *
 * Mientras eso siga así, cada icono nuevo trae aquí su línea. No se prueba **cómo se ve**
 * el dibujo —eso es maquetado y se comprueba mirando—, se prueba que **no sea el
 * respaldo**, que es una decisión: o el icono dice lo suyo, o no dice nada.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Iconos from "./Iconos.tsx";

/** El `data-icon` que FontAwesome deja en el SVG. Es el nombre real del dibujo. */
const dibujoDe = (nombre: string | undefined): string | null => {
  const { container } = render(<Iconos nombre={nombre} />);

  return container.querySelector("svg")?.getAttribute("data-icon") ?? null;
};

describe("un nombre de icono que no existe no debe pasar inadvertido", () => {
  it("el respaldo es un interrogante, y por eso hay que vigilarlo", () => {
    // Fija el hecho del que dependen las dos pruebas siguientes.
    expect(dibujoDe("noExisteEsteIcono")).toBe("circle-question");
  });

  it("«eliminar» es un tacho de basura, no el respaldo", () => {
    // Acompaña al rótulo «Eliminar» de P-02 y de las ausencias de P-07.
    expect(dibujoDe("eliminar")).toBe("trash-can");
  });

  it("«jornada» sigue teniendo figura propia", () => {
    // Un icono repetido no informa (regla 13): P-13 no comparte el de documentación.
    expect(dibujoDe("jornada")).toBe("table-list");
  });

  it("sin nombre cae en el respaldo, no revienta", () => {
    expect(dibujoDe(undefined)).toBe("circle-question");
  });
});
