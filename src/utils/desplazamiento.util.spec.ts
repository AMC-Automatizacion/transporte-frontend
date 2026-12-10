/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Jornada del Día
 * Archivo: desplazamiento.util.spec.ts
 * Responsabilidad: Verificar que el desplazamiento elige el contenedor con scroll propio y nunca un
 *   ancestro que solo recorta.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-09
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { contenedorDesplazable, desplazarHasta, destinoDeDesplazamiento } from "./desplazamiento.util.ts";

const armar = () => {
  document.body.innerHTML = `
    <div id="marco" style="overflow: hidden">
      <main id="principal" style="overflow-y: auto">
        <section><div id="destino" style="scroll-margin-top: 12px"></div></section>
      </main>
    </div>`;
  return {
    marco: document.getElementById("marco") as HTMLElement,
    principal: document.getElementById("principal") as HTMLElement,
    destino: document.getElementById("destino") as HTMLElement,
  };
};

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("contenedorDesplazable", () => {
  it("elige el primer ancestro con overflow-y auto, no el que solo recorta", () => {
    const { principal, destino } = armar();
    expect(contenedorDesplazable(destino)).toBe(principal);
  });

  it("sin ancestro con scroll propio, el documento", () => {
    document.body.innerHTML = `<div style="overflow: hidden"><p id="p"></p></div>`;
    const esperado = document.scrollingElement ?? document.documentElement;
    expect(contenedorDesplazable(document.getElementById("p") as HTMLElement)).toBe(esperado);
  });
});

describe("destinoDeDesplazamiento", () => {
  it("deja el elemento a «margen» px del borde del contenedor", () => {
    // El elemento a 885 px de la ventana, el contenedor empieza a 60 y aún no se desplazó.
    expect(destinoDeDesplazamiento(885, 60, 0, 12)).toBe(813);
    // Ya desplazado 100 px: la posición absoluta no cambia.
    expect(destinoDeDesplazamiento(785, 60, 100, 12)).toBe(813);
  });

  it("nunca pide una posición negativa", () => {
    expect(destinoDeDesplazamiento(40, 60, 0, 12)).toBe(0);
  });
});

describe("desplazarHasta", () => {
  it("desplaza solo el contenedor real, con el scroll-margin-top del elemento", () => {
    const { marco, principal, destino } = armar();
    const scrollTo = vi.fn();
    principal.scrollTo = scrollTo as unknown as typeof principal.scrollTo;
    const delMarco = vi.fn();
    marco.scrollTo = delMarco as unknown as typeof marco.scrollTo;
    vi.spyOn(principal, "getBoundingClientRect").mockReturnValue({ top: 60 } as DOMRect);
    vi.spyOn(destino, "getBoundingClientRect").mockReturnValue({ top: 885 } as DOMRect);

    desplazarHasta(destino);

    expect(scrollTo).toHaveBeenCalledWith({ top: 813, behavior: expect.any(String) });
    expect(delMarco).not.toHaveBeenCalled();
    expect(marco.scrollTop).toBe(0);
  });

  it("sin elemento no hace nada", () => {
    expect(() => desplazarHasta(null)).not.toThrow();
  });
});
