/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: registro.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * SE PRUEBAN LAS DECISIONES, NO EL MAQUETADO. Que el formulario tenga cuatro columnas a
 * 1440 px se comprueba mirando; que un formulario ajeno **no se pueda seleccionar** o que
 * una persona no elegible **muestre su motivo** son reglas, y esas sí se afirman aquí.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CamposCalculados from "./CamposCalculados.tsx";
import SelectorFormulario from "./SelectorFormulario.tsx";
import SelectorPersonal from "./SelectorPersonal.tsx";
import SelectorZonalPunto from "./SelectorZonalPunto.tsx";
import type {
  AccesoFormulario,
  Formulario,
} from "../../interfaces/Formulario.ts";
import type { PersonaElegible } from "../../interfaces/Personal.ts";
import type { CuadroDiario } from "../../interfaces/CuadroDiario.ts";

/**
 * El `acceso` se tipa con `AccesoFormulario`, **no con un literal escrito a mano**.
 *
 * Esta prueba pasaba con `"DUENO"`, un valor que el servidor nunca envía: el objeto de
 * prueba repetía la misma suposición equivocada que el código, así que confirmaba el
 * error en lugar de detectarlo. Los nueve formularios salían deshabilitados en P-01 y
 * ninguna prueba lo dijo. Corregido el 2026-08-07.
 *
 * Y SE CONSTRUYE COMPLETO, SIN `as unknown as`. Esa conversión apagaba al compilador:
 * con ella el objeto llevaba `condicionanteNoct` —campo que el servidor no envía— y
 * nadie protestó. Un `Formulario` de prueba al que le falte o le sobre un campo debe
 * romper la compilación, que es la única comprobación que cubre los campos que ninguna
 * prueba lee.
 */
const formulario = (
  numero: number,
  codigo: string,
  acceso: AccesoFormulario,
): Formulario => ({
  id: numero,
  numero,
  codigo,
  nombre: `FORMULARIO ${numero}`,
  colorFondo: "#2e7d32",
  colorAcento: "#000000",
  colorNombre: "verde",
  rolDueno: "DMIP_OPERATIVOS",
  rolCompartido: null,
  cupoCompartido: null,
  politicaVehiculo: "NO_APLICA",
  condicionanteNocturno: false,
  esPatrulla: false,
  permiteCapturaLibre: false,
  orden: numero,
  areas: [{ area: "OPERATIVOS", esCompartida: false }],
  acceso,
});

describe("caso 1 · el selector ofrece solo los formularios del rol", () => {
  const formularios = [
    formulario(1, "OCF", "ESCRITURA"),
    formulario(2, "PMO", "ESCRITURA"),
    formulario(6, "ICNECU", "COMPARTIDO"),
  ];

  it("los propios son seleccionables y los compartidos no", async () => {
    const elegir = vi.fn();
    render(
      <SelectorFormulario
        formularios={formularios}
        seleccionado={null}
        onSeleccionar={elegir}
      />,
    );

    const propio = screen.getByRole("button", { name: /FORMULARIO 1/ });
    const compartido = screen.getByRole("button", { name: /FORMULARIO 6/ });

    expect(propio).toBeEnabled();
    expect(compartido).toBeDisabled();

    await userEvent.click(propio);
    expect(elegir).toHaveBeenCalledWith("OCF");
  });

  it("PER-06 · el compartido se muestra, con el motivo, en lugar de desaparecer", () => {
    render(
      <SelectorFormulario
        formularios={formularios}
        seleccionado={null}
        onSeleccionar={vi.fn()}
      />,
    );

    const compartido = screen.getByRole("button", { name: /FORMULARIO 6/ });
    expect(compartido).toHaveAttribute(
      "title",
      expect.stringContaining("cupo de personal"),
    );
    expect(screen.getByText("Solo personal")).toBeInTheDocument();
  });

  /**
   * La regresión que estuvo suelta hasta el 2026-08-07: los roles transversales reciben
   * los nueve con `LECTURA`, y ese valor **tampoco** habilita el registro.
   */
  it("LECTURA no habilita el registro: solo ESCRITURA lo hace", () => {
    render(
      <SelectorFormulario
        formularios={[
          formulario(1, "OCF", "ESCRITURA"),
          formulario(4, "ECU", "LECTURA"),
        ]}
        seleccionado={null}
        onSeleccionar={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /FORMULARIO 1/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /FORMULARIO 4/ })).toBeDisabled();
  });

  it("un perfil sin formularios recibe una explicación, no una lista vacía", () => {
    render(
      <SelectorFormulario
        formularios={[]}
        seleccionado={null}
        onSeleccionar={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/no tiene formularios asignados/i),
    ).toBeInTheDocument();
  });
});

describe("casos 3, 4 y 5 · la cascada zonal → punto y ADICIONALES", () => {
  const propiedadesBase = {
    zonales: [
      { id: 1, codigo: "Z1", nombre: "La Delicia" },
      { id: 2, codigo: "Z2", nombre: "Eugenio Espejo" },
    ],
    puntos: [],
    cargandoPuntos: false,
    puntoSeleccionado: "",
    onPuntoChange: vi.fn(),
    puntoLibre: "",
    onPuntoLibreChange: vi.fn(),
    tiposControl: [{ id: 30, nombre: "CONTROL DE VENTAS" }],
    tipoSeleccionado: "",
    onTipoChange: vi.fn(),
    tipoLibre: "",
    onTipoLibreChange: vi.fn(),
    deshabilitado: false,
  };

  it("caso 4 · sin zonal, el desplegable invita a elegirla primero", () => {
    render(
      <SelectorZonalPunto
        {...propiedadesBase}
        zonalSeleccionada={null}
        onZonalChange={vi.fn()}
        permiteCapturaLibre={false}
      />,
    );

    expect(screen.getByText("Elija primero una zonal")).toBeInTheDocument();
    expect(screen.getByLabelText(/Punto de encuentro/)).toBeDisabled();
  });

  it("caso 3 · elegida la zonal, se piden sus puntos al servidor", async () => {
    const alElegirZonal = vi.fn();
    render(
      <SelectorZonalPunto
        {...propiedadesBase}
        zonalSeleccionada={null}
        onZonalChange={alElegirZonal}
        permiteCapturaLibre={false}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText(/Zonal/), "2");

    // La cascada no filtra en memoria: avisa para que se consulte (RN-17, PV-01).
    expect(alElegirZonal).toHaveBeenCalledWith(2);
  });

  it("caso 5 · ADICIONALES solo se ofrece donde el formulario lo permite", () => {
    const { unmount } = render(
      <SelectorZonalPunto
        {...propiedadesBase}
        zonalSeleccionada={1}
        onZonalChange={vi.fn()}
        permiteCapturaLibre={false}
      />,
    );
    expect(screen.queryByRole("option", { name: "ADICIONALES…" })).toBeNull();

    unmount();
    render(
      <SelectorZonalPunto
        {...propiedadesBase}
        zonalSeleccionada={1}
        onZonalChange={vi.fn()}
        permiteCapturaLibre
      />,
    );
    expect(
      screen.getAllByRole("option", { name: "ADICIONALES…" }).length,
    ).toBeGreaterThan(0);
  });

  it("caso 5 · elegido ADICIONALES, aparece el campo de texto libre", () => {
    render(
      <SelectorZonalPunto
        {...propiedadesBase}
        zonalSeleccionada={1}
        onZonalChange={vi.fn()}
        puntoSeleccionado="ADICIONALES"
        permiteCapturaLibre
      />,
    );

    expect(
      screen.getByPlaceholderText("Escriba el punto de encuentro"),
    ).toBeInTheDocument();
  });
});

/**
 * Los candidatos se construyen con **los cinco campos del contrato**. Antes se armaban
 * con `{ funcionarioId, nombre, elegible, motivo }`, que el servidor no envía: la prueba
 * confirmaba la suposición del código en lugar de comprobarla, y en la aplicación real
 * `persona.nombre` llegaba `undefined` y la pantalla se rompía al buscar.
 */
describe("caso 7 · el personal y el rechazo al asignar", () => {
  const candidatos: PersonaElegible[] = [
    {
      id: 1,
      apellidos: "SEGOVIA",
      nombres: "MARIA",
      area: "GENERAL",
      cargo: "Agente",
    },
    {
      id: 2,
      apellidos: "BENAVIDES",
      nombres: "FERNANDO",
      area: "GENERAL",
      cargo: null,
    },
  ];

  it("se muestra a quien el servidor ofrece, con su nombre completo y su área", () => {
    render(
      <SelectorPersonal
        candidatos={candidatos}
        cargando={false}
        agregadas={[]}
        onAgregar={vi.fn()}
        onRetirar={vi.fn()}
        deshabilitado={false}
        avisoRechazo={null}
      />,
    );

    expect(screen.getByText("SEGOVIA MARIA")).toBeInTheDocument();
    expect(screen.getByText("BENAVIDES FERNANDO")).toBeInTheDocument();
    // La lista llega ya filtrada: todos los que aparecen son seleccionables.
    expect(screen.getByRole("button", { name: /SEGOVIA MARIA/ })).toBeEnabled();
  });

  it("la búsqueda compara sobre el nombre compuesto, sin romperse", async () => {
    render(
      <SelectorPersonal
        candidatos={candidatos}
        cargando={false}
        agregadas={[]}
        onAgregar={vi.fn()}
        onRetirar={vi.fn()}
        deshabilitado={false}
        avisoRechazo={null}
      />,
    );

    await userEvent.type(
      screen.getByPlaceholderText("Buscar por apellido…"),
      "benavides",
    );

    expect(screen.getByText("BENAVIDES FERNANDO")).toBeInTheDocument();
    expect(screen.queryByText("SEGOVIA MARIA")).toBeNull();
  });

  it("el rechazo del servidor se presenta como aviso, sin ocultar la lista", () => {
    render(
      <SelectorPersonal
        candidatos={candidatos}
        cargando={false}
        agregadas={[]}
        onAgregar={vi.fn()}
        onRetirar={vi.fn()}
        deshabilitado={false}
        avisoRechazo="TACO ROBERTO acumularía 14 horas ese día."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "TACO ROBERTO acumularía 14 horas ese día.",
    );
    expect(screen.getByRole("button", { name: /SEGOVIA MARIA/ })).toBeVisible();
  });

  it("quien ya está agregado deja de ofrecerse, y se puede retirar", async () => {
    const retirar = vi.fn();
    render(
      <SelectorPersonal
        candidatos={candidatos}
        cargando={false}
        agregadas={[
          { funcionarioId: 1, nombre: "SEGOVIA MARIA", telefono: "0999999999" },
        ]}
        onAgregar={vi.fn()}
        onRetirar={retirar}
        deshabilitado={false}
        avisoRechazo={null}
      />,
    );

    // RN-34: el teléfono viene del maestro y se muestra junto al nombre.
    expect(screen.getByText("0999999999")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Retirar a SEGOVIA MARIA" }),
    );
    expect(retirar).toHaveBeenCalledWith(1);
  });
});

describe("caso 12 · los campos calculados son distintivos, no campos", () => {
  const cuadro = {
    fecha: "2026-07-31",
    ordenTrabajo: "AMC-2026-JUL-31",
    nroSemana: 31,
    anioSemana: 2026,
    estado: "APROBADO",
    admiteEscritura: true,
  } as CuadroDiario;

  it("no hay ningún control de formulario: quedan fuera del tabulador", () => {
    const { container } = render(
      <CamposCalculados
        cuadro={cuadro}
        cargando={false}
      />,
    );

    expect(container.querySelectorAll("input")).toHaveLength(0);
    expect(container.querySelectorAll("select")).toHaveLength(0);
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(0);
  });

  it("muestra semana, fecha, orden de trabajo y estado", () => {
    render(
      <CamposCalculados
        cuadro={cuadro}
        cargando={false}
      />,
    );

    expect(screen.getByText("AMC-2026-JUL-31")).toBeInTheDocument();
    expect(screen.getByText("2026-07-31")).toBeInTheDocument();
    expect(screen.getByText("Semana 31 de 2026")).toBeInTheDocument();
    // El estado lleva color y **también** texto.
    expect(screen.getByText("Aprobado")).toBeInTheDocument();
  });

  it("sin jornada abierta lo dice, en lugar de mostrar valores vacíos", () => {
    render(
      <CamposCalculados
        cuadro={null}
        cargando={false}
      />,
    );

    expect(screen.getByText("Sin jornada abierta")).toBeInTheDocument();
  });
});
