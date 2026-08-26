/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: jornada.spec.tsx
 * Responsabilidad: Verificar qué se puede tocar, qué no, y que se diga con palabras.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * ESTA PANTALLA MUESTRA MÁS DE LO QUE DEJA TOCAR, Y ESO ES LO QUE SE PRUEBA.
 *
 * De los nueve formularios, el DMIT participa en cuatro. En los otros cinco solo mira. Si
 * el marcado de secciones se rompiera, la pantalla ofrecería botones que el servidor
 * rechaza con 403 —molesto pero inocuo— o escondería los que sí sirven.
 *
 * Y LO QUE NO ESTÁ SE PRUEBA IGUAL QUE LO QUE ESTÁ: no hay «Exportar PDF» ni «Cerrar
 * cuadro». Las dos son de la Dirección, y la de exportar es el artefacto que circulaba
 * por WhatsApp. Copiar la pantalla del Director las habría arrastrado sin que nadie lo
 * decidiera; la prueba está para que no vuelvan por descuido.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import TablaJornada from "./TablaJornada.tsx";
import type { FilaJornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import { JornadaService } from "../../services/jornada.service.ts";

vi.mock("../../services/jornada.service.ts", () => ({
  JornadaService: { consultarJornada: vi.fn() },
}));
vi.mock("../../hooks/useVentanaCarga.ts", () => ({
  useVentanaCarga: () => ({
    ventana: null,
    cargando: false,
    error: null,
    puedeEscribir: true,
    mensaje: "",
    horaCierre: null,
    cuentaAtras: null,
    recargar: vi.fn(),
  }),
}));

const fila = (parcial: Partial<FilaJornada> = {}): FilaJornada => ({
  id: 1,
  identificador: "ICNECU-001-26-AGO-2026",
  esAdicional: false,
  origen: null,
  horario: "18H00 A 23H30",
  personal: [
    { funcionarioId: 1, nombre: "YUNDA JESSICA", esResponsable: true },
    { funcionarioId: 2, nombre: "CAMPAÑA JUAN", esResponsable: false },
  ],
  zonales: ["DMQ"],
  puntoEncuentro: "AMC Matriz",
  tipoControl: "Alertas ECU 911",
  instituciones: ["AMC"],
  conductor: null,
  placa: null,
  observaciones: null,
  estadoTransporte: "PENDIENTE",
  esNocturno: true,
  alertas: [],
  ...parcial,
});

const seccion = (parcial: Partial<SeccionJornada> = {}): SeccionJornada => ({
  numero: 6,
  codigo: "ICNECU",
  nombre: "Patrulla de Reacción Nocturna",
  colorFondo: "#1b3a5c",
  colorAcento: "#000000",
  colorNombre: "azul",
  responsable: "DMIP Inspecciones + DMIT",
  acceso: "APORTA",
  totalOperativos: 1,
  filas: [fila()],
  evidencia: null,
  ...parcial,
});

const tabla = (secciones: SeccionJornada[], bloqueado = false) =>
  render(
    <TablaJornada
      secciones={secciones}
      mensajeVacio="No hay nada."
      onEditarPersonal={vi.fn()}
      bloqueado={bloqueado}
      motivoBloqueo={bloqueado ? "El cuadro del día ya fue cerrado." : null}
    />,
  );

describe("la jornada distingue lo editable de lo que solo se mira", () => {
  it("donde el departamento participa, la fila ofrece su personal", () => {
    tabla([seccion({ acceso: "APORTA" })]);

    expect(
      screen.getByRole("button", { name: "Personal" }),
    ).toBeInTheDocument();
  });

  it("donde no participa, la fila no ofrece nada", () => {
    tabla([seccion({ acceso: "LECTURA" })]);

    expect(screen.queryByRole("button", { name: "Personal" })).toBeNull();
  });

  /**
   * Es la que discrimina. Las dos anteriores pasarían con un botón que dependiera de
   * cualquier otra cosa; esta exige que dependa **del acceso de la sección**, con las dos
   * mitades en la misma tabla.
   */
  it("en la misma jornada conviven las dos, y solo una tiene botón", () => {
    tabla([
      seccion({ numero: 6, codigo: "ICNECU", acceso: "APORTA" }),
      seccion({
        numero: 1,
        codigo: "FIJOS",
        nombre: "Operativos de Control Fijos",
        acceso: "LECTURA",
        filas: [fila({ id: 2, identificador: "OCF-001-26-AGO-2026" })],
      }),
    ]);

    expect(screen.getAllByRole("button", { name: "Personal" })).toHaveLength(1);
  });

  it("el bloqueo apaga el botón y dice por qué, no lo esconde", () => {
    // Un botón que desaparece obliga a preguntar por teléfono, que es el canal que este
    // sistema existe para reemplazar.
    tabla([seccion({ acceso: "ESCRITURA" })], true);

    const boton = screen.getByRole("button", { name: "Personal" });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute("title", "El cuadro del día ya fue cerrado.");
  });
});

describe("el banner dice el acceso con palabras, no con la ausencia de un botón", () => {
  it("una sección editable lo declara", () => {
    const { container } = tabla([seccion({ acceso: "ESCRITURA" })]);

    expect(container).toHaveTextContent("personal editable");
  });

  it("el cupo del rol que aporta también se nombra", () => {
    const { container } = tabla([seccion({ acceso: "APORTA" })]);

    expect(container).toHaveTextContent("personal editable, con cupo");
  });

  it("una sección ajena dice que es de solo lectura", () => {
    const { container } = tabla([seccion({ acceso: "LECTURA" })]);

    expect(container).toHaveTextContent("solo lectura");
  });

  it("y el banner sigue llevando número y nombre en texto (regla 6)", () => {
    const { container } = tabla([seccion()]);

    expect(container).toHaveTextContent("6. Patrulla de Reacción Nocturna");
  });
});

describe("P-13 no hereda lo que es de la Dirección", () => {
  const jornada = {
    cabecera: {
      ordenTrabajo: "AMC-2026-AGO-26",
      fecha: "2026-08-26",
      fechaNatural: "miércoles 26 de agosto de 2026",
      nroSemana: 35,
      anioSemana: 2026,
      estado: "APROBADO" as const,
      totalOperativos: 1,
      totalAlertas: 0,
      formulariosSinCarga: 0,
    },
    secciones: [seccion({ acceso: "APORTA" }), seccion({
      numero: 1,
      codigo: "FIJOS",
      nombre: "Operativos de Control Fijos",
      acceso: "LECTURA",
      filas: [fila({ id: 2, identificador: "OCF-001-26-AGO-2026" })],
    })],
  };

  const montar = async () => {
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(jornada);
    render(<JornadaDiaPage />);
    await screen.findByText("AMC-2026-AGO-26");
  };

  it("no ofrece exportar el PDF: es RN-44 y es de la Dirección", async () => {
    await montar();

    expect(screen.queryByRole("button", { name: /Exportar/i })).toBeNull();
  });

  it("no ofrece cerrar el cuadro", async () => {
    await montar();

    expect(screen.queryByRole("button", { name: /Cerrar cuadro/i })).toBeNull();
  });

  it("dice cuántos formularios puede tocar de los que ve", async () => {
    // Regla 6 otra vez: la diferencia entre ver y poder no se deduce contando botones.
    await montar();

    expect(
      screen.getByText(/1 de 2 formularios editables/),
    ).toBeInTheDocument();
  });

  it("la sección ajena se muestra entera, no se oculta ni se recorta", async () => {
    // Es la decisión de negocio del 2026-08-26. Si alguien volviera a esconder lo ajeno,
    // esta prueba lo diría, y la conversación volvería a la mesa en lugar de ocurrir en
    // un commit.
    await montar();

    const tablaEnPantalla = screen.getByRole("table");
    expect(
      within(tablaEnPantalla).getByText("OCF-001-26-AGO-2026"),
    ).toBeInTheDocument();
  });
});
