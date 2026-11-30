/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: drawer.spec.tsx
 * Responsabilidad: Fijar lo propio de `Drawer` con el aspecto del DS: ancho por variante, cabecera y
 *   pie blancos con los botones de capa, la estructura que lee `pruebas/resumenCajon.ts` y el
 *   «Guardando…» que no deja cerrar. El resto de la conducta del cajón estándar la fija
 *   `common/drawerEstandar.spec.tsx`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Card from "./Card.tsx";
import Drawer from "./Drawer.tsx";
import { resumenCajon } from "../../pruebas/resumenCajon.ts";

describe("Drawer", () => {
  it("la forma del cajón: ancho, cabecera, tarjetas y pie con sus botones de capa", () => {
    render(
      <Drawer
        abierto
        titulo="Nuevo vehículo"
        subtitulo="Flota y garajes"
        ancho="md"
        onCerrar={vi.fn()}
        onGuardar={vi.fn()}
        estadoPie={{ tono: "pendiente", texto: "2 campos por completar" }}
      >
        <Card titulo="Identificación">
          <label>
            Placa <input />
          </label>
        </Card>
      </Drawer>,
    );
    expect(resumenCajon(screen.getByRole("dialog", { name: "Nuevo vehículo" }))).toEqual({
      ancho: "md",
      titulo: "Nuevo vehículo",
      subtitulo: "Flota y garajes",
      secciones: [{ titulo: "Identificación", campos: ["Placa"] }],
      estadoPie: "2 campos por completar",
      botonesPie: ["Cancelar", "Guardar"],
    });
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute("data-accion", "cancelar");
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("data-accion", "guardar");
  });

  it("en lectura: [Cerrar] neutro y el foco en el aspa", () => {
    render(
      <Drawer abierto titulo="Detalle" ancho="sm" modo="lectura" onCerrar={vi.fn()}>
        <p>c</p>
      </Drawer>,
    );
    const cajon = screen.getByRole("dialog", { name: "Detalle" });
    const botones = within(cajon).getAllByRole("button", { name: "Cerrar" });
    expect(botones[0]).toHaveClass("ds-capa-cerrar");
    expect(botones[0]).toHaveFocus();
    expect(botones[1]).toHaveAttribute("data-accion", "secundario");
  });

  it("en lectura con acción principal: [Cancelar] rojo y la acción en azul (ajustes 2026-11-27)", () => {
    render(
      <Drawer abierto titulo="Reparto de carga" modo="lectura" onCerrar={vi.fn()} onAccionLectura={vi.fn()}>
        <p>c</p>
      </Drawer>,
    );
    const cajon = screen.getByRole("dialog", { name: "Reparto de carga" });
    expect(within(cajon).getByRole("button", { name: "Cancelar" })).toHaveAttribute("data-accion", "cancelar");
    expect(within(cajon).getByRole("button", { name: "Listo" })).toHaveAttribute("data-accion", "guardar");
  });

  it("antetítulo sobre el título; `null` lo quita y fuera de una pantalla del menú no hay", () => {
    const { rerender } = render(
      <Drawer abierto kicker="Flota · garaje autorizado" titulo="Editar garaje" onCerrar={vi.fn()}>
        <p>c</p>
      </Drawer>,
    );
    expect(screen.getByText("Flota · garaje autorizado")).toHaveClass("ds-capa-kicker");

    rerender(
      <Drawer abierto kicker={null} titulo="Editar garaje" onCerrar={vi.fn()}>
        <p>c</p>
      </Drawer>,
    );
    expect(document.querySelector(".ds-capa-kicker")).toBeNull();

    // Sin `kicker`, el nombre de la pantalla según el menú: en la raíz de las pruebas no hay.
    rerender(
      <Drawer abierto titulo="Editar garaje" onCerrar={vi.fn()}>
        <p>c</p>
      </Drawer>,
    );
    expect(document.querySelector(".ds-capa-kicker")).toBeNull();
  });

  it("guardando: el aspa no cierra y el botón dice «Guardando…»", async () => {
    const cerrar = vi.fn();
    render(
      <Drawer abierto titulo="G" onCerrar={cerrar} onGuardar={vi.fn()} guardando>
        <p>c</p>
      </Drawer>,
    );
    const cajon = screen.getByRole("dialog", { name: "G" });
    await userEvent.click(within(cajon).getAllByRole("button", { name: "Cerrar" })[0]);
    expect(cerrar).not.toHaveBeenCalled();
    expect(within(cajon).getByRole("button", { name: "Guardando…" })).toHaveAttribute("aria-busy", "true");
  });
});
