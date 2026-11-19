/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Submenu desplegable
 * Archivo: subMenuDropdown.spec.tsx
 * Responsabilidad: Fijar que la variante «panel» deja el `<ul>` sin la clase `menu` de daisyUI (ni su
 *   `p-2`), que los demás menús la conservan y que el teclado sigue igual en los dos.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * PROTOTIPO «NOTIFICACIONES · OPERATIVOS» (2026-11-19, plan
 * `transporte-backend/docs/PLAN-notificaciones-prototipo-operativos.md` §3 A0): `menu` convertía cada
 * `<li>` del panel de la campana en columna y cada hijo en rejilla, así que el encabezado y las
 * pestañas salían apilados y centrados.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import SubMenuDropdown from "./SubMenuDropdown.tsx";

const BARRA = { estilos: "", icono: "notificaciones" as const, label: "Abrir" };

const pintar = (variante?: "menu" | "panel") =>
  render(
    <SubMenuDropdown
      variante={variante}
      botonBarra={BARRA}
      items={["Primera", "Segunda"]}
      renderItem={(items) =>
        items.map((item) => (
          <li key={item}>
            <button type="button">{item}</button>
          </li>
        ))
      }
    />,
  );

describe("SubMenuDropdown · variantes", () => {
  it("por omisión es un menú de daisyUI: `menu` y `p-2`", async () => {
    pintar();
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));
    const lista = screen.getByRole("list");
    expect(lista).toHaveClass("menu", "p-2");
  });

  it("la variante «panel» va sin `menu` ni `p-2`, en columna", async () => {
    pintar("panel");
    await userEvent.click(screen.getByRole("button", { name: "Abrir" }));
    const lista = screen.getByRole("list");
    expect(lista).not.toHaveClass("menu");
    expect(lista).not.toHaveClass("p-2");
    expect(lista).toHaveClass("flex", "flex-col");
  });

  it("en «panel» el teclado sigue igual: foco en la primera opción, flechas y Escape", async () => {
    pintar("panel");
    const disparador = screen.getByRole("button", { name: "Abrir" });
    await userEvent.click(disparador);
    const lista = screen.getByRole("list");

    expect(screen.getByRole("button", { name: "Primera" })).toHaveFocus();
    fireEvent.keyDown(lista, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: "Segunda" })).toHaveFocus();
    fireEvent.keyDown(lista, { key: "Escape" });
    expect(screen.queryByRole("list")).toBeNull();
    expect(disparador).toHaveFocus();
  });
});
