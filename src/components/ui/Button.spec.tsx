/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: Button.spec.tsx
 * Responsabilidad: Verificar el botón del DS: variantes heredadas, tamaños, tooltip y apagado con motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Button from "./Button.tsx";
import { clasesBoton, VARIANTE_DS } from "./clasesBoton.ts";

describe("Button", () => {
  it("cada variante heredada cae en la del DS (sin naranja: advertencia → outline)", () => {
    expect(VARIANTE_DS.secundario).toBe("outline");
    expect(VARIANTE_DS.acento).toBe("soft");
    expect(VARIANTE_DS.destructiva).toBe("softError");
    expect(VARIANTE_DS.peligroRelleno).toBe("error");
    expect(VARIANTE_DS.exitoRelleno).toBe("success");
    expect(VARIANTE_DS.advertenciaRelleno).toBe("outline");
    expect(VARIANTE_DS.fantasma).toBe("ghost");
  });

  it("sm es btn-sm (2rem); md y lg miden lo mismo (2.5rem)", () => {
    expect(clasesBoton("primary", "sm")).toContain("btn-sm");
    expect(clasesBoton("primary", "lg")).toBe(clasesBoton("primary", "md"));
  });

  it("apagado con motivo: aria-disabled, no ejecuta y avisa con onClickApagado", () => {
    const alPulsar = vi.fn();
    const alPulsarApagado = vi.fn();
    render(
      <Button
        variante="primary"
        motivoDeshabilitado="Sin cambios"
        onClick={alPulsar}
        onClickApagado={alPulsarApagado}
      >
        Guardar
      </Button>,
    );
    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    expect(boton).not.toBeDisabled();
    expect(boton).toHaveAttribute("title", "Sin cambios");
    fireEvent.click(boton);
    expect(alPulsar).not.toHaveBeenCalled();
    expect(alPulsarApagado).toHaveBeenCalledTimes(1);
  });

  it("solo icono: cuadrado, nombrado por su etiqueta y con tooltip", () => {
    render(<Button variante="soft" tamano="sm" icono="editar" cuadrado etiqueta="Editar" />);
    const boton = screen.getByRole("button", { name: "Editar" });
    expect(boton).toHaveClass("btn-square", "btn-sm", "ds-btn-soft");
    expect(boton).toHaveAccessibleDescription("Editar");
  });

  it("con tooltip, el motivo de apagado va al tooltip y no al title", () => {
    render(
      <Button tooltip="Exportar a Excel" motivoDeshabilitado="No hay filas">
        Exportar
      </Button>,
    );
    const boton = screen.getByRole("button", { name: "Exportar" });
    expect(boton).toHaveAccessibleDescription("No hay filas");
    expect(boton).not.toHaveAttribute("title");
  });

  it("cargando: giro, ocupado y sin ejecutar", () => {
    const alPulsar = vi.fn();
    const { container } = render(
      <Button cargando onClick={alPulsar}>
        Guardando…
      </Button>,
    );
    const boton = screen.getByRole("button", { name: "Guardando…" });
    expect(boton).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".loading-spinner")).not.toBeNull();
    fireEvent.click(boton);
    expect(alPulsar).not.toHaveBeenCalled();
  });
});
