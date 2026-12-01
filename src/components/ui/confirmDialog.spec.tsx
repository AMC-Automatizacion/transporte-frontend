/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución · capas
 * Archivo: confirmDialog.spec.tsx
 * Responsabilidad: Fijar lo propio de `ConfirmDialog` con el aspecto del DS: colores de capa según la
 *   variante y `variantePrincipal`, el kicker de `antetitulo`, la acción asíncrona que falla y queda en
 *   el mismo modal, y «escriba X para confirmar». El resto de la conducta (variantes, foco, Escape,
 *   cola del servicio) la fija `common/mensajes.spec.tsx`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ConfirmDialog from "./ConfirmDialog.tsx";

const dialogo = () => screen.getByRole("alertdialog");

describe("ConfirmDialog", () => {
  it("con antetitulo, el kicker va en la cabecera y la acción toma el color pedido", () => {
    render(
      <ConfirmDialog
        variante="advertencia"
        antetitulo="Enviar a aprobación · 24/11/2026"
        titulo="Jornada de DMIT"
        textoPrincipal="Aprobar"
        variantePrincipal="exitoRelleno"
        notaPie="Mientras se revisa, no se edita."
        onSecundario={() => {}}
      />,
    );
    expect(dialogo()).toHaveAttribute("data-con-encabezado");
    expect(within(dialogo()).getByText("Enviar a aprobación · 24/11/2026")).toHaveClass("ds-capa-kicker");
    expect(within(dialogo()).getByRole("button", { name: "Aprobar" })).toHaveAttribute("data-accion", "firmar");
    expect(dialogo().querySelector("[data-nota-modal]")).toHaveTextContent("Mientras se revisa, no se edita.");
  });

  it("sin antetitulo lleva el icono de la familia y no tiene aspa", () => {
    render(<ConfirmDialog variante="info" titulo="Ventana cerrada" />);
    expect(dialogo().querySelector("[data-icono]")).toHaveAttribute("data-icono", "info");
    expect(within(dialogo()).queryByRole("button", { name: "Cerrar" })).toBeNull();
  });

  it("si la acción falla, el mismo modal pasa a error con «Reintentar»", async () => {
    const usuario = userEvent.setup();
    const onPrincipal = vi.fn().mockRejectedValueOnce(new Error("sin red"));
    render(
      <ConfirmDialog
        variante="advertencia"
        titulo="¿Publicar el mes?"
        textoPrincipal="Publicar"
        onPrincipal={onPrincipal}
        onSecundario={() => {}}
      />,
    );
    await usuario.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(dialogo()).toHaveAttribute("data-variante", "error");
  });

  it("«escriba X para confirmar» deja la acción apagada hasta coincidir", async () => {
    const usuario = userEvent.setup();
    render(
      <ConfirmDialog
        variante="peligro"
        titulo="¿Eliminar a Pérez Juan?"
        textoPrincipal="Eliminar"
        confirmarEscribiendo="Pérez Juan"
        onSecundario={() => {}}
      />,
    );
    const eliminar = screen.getByRole("button", { name: "Eliminar" });
    expect(eliminar).toHaveAttribute("aria-disabled", "true");
    await usuario.type(screen.getByLabelText(/para confirmar/), "  pérez juan ");
    expect(eliminar).not.toHaveAttribute("aria-disabled");
  });
});
