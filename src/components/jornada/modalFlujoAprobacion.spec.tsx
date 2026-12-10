/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · entrega unificada
 * Archivo: modalFlujoAprobacion.spec.tsx
 * Responsabilidad: Fijar el modal único del flujo: título y antetítulo por acción, color del botón
 *   principal, motivo obligatorio al devolver y al reabrir, y el conteo del personal propio.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Plan `PLAN-aprobacion-jornada-unificada.md` §5 y prototipo «flujo completo». El modal no decide
 * transiciones: recibe la vista del servidor y devuelve el texto con `onConfirmar`.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ModalFlujoAprobacion, { type AccionFlujo } from "./ModalFlujoAprobacion.tsx";
import type { EstadoAprobacionVista } from "../../interfaces/Aprobacion.ts";
import type { AlertaJornada, GravedadAlerta } from "../../utils/alertasJornada.util.ts";
import { observacionesParaDevolver } from "../../utils/devolucion.util.ts";

const DMIT = "DMIT · Instrucción";

const VISTA: EstadoAprobacionVista = {
  departamento: "DMIT_INSTRUCTOR",
  departamentoNombre: DMIT,
  estado: "EN_REVISION",
  estadoNombre: "En revisión",
  aprobadores: ["Salazar Villavicencio Daniela Shantale"],
  aprobadoPor: null,
  aprobadoEn: null,
  general: null,
  observaciones: [],
  abiertas: 0,
  motivoBloqueo: null,
  parte: {
    operativos: 1,
    asignaciones: [
      {
        asignacionId: 1,
        operativoId: 10,
        identificador: "INECU-001-20-NOV-2026",
        funcionarioId: 190,
        nombre: "ESCOBAR MONTATIXE MARIA CRISTINA",
        estado: "PENDIENTE",
        formularioNumero: 6,
        identificadorCorto: "INECU-001 +2",
      },
    ],
    compartidos: [],
  },
};

const montar = (accion: AccionFlujo, vista: EstadoAprobacionVista = VISTA) => {
  const onConfirmar = vi.fn().mockResolvedValue(undefined);
  render(
    <ModalFlujoAprobacion
      accion={accion}
      fecha="20/11/2026"
      aprobacion={vista}
      propiosVacios={[{ numero: 7, nombre: "OPERATIVOS E INTERVENCIONES DMIT-DMIP" }]}
      otras={[
        {
          departamento: "DMIP_OPERATIVOS",
          nombre: "DMIP · Unidad de Operativos",
          conAprobador: true,
          estado: "EN_REVISION",
        },
        {
          departamento: "DMIP_INSPECCIONES",
          nombre: "DMIP · Inspecciones Técnicas y Generales",
          conAprobador: false,
          estado: null,
        },
      ]}
      onConfirmar={onConfirmar}
      onCancelar={vi.fn()}
    />,
  );
  return { onConfirmar, modal: screen.getByRole("alertdialog") };
};

describe("ModalFlujoAprobacion · las cuatro acciones", () => {
  it.each([
    ["enviar", "Enviar a aprobación · 20/11/2026", `Enviar la jornada de ${DMIT}`, "➤ Enviar a Salazar Villavicencio", "guardar"],
    ["aprobar", "Aprobar · 20/11/2026", `Aprobar la parte de ${DMIT}`, "✓ Aprobar mi parte", "firmar"],
    ["devolver", "Devolver · 20/11/2026", `Devolver la parte de ${DMIT}`, "↩ Devolver", "advertencia"],
    ["reabrir", "Reabrir · 20/11/2026", `Reabrir la parte de ${DMIT}`, "↺ Reabrir", "advertencia"],
  ] as const)("%s: antetítulo, título y botón principal con su color", (accion, antetitulo, titulo, boton, color) => {
    const { modal } = montar(accion);

    expect(modal).toHaveAccessibleName(titulo);
    expect(within(modal).getByText(antetitulo)).toBeInTheDocument();
    const principal = within(modal).getByRole("button", { name: boton });
    expect(principal).toHaveAttribute("data-accion", color);
    // Cancelar y el principal, en ese orden.
    const botones = within(modal.querySelector("footer") as HTMLElement).getAllByRole("button");
    expect(botones.map((b) => b.textContent)).toEqual(["Cancelar", boton]);
  });

  it("reenviar dice «Reenviar la jornada de…» y «➤ Reenviar a…»", () => {
    const { modal } = montar("reenviar", { ...VISTA, estado: "DEVUELTO" });
    expect(modal).toHaveAccessibleName(`Reenviar la jornada de ${DMIT}`);
    expect(within(modal).getByRole("button", { name: "➤ Reenviar a Salazar Villavicencio" })).toBeInTheDocument();
  });
});

describe("ModalFlujoAprobacion · enviar", () => {
  it("con operativos sin personal no deja enviar: error y botón apagado (2026-12-10)", () => {
    const { modal } = montar("enviar", {
      ...VISTA,
      sinPersonal: { texto: "El operativo OCF-001-09-DIC-2026 no tiene personal asignado.", operativos: ["OCF-001-09-DIC-2026"] },
    });

    expect(modal.querySelector("[data-envio-sin-personal]")).toHaveTextContent(
      "El operativo OCF-001-09-DIC-2026 no tiene personal asignado. No se puede enviar: asigne al menos una persona a cada operativo.",
    );
    expect(within(modal).getByRole("button", { name: /Enviar a/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("advierte los propios vacíos, dice a quién va, la nota del pie y lo que NO se envía", () => {
    const { modal } = montar("enviar");

    expect(modal).toHaveTextContent(
      "No tiene operativos: 7. OPERATIVOS E INTERVENCIONES DMIT-DMIP. Puede enviar igual.",
    );
    const seEnviaA = within(modal).getByRole("region", { name: "Se envía a" });
    expect(seEnviaA).toHaveTextContent("Salazar Villavicencio Daniela Shantale");
    expect(seEnviaA).toHaveTextContent(`Aprobador · ${DMIT}`);
    expect(within(modal.querySelector("footer") as HTMLElement).getByText(
      "Mientras se revisa, la edición queda bloqueada.",
    )).toBeInTheDocument();
    const noSeEnvia = within(modal).getByRole("region", { name: "No se envía" });
    expect(noSeEnvia).toHaveTextContent("DMIP · Unidad de Operativos⟳ En revisión");
    expect(noSeEnvia).toHaveTextContent(
      "DMIP · Inspecciones Técnicas y Generales· sin Aprobador, no pasa por aprobación",
    );
  });

  it("el comentario es opcional: se envía vacío", async () => {
    const { modal, onConfirmar } = montar("enviar");
    fireEvent.click(within(modal).getByRole("button", { name: "➤ Enviar a Salazar Villavicencio" }));
    await vi.waitFor(() => expect(onConfirmar).toHaveBeenCalledWith(""));
  });
});

describe("ModalFlujoAprobacion · motivo obligatorio", () => {
  it.each(["devolver", "reabrir"] as const)(
    "%s: aria-disabled sin motivo; al intentarlo, borde rojo y «Escriba el motivo.»",
    async (accion) => {
      const { modal, onConfirmar } = montar(accion);
      const principal = within(modal).getByRole("button", {
        name: accion === "devolver" ? "↩ Devolver" : "↺ Reabrir",
      });
      const campo = within(modal).getByLabelText(
        accion === "devolver" ? "Motivo de la devolución" : "Motivo de reapertura",
      );

      expect(principal).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(principal);
      expect(within(modal).getByRole("alert")).toHaveTextContent("Escriba el motivo.");
      expect(campo.className).toContain("textarea-error");
      expect(onConfirmar).not.toHaveBeenCalled();

      // Solo espacios tampoco vale.
      fireEvent.change(campo, { target: { value: "   " } });
      expect(principal).toHaveAttribute("aria-disabled", "true");

      fireEvent.change(campo, { target: { value: "Corregir el horario" } });
      expect(principal).not.toHaveAttribute("aria-disabled");
      expect(within(modal).queryByRole("alert")).toBeNull();
      fireEvent.click(principal);
      await vi.waitFor(() => expect(onConfirmar).toHaveBeenCalledWith("Corregir el horario"));
    },
  );

  it("aprobar no exige comentario", () => {
    const { modal } = montar("aprobar");
    expect(within(modal).getByRole("button", { name: "✓ Aprobar mi parte" })).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(within(modal).getByLabelText("Comentario (opcional)")).toBeInTheDocument();
  });

  it("reabrir explica que la parte vuelve a quedar editable", () => {
    const { modal } = montar("reabrir");
    expect(modal).toHaveTextContent(
      `La parte de ${DMIT} vuelve a quedar editable para quien llena, aunque la ventana de carga haya cerrado, y deberá reenviarse.`,
    );
  });
});

describe("ModalFlujoAprobacion · personal propio", () => {
  it("1 persona en 1 operativo, con formulario e Id corto", () => {
    const { modal } = montar("aprobar");
    const caja = within(modal).getByRole("region", {
      name: `Personal de ${DMIT} · 1 persona en 1 operativo`,
    });
    expect(caja).toHaveTextContent("6 · INECU-001 +2 · ESCOBAR MONTATIXE MARIA CRISTINA");
  });

  it("cuenta personas distintas: la misma persona en dos operativos es 1 persona en 2 operativos", () => {
    const parte = VISTA.parte as NonNullable<EstadoAprobacionVista["parte"]>;
    const { modal } = montar("enviar", {
      ...VISTA,
      parte: {
        ...parte,
        operativos: 2,
        asignaciones: [
          ...parte.asignaciones,
          { ...parte.asignaciones[0], asignacionId: 2, operativoId: 11, identificadorCorto: "OCA-001" },
        ],
      },
    });
    expect(
      within(modal).getByRole("region", { name: `Personal de ${DMIT} · 1 persona en 2 operativos` }),
    ).toBeInTheDocument();
  });

  it("sin `parte` (servidor anterior) no hay caja de personal", () => {
    const { modal } = montar("aprobar", { ...VISTA, parte: undefined });
    expect(within(modal).queryByRole("region", { name: /^Personal de/ })).toBeNull();
  });
});

/*
  DEVOLVER CON OBSERVACIONES (2026-12-09): las casillas parten de las alertas del panel, el motivo
  numerado es lo que se envía y «Devolver» se apaga sin nada marcado ni escrito, o si se pasa del tope.
*/
describe("ModalFlujoAprobacion · devolver con observaciones", () => {
  const alerta = (tipo: string, gravedad: GravedadAlerta, mensaje: string, operativos: string[]): AlertaJornada => ({
    id: tipo,
    tipo,
    gravedad,
    mensaje,
    detalle: "",
    contador: operativos.length,
    operativos,
    accion: "ver",
    observada: false,
  });
  const OBSERVACIONES = observacionesParaDevolver([
    alerta("sin-personal", "bloquea", "Operativos sin personal", ["OCF-001-20-NOV-2026", "OCL-001-20-NOV-2026"]),
    alerta("daf-sin-conductor", "depende_de_otros", "Sin conductor asignado", ["OCPMO-001-20-NOV-2026"]),
  ]);

  const montarDevolver = (observaciones = OBSERVACIONES) => {
    const onConfirmar = vi.fn().mockResolvedValue(undefined);
    render(
      <ModalFlujoAprobacion
        accion="devolver"
        fecha="20/11/2026"
        aprobacion={VISTA}
        propiosVacios={[]}
        otras={[]}
        observaciones={observaciones}
        onConfirmar={onConfirmar}
        onCancelar={vi.fn()}
      />,
    );
    return { onConfirmar, modal: screen.getByRole("alertdialog") };
  };

  it("lo que bloquea va marcado; las alertas de la DAF nunca se listan (2026-12-09)", () => {
    const { modal } = montarDevolver();
    expect(within(modal).getByRole("checkbox", { name: /Operativos sin personal/ })).toBeChecked();
    expect(within(modal).queryByRole("checkbox", { name: /Sin conductor asignado/ })).toBeNull();
    expect(modal).not.toHaveTextContent("Lo resuelve la DAF");
    expect(modal.querySelector("[data-contador-observaciones]")).toHaveTextContent("1 de 1 seleccionadas");
    expect(modal.querySelector(".ds-capa-kicker")).toHaveClass("select-none");
  });

  it("envía el motivo numerado (marcadas y adicional al final) y las alertas incluidas", () => {
    const { modal, onConfirmar } = montarDevolver();
    fireEvent.change(within(modal).getByLabelText("Observación adicional"), {
      target: { value: "Revisar el punto de OCL-001" },
    });
    expect(modal.querySelector("[data-vista-previa-motivo] ol")).toHaveTextContent(
      "Operativos sin personal (2): OCF-001, OCL-001.Revisar el punto de OCL-001.",
    );
    fireEvent.click(within(modal).getByRole("button", { name: "↩ Devolver" }));
    expect(onConfirmar).toHaveBeenCalledWith(
      "1. Operativos sin personal (2): OCF-001, OCL-001.\n2. Revisar el punto de OCL-001.",
      [{ tipo: "sin-personal", operativos: ["OCF-001-20-NOV-2026", "OCL-001-20-NOV-2026"] }],
    );
  });

  it("sin nada marcado ni escrito, «Devolver» queda apagado y no envía", () => {
    const { modal, onConfirmar } = montarDevolver();
    fireEvent.click(within(modal).getByRole("checkbox", { name: /Operativos sin personal/ }));
    const devolver = within(modal).getByRole("button", { name: "↩ Devolver" });
    expect(devolver).toHaveAttribute("aria-disabled", "true");
    expect(modal.querySelector("[data-vista-previa-motivo]")).toHaveTextContent(
      "Marque al menos una observación o escriba una observación adicional.",
    );
    fireEvent.click(devolver);
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("si el motivo pasa de 2000 caracteres, avisa y no envía (no recorta identificadores)", () => {
    const muchos = Array.from({ length: 300 }, (_, i) => `OCF-${String(i + 1).padStart(3, "0")}-20-NOV-2026`);
    const { modal, onConfirmar } = montarDevolver(
      observacionesParaDevolver([alerta("sin-personal", "bloquea", "Operativos sin personal", muchos)]),
    );
    const devolver = within(modal).getByRole("button", { name: "↩ Devolver" });
    expect(devolver).toHaveAttribute("aria-disabled", "true");
    expect(devolver).toHaveAttribute("title", expect.stringContaining("supera los 2000 caracteres"));
    fireEvent.click(devolver);
    expect(onConfirmar).not.toHaveBeenCalled();
  });
});
