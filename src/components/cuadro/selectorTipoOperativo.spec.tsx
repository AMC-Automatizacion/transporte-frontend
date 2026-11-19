/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Id Operativo con tipo elegible
 * Archivo: selectorTipoOperativo.spec.tsx
 * Responsabilidad: Fijar el tipo por defecto, la elección manual, la vista previa y el bloqueo al editar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Formik, useFormikContext } from "formik";
import type { FC } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SelectorTipoOperativo, { MOTIVO_TIPO_FIJO } from "./SelectorTipoOperativo.tsx";
import type { ConfiguracionIdOperativo } from "../../interfaces/Formulario.ts";
import { OperativoService } from "../../services/operativo.service.ts";
import { VALORES_INICIALES, type ValoresOperativo } from "../../utils/valoresOperativo.util.ts";

vi.mock("../../services/operativo.service.ts", () => ({
  OperativoService: { proximoIdentificadorPorTipo: vi.fn() },
}));

const AMC = 371;
const PPNN = 374;

const FORMULARIO_7: ConfiguracionIdOperativo = {
  modo: "TIPO_ELEGIBLE",
  tipos: [
    { codigo: "OC", nombre: "Operativo de Control", orden: 1, activo: true },
    { codigo: "IC", nombre: "Intervención de Control", orden: 2, activo: true },
  ],
  regla: {
    criterio: "INSTITUCIONES_EXACTAS",
    institucionIds: [AMC],
    tipoSiCumple: "IC",
    tipoEnOtroCaso: "OC",
  },
};
const INSTITUCIONES = [
  { id: AMC, sigla: "AMC" },
  { id: PPNN, sigla: "PPNN" },
];

/** Botones de prueba que cambian las instituciones, como lo haría el selector de tokens. */
const Instituciones: FC = () => {
  const { setFieldValue, values } = useFormikContext<ValoresOperativo>();
  return (
    <>
      <button onClick={() => void setFieldValue("institucionesIds", [AMC])}>solo AMC</button>
      <button onClick={() => void setFieldValue("institucionesIds", [AMC, PPNN])}>AMC + PPNN</button>
      <output data-testid="tipo">{values.tipoCodigo}</output>
    </>
  );
};

const montar = (
  modo: "alta" | "edicion" = "alta",
  iniciales: Partial<ValoresOperativo> = {},
) =>
  render(
    <Formik<ValoresOperativo>
      initialValues={{ ...VALORES_INICIALES, institucionesIds: [AMC], ...iniciales }}
      onSubmit={vi.fn()}
    >
      <>
        <SelectorTipoOperativo
          configuracion={FORMULARIO_7}
          instituciones={INSTITUCIONES}
          modo={modo}
          formularioCodigo="DMIT"
          fechaJornada="2026-08-27"
        />
        <Instituciones />
      </>
    </Formik>,
  );

const tipo = () => screen.getByTestId("tipo").textContent;
const opcion = (nombre: RegExp) => screen.getByRole("button", { name: nombre });

describe("SelectorTipoOperativo · alta (2026-11-18)", () => {
  beforeEach(() => {
    vi.mocked(OperativoService.proximoIdentificadorPorTipo).mockImplementation(
      (_fecha, _formulario, codigo) =>
        Promise.resolve({
          prefijo: codigo,
          siguiente: 22,
          identificador: `${codigo}-022-27-AGO-2026`,
        }),
    );
  });

  it("muestra el control segmentado OC · Operativo de Control / IC · Intervención de Control", () => {
    montar();
    expect(opcion(/OC · Operativo de Control/)).toBeInTheDocument();
    expect(opcion(/IC · Intervención de Control/)).toBeInTheDocument();
  });

  it("solo AMC propone IC; AMC + PPNN lo recalcula a OC", async () => {
    montar();
    await waitFor(() => expect(tipo()).toBe("IC"));
    expect(screen.getByText("Automático por instituciones")).toBeInTheDocument();
    expect(opcion(/IC · Intervención/)).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByText("AMC + PPNN"));
    await waitFor(() => expect(tipo()).toBe("OC"));
  });

  it("la elección manual se respeta al cambiar instituciones, y «Volver a automático» la suelta", async () => {
    montar("alta", { institucionesIds: [AMC, PPNN] });
    await waitFor(() => expect(tipo()).toBe("OC"));

    await userEvent.click(opcion(/IC · Intervención/));
    expect(tipo()).toBe("IC");
    expect(screen.getByText("Elegido manualmente")).toBeInTheDocument();

    // Cambiar las instituciones ya no lo pisa.
    await userEvent.click(screen.getByText("AMC + PPNN"));
    expect(tipo()).toBe("IC");

    await userEvent.click(screen.getByRole("button", { name: "Volver a automático" }));
    await waitFor(() => expect(tipo()).toBe("OC"));
    expect(screen.getByText("Automático por instituciones")).toBeInTheDocument();
  });

  it("elegir a mano el mismo tipo que propone la regla no lo marca como manual", async () => {
    montar();
    await waitFor(() => expect(tipo()).toBe("IC"));
    await userEvent.click(opcion(/IC · Intervención/));
    expect(screen.queryByText("Elegido manualmente")).not.toBeInTheDocument();
  });

  it("muestra la vista previa del Id con la fecha del cuadro y el tipo elegido", async () => {
    montar();
    expect(await screen.findByText("IC-022-27-AGO-2026")).toBeInTheDocument();
    expect(OperativoService.proximoIdentificadorPorTipo).toHaveBeenCalledWith(
      "2026-08-27",
      "DMIT",
      "IC",
    );

    await userEvent.click(opcion(/OC · Operativo/));
    expect(await screen.findByText("OC-022-27-AGO-2026")).toBeInTheDocument();
  });

  it("si la vista previa falla, lo dice sin bloquear", async () => {
    vi.mocked(OperativoService.proximoIdentificadorPorTipo).mockRejectedValue(new Error("red"));
    montar();
    expect(await screen.findByText("Se asignará al registrar")).toBeInTheDocument();
  });
});

describe("SelectorTipoOperativo · edición (2026-11-18)", () => {
  beforeEach(() => {
    vi.mocked(OperativoService.proximoIdentificadorPorTipo).mockClear();
  });

  it("el tipo queda bloqueado con «El identificador no cambia al editar» y no se recalcula", async () => {
    montar("edicion", { tipoCodigo: "IC", institucionesIds: [AMC] });

    const ic = opcion(/IC · Intervención/);
    const oc = opcion(/OC · Operativo/);
    expect(ic).toHaveAttribute("aria-pressed", "true");
    expect(oc).toHaveAttribute("aria-disabled", "true");
    expect(oc).toHaveAttribute("title", MOTIVO_TIPO_FIJO);

    await userEvent.click(oc);
    await userEvent.click(screen.getByText("AMC + PPNN"));
    expect(tipo()).toBe("IC");
    expect(OperativoService.proximoIdentificadorPorTipo).not.toHaveBeenCalled();
    expect(screen.getByText(/El identificador no cambia al editar/)).toBeInTheDocument();
  });
});
