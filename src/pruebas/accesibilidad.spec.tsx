/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Sistema de diseño
 * Archivo: accesibilidad.spec.tsx
 * Responsabilidad: Pasar axe por las piezas comunes del sistema de diseño y por un cajón abierto.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-14
 *
 * Se revisa el catálogo de `/dev/design-system` (`pages/DesignSystemPage.tsx`) porque reúne en una
 * página todo lo que usan las pantallas: botones, insignias, avisos, campos con ayuda y error, la
 * tabla con sus acciones de fila y el cajón con «Más acciones». Una regla de axe que se rompa en una
 * pieza común se rompe en todas las pantallas; aquí se ve una vez.
 *
 * `color-contrast` va apagada a propósito: jsdom no pinta y axe no puede medir colores (la deja
 * «incompleta»). El contraste AA se calcula sobre los tokens en `styles/contraste.spec.ts`.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import DesignSystemPage from "../pages/DesignSystemPage.tsx";

const OPCIONES = { rules: { "color-contrast": { enabled: false } } };

const violaciones = async (contenedor: Element) => {
  const resultado = await axe(contenedor, OPCIONES);
  return resultado.violations.map(
    (violacion) =>
      `${violacion.id}: ${violacion.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
};

describe("accesibilidad del sistema de diseño (axe)", () => {
  it("el catálogo de piezas comunes no tiene violaciones", async () => {
    const { container } = render(<DesignSystemPage />);
    const lista = await violaciones(container);
    if (lista.length) console.error(lista);
    expect(lista).toEqual([]);
  });

  it("el cajón abierto, con su pie y «Más acciones», no tiene violaciones", async () => {
    render(<DesignSystemPage />);
    await userEvent.click(
      screen.getByRole("button", { name: "Abrir cajón (640 px)" }),
    );
    const dialogo = await screen.findByRole("dialog");
    expect(await violaciones(dialogo)).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Más acciones" }));
    const menu = await screen.findByRole("button", { name: "Reemitir" });
    expect(await violaciones(menu.closest("ul") as Element)).toEqual([]);
  });
});
