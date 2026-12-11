/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz consolidada
 * Archivo: matriz.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * TODAS LAS PRUEBAS DE ESTE ARCHIVO COMPRUEBAN LO MISMO DESDE ÁNGULOS DISTINTOS: que en un
 * sistema llamado *cuadro de colores* **ninguna información dependa solo del color**. El
 * banner lleva número y nombre; la celda amarilla lleva su motivo; el borde crítico lleva
 * el suyo. Es la regla 6 de CLAUDE.md y son los casos 2, 4 y 5 del plan.
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import MatrizConsolidadaPage from "../../pages/MatrizConsolidadaPage.tsx";
import { DocumentoService } from "../../services/documento.service.ts";

// La sesión: el chip «Perfil» del encabezado sale de ella (plantilla visual, 2026-10-24).
vi.mock("../../hooks/useUser.ts", () => ({
  useUser: () => ({ user: { rolCodes: ["DIRECTOR"], rolName: "Dirección", displayName: "Prueba" } }),
}));
vi.mock("../../services/documento.service.ts", () => ({
  DocumentoService: { consultarMatriz: vi.fn(), exportarMatriz: vi.fn() },
}));
// La descarga crea un enlace con `URL.createObjectURL`, que jsdom no trae.
vi.mock("../../utils/banner.util.ts", async (original) => ({
  ...(await original<typeof import("../../utils/banner.util.ts")>()),
  descargarArchivo: vi.fn(),
}));
vi.mock("../../services/cuadroDiario.service.ts", () => ({
  CuadroDiarioService: {
    resumenAprobacion: vi.fn().mockRejectedValue(new Error("sin resumen")),
    aprobarFirmar: vi.fn(),
    reabrir: vi.fn(),
  },
}));
// Por defecto, la Dirección: tiene `cuadro:cerrar-reabrir`. Cada prueba puede quitárselo.
const permiso = vi.hoisted(() => ({ reabrir: true }));
vi.mock("../../hooks/usePermiso.ts", () => ({
  usePermiso: () => permiso.reabrir,
  useTieneRol: () => true,
}));
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { CuadroDiarioService } from "../../services/cuadroDiario.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import FiltroFormulario from "./FiltroFormulario.tsx";
import TablaMatriz from "./TablaMatriz.tsx";
import { columnasDeCabecera, ocupacionPorFila } from "../../pruebas/rejillaTabla.ts";
import type { FilaMatriz, SeccionMatriz } from "../../interfaces/Documento.ts";
import type {
  CuadroAprobadoFirmado,
  ResumenAprobacionCuadro,
} from "../../interfaces/CuadroDiario.ts";

const fila = (parcial: Partial<FilaMatriz> = {}): FilaMatriz => ({
  id: 1,
  identificador: "ICNECU-001-31-JUL-2026",
  grupoRegistro: `registro-${parcial.id ?? 1}`,
  esLote: false,
  // El bloque lo decide el servidor (2026-11-12): por omisión, cada operativo el suyo. Las pruebas
  // de agrupación ponen el mismo `grupo` a las filas que el servidor juntaría.
  grupo: `op-${parcial.id ?? 1}`,
  operativoGrupo: parcial.identificador ?? "ICNECU-001",
  // Adicional del día · 2026-08-20. La fila ordinaria no nace de ninguno.
  esAdicional: false,
  origen: null,
  horario: "18H00 A 23H30",
  personal: [
    {
      funcionarioId: 1,
      nombre: "YUNDA JESSICA",
      telefono: "97 969 0786",
      esResponsable: true,
      // Ventana efectiva: heredan el horario del operativo (el caso normal).
      horaInicio: "18:00",
      horaFin: "23:30",
    },
    // Sin teléfono a propósito: el maestro admite `null` y hay fichas reales así.
    {
      funcionarioId: 2,
      nombre: "CAMPAÑA JUAN",
      telefono: null,
      esResponsable: false,
      horaInicio: "18:00",
      horaFin: "23:30",
    },
  ],
  zonales: ["DMQ"],
  puntoEncuentro: "AMC Matriz",
  tipoControl: "Alertas ECU 911",
  instituciones: ["AMC"],
  conductor: null,
  placa: null,
  observaciones: [],
  estadoTransporte: "PENDIENTE",
  esNocturno: true,
  alertas: [],
  ...parcial,
});

const seccion = (parcial: Partial<SeccionMatriz> = {}): SeccionMatriz => ({
  numero: 6,
  codigo: "ICNECU",
  nombre: "Patrulla de Reacción Nocturna",
  // 6 · REACN no tiene prefijo de adicional: hoy solo lo tiene el 2 · PMO.
  colorFondo: "#1b3a5c",
  colorAcento: "#000000",
  colorNombre: "azul",
  responsable: "DMIP Inspecciones + DMIT",
  esPatrulla: true,
  // 6 · REACN no tiene prefijo de adicional: hoy solo lo tiene el 2 · PMO.
  admiteAdicionales: false,
  totalOperativos: 1,
  filas: [fila()],
  evidencia: null,
  ...parcial,
});

/** Dónde dejó la navegación: ruta y consulta. */
const DestinoOrdenes = () => {
  const { pathname, search } = useLocation();
  return <p data-testid="destino">{pathname + search}</p>;
};


/** La firma vigente de un cuadro aprobado y firmado (2026-11-14). */
const FIRMA = {
  firmadoEn: "2026-11-14T13:05:00.000Z",
  titular: "LIDER FRANKLIN DE LA GUERRA PORTUGAL",
  sha256: "a".repeat(64),
};

/** El resumen de «Aprobar cuadro»: listo, sin firma; con `pendientes`, un departamento en revisión. */
const resumenAprobacion = (
  opciones: { pendientes?: number; enRevision?: boolean } = {},
): ResumenAprobacionCuadro => ({
  estadoCuadro: "APROBADO",
  listo: true,
  departamentos: [
    {
      departamento: "DMIP_OPERATIVOS",
      nombre: "DMIP · Unidad de Operativos",
      estado: opciones.enRevision ? "EN_REVISION" : "APROBADO",
      texto: opciones.enRevision ? "En revisión" : "Aprobado por Navarrete · 16:13",
      operativos: 4,
      conAprobador: true,
      aprobadores: ["Navarrete Jungal Franklin Fernando"],
      aprobadoPor: opciones.enRevision ? null : "Navarrete Jungal Franklin Fernando",
      aprobadoEn: opciones.enRevision ? null : "2026-11-13T21:13:00.000Z",
      devueltoPor: null,
      pendiente: !!opciones.enRevision,
    },
    {
      departamento: "DMIP_INSPECCIONES",
      nombre: "DMIP · Inspecciones Técnicas y Generales",
      estado: "SIN_INFORMACION",
      texto: "Sin información registrada",
      operativos: 0,
      conAprobador: false,
      aprobadores: [],
      aprobadoPor: null,
      aprobadoEn: null,
      devueltoPor: null,
      pendiente: false,
    },
  ],
  pendientes: opciones.pendientes ?? 0,
  requeridos: 1,
  aprobados: opciones.enRevision ? 0 : 1,
  operativos: 4,
  formulariosSinInformacion: 6,
  operativosConAlerta: 2,
  firma: null,
});

const aprobadoFirmado = (): CuadroAprobadoFirmado => ({
  cuadro: { ordenTrabajo: "AMC-2026-10-09" } as CuadroAprobadoFirmado["cuadro"],
  firma: FIRMA,
});

describe("caso 2 · el banner no es solo color", () => {
  it("lleva número y nombre en el texto", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(
      screen.getByText("6. Patrulla de Reacción Nocturna"),
    ).toBeInTheDocument();
  });

  it("el color se aplica en línea, tal como llega del servidor", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[seccion({ colorFondo: "#1b3a5c" })]}
        mensajeVacio="Sin datos"
      />,
    );

    // Ocho columnas agrupadas desde el 2026-11-27. El banner las abarca todas.
    const banner = container.querySelector<HTMLElement>("td[colspan='8']");

    expect(banner).not.toBeNull();
    // Regla 3: no existe una clase por formulario, el color es un dato.
    expect(banner?.style.backgroundColor).toBe("rgb(27, 58, 92)");
    // Fondo oscuro: el texto tiene que salir blanco para leerse.
    expect(banner?.style.color).toBe("rgb(255, 255, 255)");
  });

  it("muestra el responsable, el conteo y el nombre del color del Excel", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(
      screen.getByText(/DMIP Inspecciones \+ DMIT · 1 operativo · azul/),
    ).toBeInTheDocument();
  });
});

describe("caso 3 · el formulario sin carga deja constancia", () => {
  it("dice el departamento y la hora de cierre de su ventana", () => {
    const vacia = seccion({
      numero: 7,
      codigo: "DMIT",
      nombre: "Operativo DMIT",
      totalOperativos: 0,
      filas: [],
      evidencia: {
        leyenda: "La información de este formulario no fue ingresada.",
        responsable: "DMIT Instrucción",
        horaCierre: "15:00",
      },
    });

    render(
      <TablaMatriz
        secciones={[vacia]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(
      screen.getByText("La información de este formulario no fue ingresada."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Responsable: DMIT Instrucción · cierre 3:00 PM/),
    ).toBeInTheDocument();
  });

  it("sin evidencia no se inventa ninguna fila", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(screen.queryByText(/no fue ingresada/)).toBeNull();
  });
});

describe("la DAF espera la jornada aprobada (2026-12-09)", () => {
  it("con `esperaDaf`, la celda Transporte es neutra y sin amarillo", () => {
    const { container } = render(
      <TablaMatriz secciones={[seccion({ filas: [fila({ conductor: null, alertas: [], esperaDaf: true })] })]} mensajeVacio="" />,
    );
    const celda = container.querySelector('[data-transporte="vehiculoDaf"]') as HTMLElement;

    expect(celda).toHaveTextContent("Vehículo DAF");
    expect(celda).toHaveTextContent("Se asigna cuando se apruebe la jornada");
    expect(screen.queryByText("Sin asignar")).toBeNull();
  });

  it("aprobada (sin `esperaDaf`), «Sin asignar» con su alerta como siempre", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[
          seccion({
            filas: [
              fila({
                conductor: null,
                alertas: [{ codigo: "ALV-02", campo: "conductor", mensaje: "Falta asignar conductor.", critica: false }],
              }),
            ],
          }),
        ]}
        mensajeVacio=""
      />,
    );

    expect(container.querySelector('[data-transporte="vehiculoDaf"]')).toBeNull();
    expect(screen.getAllByText("Sin asignar").length).toBeGreaterThan(0);
  });
});

describe("casos 4 y 5 · la celda alertada lleva siempre su motivo", () => {
  const conAlerta = (critica: boolean) =>
    seccion({
      filas: [
        fila({
          alertas: [
            {
              codigo: critica ? "ALV-04" : "ALV-02",
              campo: "conductor",
              mensaje: critica
                ? "Operativo nocturno sin conductor: impide cerrar la jornada."
                : "Falta asignar conductor. Lo hace la DAF.",
              critica,
            },
          ],
        }),
      ],
    });

  it("caso 4 · el Amarillo de Alerta va acompañado del texto", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[conAlerta(false)]}
        mensajeVacio="Sin datos"
      />,
    );

    // Amarillo con borde (sistema de diseño, 2026-11-14).
    const celda = container.querySelector<HTMLElement>("td.bg-alerta-fondo");

    expect(celda).not.toBeNull();
    expect(celda).toHaveAttribute(
      "title",
      "Falta asignar conductor. Lo hace la DAF.",
    );
    // La celda vacía dice «Sin asignar» (2026-10-26); el motivo completo, en el texto emergente.
    expect(within(celda as HTMLElement).getByText("Sin asignar")).toBeInTheDocument();
    expect(screen.queryByText("Falta asignar conductor. Lo hace la DAF.")).toBeNull();
  });

  it("caso 5 · la crítica se distingue con `ring`, y no con `border`", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[conAlerta(true)]}
        mensajeVacio="Sin datos"
      />,
    );

    const celda = container.querySelector<HTMLElement>("td.ring-error");

    // FASE5 §5.3. La crítica se marca con `ring`, no con un `border` DE COLOR propio, que
    // desplazaría el contenido y desalinearía la fila. El `border-t` que la celda pueda
    // llevar es el SEPARADOR DE OPERATIVO (`BORDE_OPERATIVO` de TablaMatriz): va en todas las
    // celdas del renglón por igual y no desalinea, así que se excluye solo el borde de color.
    expect(celda?.className).toContain("ring-2");
    expect(celda?.className).toContain("ring-error");
    expect(celda?.className).toContain("ring-inset");
    expect(celda?.className).not.toMatch(/border-(error|warning)/);
    expect(celda).toHaveAttribute(
      "title",
      "Operativo nocturno sin conductor: impide cerrar la jornada.",
    );
  });
});

describe("agrupación de las copias del formulario 8", () => {
  it("junta los operativos idénticos de una persona: identificador por fila, personal fusionado con «(n)»", () => {
    const persona = {
      funcionarioId: 9,
      nombre: "SOSA JOSE",
      telefono: null,
      esResponsable: false,
      horaInicio: "08:00",
      horaFin: "12:00",
    };
    // Tres operativos idénticos salvo el identificador: las copias que genera el 8. El servidor
    // las pone en el mismo bloque (`grupo`).
    const comun = {
      grupo: "8-1",
      horario: "08H00 A 12H00",
      personal: [persona],
      zonales: ["DMQ"],
      puntoEncuentro: "AMC",
      tipoControl: "X",
      instituciones: ["AMC"],
      conductor: null,
      placa: null,
      observaciones: [],
      estadoTransporte: "PENDIENTE" as const,
      esNocturno: false,
      esAdicional: false,
      origen: null,
      alertas: [],
    };
    render(
      <TablaMatriz
        secciones={[
          seccion({
            totalOperativos: 3,
            filas: [
              fila({ ...comun, id: 1, identificador: "IG-001" }),
              fila({ ...comun, id: 2, identificador: "IG-002" }),
              fila({ ...comun, id: 3, identificador: "IG-003" }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    // Los tres identificadores, cada uno en su fila.
    expect(screen.getByText("IG-001")).toBeInTheDocument();
    expect(screen.getByText("IG-002")).toBeInTheDocument();
    expect(screen.getByText("IG-003")).toBeInTheDocument();
    // El personal aparece UNA sola vez, con el conteo de operativos del grupo.
    const celdaPersonal = screen.getByText("SOSA JOSE (3)").closest("td");
    expect(celdaPersonal).toBeInTheDocument();
    // Personal va arriba a la izquierda (2026-10-26), como en las demás filas.
    expect(celdaPersonal?.className).toContain("align-top");
    expect(celdaPersonal?.className).not.toContain("text-center");
  });
});

describe("agrupación de la patrulla (formulario 6)", () => {
  it("junta las personas del mismo grupoRegistro, cada una con su código, y fusiona el resto", () => {
    // A diferencia del 8, son personas DISTINTAS de una misma patrulla: cada una con su código por
    // área (IGNECU/ITNECU/INECU), sin «(n)», y el resto del operativo fusionado con `rowSpan`.
    const persona = (funcionarioId: number, nombre: string) => ({
      funcionarioId,
      nombre,
      telefono: null,
      esResponsable: false,
      horaInicio: "20:00",
      horaFin: "02:00",
    });
    const comun = {
      grupo: "6-1",
      grupoRegistro: "lote-1",
      esLote: true,
      horario: "20H00 A 02H00",
      zonales: ["DMQ"],
      puntoEncuentro: "AMC Matriz",
      tipoControl: "Alertas ECU 911",
      instituciones: ["AMC"],
      conductor: null,
      placa: null,
      observaciones: [],
      estadoTransporte: "PENDIENTE" as const,
      esNocturno: true,
      esAdicional: false,
      origen: null,
      alertas: [],
    };

    render(
      <TablaMatriz
        secciones={[
          seccion({
            totalOperativos: 3,
            filas: [
              fila({
                ...comun,
                id: 1,
                identificador: "IGNECU-001",
                personal: [persona(1, "BENAVIDES FERNANDO")],
              }),
              fila({
                ...comun,
                id: 2,
                identificador: "ITNECU-001",
                personal: [persona(2, "CAMPAÑA JUAN")],
              }),
              fila({
                ...comun,
                id: 3,
                identificador: "INECU-001",
                personal: [persona(3, "DIAZ ANA")],
              }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    // Cada persona con su propio código, uno por fila; y su nombre, sin «(n)».
    for (const codigo of ["IGNECU-001", "ITNECU-001", "INECU-001"]) {
      expect(screen.getByText(codigo)).toBeInTheDocument();
    }
    for (const nombre of ["BENAVIDES FERNANDO", "CAMPAÑA JUAN", "DIAZ ANA"]) {
      expect(screen.getByText(nombre)).toBeInTheDocument();
    }

    // El resto se fusiona: el punto de encuentro aparece UNA vez, abarcando las tres filas.
    const puntos = screen.getAllByText("AMC Matriz");
    expect(puntos).toHaveLength(1);
    expect(puntos[0].closest("td")?.getAttribute("rowspan")).toBe("3");
  });

  it("el registro del 8 (varias personas con copias) agrupa cada nombre con su «(n)»", () => {
    // Cada inspector con sus copias, todos en el mismo lote: el nombre se fusiona por persona con
    // el total de operativos de esa persona, y su celda abarca sus códigos.
    const persona = (funcionarioId: number, nombre: string) => ({
      funcionarioId,
      nombre,
      telefono: null,
      esResponsable: false,
      horaInicio: "08:00",
      horaFin: "12:30",
    });
    const comun = {
      grupo: "8-1",
      grupoRegistro: "lote-8",
      esLote: true,
      horario: "08H00 A 12H30",
      zonales: ["DMQ"],
      puntoEncuentro: "AMC Matriz",
      tipoControl: "Alertas ECU 911",
      instituciones: ["AMC"],
      conductor: null,
      placa: null,
      observaciones: [],
      estadoTransporte: "PENDIENTE" as const,
      esNocturno: false,
      esAdicional: false,
      origen: null,
      alertas: [],
    };

    render(
      <TablaMatriz
        secciones={[
          seccion({
            totalOperativos: 4,
            filas: [
              fila({ ...comun, id: 1, identificador: "IG-001", personal: [persona(1, "VILLAVICENCIO VACA MIGUEL ANGEL")] }),
              fila({ ...comun, id: 2, identificador: "IG-002", personal: [persona(1, "VILLAVICENCIO VACA MIGUEL ANGEL")] }),
              fila({ ...comun, id: 3, identificador: "IT-001", personal: [persona(2, "ALVARADO")] }),
              fila({ ...comun, id: 4, identificador: "IT-002", personal: [persona(2, "ALVARADO")] }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    // Un nombre por persona con «(2)», cada celda abarcando sus dos códigos, arriba a la izquierda.
    const villa = screen.getByText("VILLAVICENCIO VACA MIGUEL ANGEL (2)");
    const celdaVilla = villa.closest("td");
    expect(celdaVilla?.getAttribute("rowspan")).toBe("2");
    expect(celdaVilla?.className).toContain("align-top");
    expect(celdaVilla?.className).not.toContain("text-center");
    const alv = screen.getByText("ALVARADO (2)");
    expect(alv.closest("td")?.getAttribute("rowspan")).toBe("2");
    // Los cuatro identificadores siguen visibles, uno por fila.
    for (const codigo of ["IG-001", "IG-002", "IT-001", "IT-002"]) {
      expect(screen.getByText(codigo)).toBeInTheDocument();
    }
  });
});

describe("separación entre operativos", () => {
  it("marca el borde superior en la primera fila del operativo, no en las de sus personas internas", () => {
    // `fila()` trae un operativo de dos personas: la primera abre el operativo (lleva el
    // separador `border-t`); la segunda es un renglón interno del mismo y no debe llevarlo.
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    const celdaIdentificador = screen
      .getByText("ICNECU-001-31-JUL-2026")
      .closest("td");
    expect(celdaIdentificador?.className).toContain("border-t");

    // Desde el 2026-11-27 todas las personas van en la misma celda, la del operativo.
    const celdaSegundaPersona = screen.getByText("CAMPAÑA JUAN").closest("td");
    expect(celdaSegundaPersona).toBe(celdaIdentificador?.parentElement?.querySelector("td:nth-child(3)"));
  });

  it("alterna la banda por operativo: el primero en gris, el segundo en blanco", () => {
    render(
      <TablaMatriz
        secciones={[
          seccion({
            totalOperativos: 2,
            filas: [
              fila({ id: 1, identificador: "OCF-001" }),
              fila({
                id: 2,
                identificador: "OCF-002",
                personal: [fila().personal[0]],
              }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    // Primer operativo (índice par): su renglón lleva el gris de banda.
    expect(screen.getByText("OCF-001").closest("tr")?.className).toContain(
      "bg-base-200",
    );
    // Segundo operativo (índice impar): blanco, sin la clase de banda.
    expect(screen.getByText("OCF-002").closest("tr")?.className).not.toContain(
      "bg-base-200",
    );
  });
});

describe("la fila de datos", () => {
  it("distingue al responsable de la patrulla del resto del personal", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    // Desde la agrupación del 27-AGO cada persona tiene su propio renglón, así que ya no
    // hay un texto unido por comas: lo que se comprueba es que la (R) sigue distinguiendo.
    expect(screen.getByText("YUNDA JESSICA (R)")).toBeInTheDocument();
    expect(screen.getByText("CAMPAÑA JUAN")).toBeInTheDocument();
  });

  /*
    HORARIO POR PERSONA CUANDO LOS TURNOS DIFIEREN. 2026-09-08. Es una decisión, no
    maquetado: si el operativo reúne ventanas distintas, el horario baja a la fila de cada
    quien; si todas heredan la del operativo —el caso normal—, se pinta una sola vez.
  */
  it("cuando los turnos difieren, pinta el horario de cada persona", () => {
    render(
      <TablaMatriz
        secciones={[
          seccion({
            filas: [
              fila({
                personal: [
                  {
                    funcionarioId: 1,
                    nombre: "YUNDA JESSICA",
                    telefono: null,
                    esResponsable: true,
                    horaInicio: "07:00",
                    horaFin: "16:00",
                  },
                  {
                    funcionarioId: 2,
                    nombre: "CAMPAÑA JUAN",
                    telefono: null,
                    esResponsable: false,
                    horaInicio: "09:00",
                    horaFin: "18:00",
                  },
                ],
              }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    // En pantalla, en 12 horas (Design System de Ejecución, 2026-11-26).
    expect(screen.getByText("07H00 a 16H00")).toBeInTheDocument();
    expect(screen.getByText("09H00 a 18H00")).toBeInTheDocument();
  });

  it("cuando todas heredan el horario del operativo, se pinta una sola vez", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    // La fixture da a las dos personas la misma ventana efectiva (18:00–23:30): el
    // horario del operativo aparece una vez, no uno por persona.
    expect(screen.getAllByText("18H00 a 23H30")).toHaveLength(1);
  });

  it("el estado de transporte lleva color y palabra", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    const distintivo = screen.getByText("Pendiente");

    expect(distintivo.closest(".badge")).not.toBeNull();
  });

  it("las columnas agrupadas están, en el orden del esquema", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    const encabezados = screen
      .getAllByRole("columnheader")
      .map((celda) => celda.textContent);

    expect(encabezados).toEqual([
      "Identificador",
      "Horario",
      "Personal",
      "Lugar",
      "Tipo de control",
      "Transporte",
      "Aprobación",
      "Observaciones",
    ]);
  });

  it("no hay columna de acciones: emitir órdenes es M-26", () => {
    render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("caso 8 · el desplazamiento vive dentro del contenedor", () => {
  it("la tabla va en el marco con desplazamiento propio (`TableShell`)", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[seccion()]}
        mensajeVacio="Sin datos"
      />,
    );

    // A 375 px las once columnas no caben; lo que no puede pasar es que se desplace la
    // página entera y arrastre la navegación con ella.
    // `app-data-table-shell` es la caja de `TableShell`, con `overflow: auto` (styles/ui/tables.css).
    expect(container.firstElementChild?.className).toContain("app-data-table-shell");
  });
});

describe("el filtro por formulario", () => {
  it("ofrece los nueve más «todos», y avisa de cuántos operativos tiene cada uno", async () => {
    const elegir = vi.fn();

    render(
      <FiltroFormulario
        secciones={[
          seccion({ codigo: "ICNECU", numero: 6, totalOperativos: 1 }),
          seccion({
            codigo: "DMIT",
            numero: 7,
            nombre: "Operativo DMIT",
            totalOperativos: 0,
          }),
        ]}
        seleccionado=""
        onSeleccionar={elegir}
      />,
    );

    const desplegable = screen.getByLabelText("Filtrar por formulario");

    // El vacío también es una opción: su fila de evidencia es lo que hay que revisar.
    expect(
      within(desplegable).getByRole("option", {
        name: "7. Operativo DMIT (0)",
      }),
    ).toBeInTheDocument();

    await userEvent.selectOptions(desplegable, "ICNECU");
    expect(elegir).toHaveBeenCalledWith("ICNECU");
  });
});

/* ═══════════════════════════════════════════════════════════════════════════════
   LA JORNADA QUE SE PROPONE AL ABRIR · 2026-08-21 · RN-01

   El cuadro se elabora la víspera, así que la matriz que la Dirección viene a consolidar
   es la del día siguiente. Hasta esta fecha P-04 abría en HOY, que es la jornada ya
   ejecutada, y P-01 registraba en MAÑANA: dos pantallas del mismo flujo mirando días
   distintos.

   Se afirma sobre la llamada al servidor y no sobre el valor del campo, porque lo que
   importa no es qué dice el selector sino **qué jornada se pide**.
   ═══════════════════════════════════════════════════════════════════════════════ */

describe("P-04 abre en la jornada que se está armando", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(DocumentoService.consultarMatriz).mockRejectedValue(
      new Error("sin jornada"),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("pide la matriz de mañana, no la de hoy", async () => {
    vi.setSystemTime(new Date(2026, 7, 21, 9, 0));

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await vi.waitFor(() =>
      expect(DocumentoService.consultarMatriz).toHaveBeenCalledWith(
        "2026-08-22",
      ),
    );
  });

  /** El fin de mes es donde una aritmética casera se equivocaría. */
  it("la víspera de fin de mes pide el día uno del mes siguiente", async () => {
    vi.setSystemTime(new Date(2026, 7, 31, 22, 30));

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await vi.waitFor(() =>
      expect(DocumentoService.consultarMatriz).toHaveBeenCalledWith(
        "2026-09-01",
      ),
    );
  });

  it("es una propuesta: el selector sigue admitiendo otra fecha", async () => {
    vi.setSystemTime(new Date(2026, 7, 21, 9, 0));

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });
    await vi.waitFor(() =>
      expect(DocumentoService.consultarMatriz).toHaveBeenCalled(),
    );

    const selector = screen.getByLabelText(/Fecha/i);
    fireEvent.change(selector, { target: { value: "2026-08-13" } });

    await vi.waitFor(() =>
      expect(DocumentoService.consultarMatriz).toHaveBeenCalledWith(
        "2026-08-13",
      ),
    );
  });
});

/* ═══════════════════════════════════════════════════════════════════════════════
   REABRIR EL CUADRO · 2026-10-08

   El endpoint existía y ninguna pantalla lo llamaba. Con el cuadro cerrado, quien tiene
   `cuadro:cerrar-reabrir` ve «Reabrir cuadro»; quien no, sigue viendo el botón apagado.
   ═══════════════════════════════════════════════════════════════════════════════ */

describe("P-04 reabre un cuadro cerrado", () => {
  const matrizEn = (estado: "APROBADO" | "CERRADO") => ({
    cabecera: {
      ordenTrabajo: "AMC-2026-10-09",
      fecha: "2026-10-09",
      fechaNatural: "jueves 9 de octubre de 2026",
      nroSemana: 41,
      anioSemana: 2026,
      estado,
      totalOperativos: 3,
      totalAlertas: 0,
      formulariosSinCarga: 0,
      flota: null,
    },
    secciones: [],
  });

  beforeEach(() => {
    permiso.reabrir = true;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("con el cuadro cerrado ofrece «Reabrir cuadro», confirma y lo reabre", async () => {
    vi.mocked(DocumentoService.consultarMatriz)
      .mockResolvedValueOnce(matrizEn("CERRADO"))
      .mockResolvedValueOnce(matrizEn("APROBADO"));
    vi.mocked(CuadroDiarioService.reabrir).mockResolvedValue({
      ordenTrabajo: "AMC-2026-10-09",
    } as Awaited<ReturnType<typeof CuadroDiarioService.reabrir>>);

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(
      await screen.findByRole("button", { name: "Reabrir cuadro" }),
    );
    // La confirmación dice lo que la reapertura NO hace.
    expect(
      screen.getByText(/órdenes de servicio ya emitidas no se anulan/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sí, reabrir" }));

    expect(CuadroDiarioService.reabrir).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
    expect(
      await screen.findByText(/Cuadro AMC-2026-10-09 reabierto/),
    ).toBeInTheDocument();
    // Reabierto, el botón vuelve a ser «Aprobar cuadro».
    expect(
      await screen.findByRole("button", { name: "Aprobar cuadro" }),
    ).toBeInTheDocument();
  });

  it("sin el permiso, el cuadro cerrado no ofrece reabrir y «Aprobar cuadro» va apagado", async () => {
    permiso.reabrir = false;
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(
      matrizEn("CERRADO"),
    );

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    expect(
      await screen.findByRole("button", { name: "Aprobar cuadro" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("button", { name: "Reabrir cuadro" })).toBeNull();
  });

  it("«Exportar Excel» pide el libro con todos los formularios y lo nombra por el cuadro (2026-11-12)", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(
      matrizEn("APROBADO"),
    );
    const libro = new Blob(["xlsx"]);
    vi.mocked(DocumentoService.exportarMatriz).mockResolvedValue(libro);

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(
      await screen.findByRole("button", { name: "Exportar Excel" }),
    );

    expect(DocumentoService.exportarMatriz).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      "xlsx",
      "",
    );
    expect(descargarArchivo).toHaveBeenCalledWith(
      libro,
      "Matriz_Consolidada_AMC-2026-10-09.xlsx",
    );
  });

  it("con un formulario filtrado, el Excel lleva su código", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue({
      ...matrizEn("APROBADO"),
      secciones: [
        seccion({ numero: 2, codigo: "PMO", nombre: "PMO", filas: [fila({ id: 5 })] }),
        seccion({ numero: 6, codigo: "ICNECU", filas: [fila({ id: 6 })] }),
      ],
    });
    vi.mocked(DocumentoService.exportarMatriz).mockResolvedValue(new Blob(["xlsx"]));

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.selectOptions(
      await screen.findByRole("combobox", { name: "Filtrar por formulario" }),
      "PMO",
    );
    await userEvent.click(screen.getByRole("button", { name: "Exportar Excel" }));

    expect(DocumentoService.exportarMatriz).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      "xlsx",
      "PMO",
    );
  });

  it("las alertas logísticas van al panel «Estado de la jornada» con su número, y el chip las cuenta (DS v4)", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue({
      ...matrizEn("APROBADO"),
      cabecera: { ...matrizEn("APROBADO").cabecera, totalAlertas: 2, jornadaAprobada: true },
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    const alerta = await screen.findByText("Operativos con alerta logística");
    expect(alerta.closest("[data-alerta]")).toHaveTextContent("2");
    expect(document.querySelector("[data-chip-pendientes]")).not.toBeNull();
  });

  it("sin la jornada aprobada por todas las áreas, la alerta logística no se lista (la DAF espera)", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue({
      ...matrizEn("APROBADO"),
      cabecera: { ...matrizEn("APROBADO").cabecera, totalAlertas: 2, jornadaAprobada: false },
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await screen.findByRole("region", { name: "Estado de la jornada" });
    expect(screen.queryByText("Operativos con alerta logística")).toBeNull();
  });

  it("con el cuadro sin firmar no ofrece reabrir: ofrece «Aprobar cuadro»", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(
      matrizEn("APROBADO"),
    );

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    expect(
      await screen.findByRole("button", { name: "Aprobar cuadro" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reabrir cuadro" })).toBeNull();
  });

  it("con un departamento con Aprobador sin aprobar, no se firma: aviso, sin clave, «Esperando a …» y botón apagado (2026-11-23)", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("APROBADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(
      resumenAprobacion({ pendientes: 1, enRevision: true }),
    );

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });
    expect(await within(modal).findByText("⟳ En revisión")).toBeInTheDocument();
    expect(within(modal).getByText("0 de 1 aprobados")).toBeInTheDocument();
    expect(within(modal).getByText("Enviado a Navarrete · en revisión · 4 operativos")).toBeInTheDocument();
    expect(modal.querySelector("[data-bloqueo-pendientes]")).toHaveTextContent(
      "No se puede aprobar todavía. DMIP · Unidad de Operativos aún no aprueba su parte.",
    );
    // Sin clave que pedir, «Esperando a …» en el pie: no se puede firmar.
    expect(within(modal).queryByLabelText(/Clave de su firma electrónica/)).toBeNull();
    expect(modal.querySelector("[data-nota-modal]")).toHaveTextContent("Esperando a DMIP · Unidad de Operativos");

    const aprobar = within(modal).getByRole("button", { name: /Aprobar y firmar/ });
    expect(aprobar).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(aprobar);
    expect(CuadroDiarioService.aprobarFirmar).not.toHaveBeenCalled();
  });

  it("listo: «1 de 1 aprobados», foco en la clave, apagado sin clave y Enter envía", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("APROBADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumenAprobacion());
    vi.mocked(CuadroDiarioService.aprobarFirmar).mockResolvedValue(aprobadoFirmado());

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });
    expect(await within(modal).findByText("✓ Aprobado")).toBeInTheDocument();
    expect(within(modal).getByText("1 de 1 aprobados")).toBeInTheDocument();
    expect(within(modal).getByText("Aprobado por Navarrete · 4:13 PM · 4 operativos")).toBeInTheDocument();
    expect(within(modal).getByText("Sin Aprobador · no registró operativos")).toBeInTheDocument();
    const clave = within(modal).getByLabelText(/Clave de su firma electrónica/);
    expect(clave).toHaveAttribute("type", "password");
    expect(clave).toHaveAttribute("autocomplete", "off");
    expect(clave).toHaveFocus();
    // Sin clave, apagado.
    const aprobar = within(modal).getByRole("button", { name: /Aprobar y firmar/ });
    expect(aprobar).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(within(modal).getByRole("button", { name: "Mostrar" }));
    expect(clave).toHaveAttribute("type", "text");
    // Enter envía.
    await userEvent.type(clave, "secreta{Enter}");

    await vi.waitFor(() =>
      expect(CuadroDiarioService.aprobarFirmar).toHaveBeenCalledWith(
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        "secreta",
        null,
      ),
    );
  });

  it("409 al firmar (alguien devolvió mientras tanto): el motivo queda en el modal y se relee el resumen", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("APROBADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumenAprobacion());
    vi.mocked(CuadroDiarioService.aprobarFirmar).mockRejectedValueOnce({
      status: 409,
      originalError: {
        response: {
          data: {
            statusCode: 409,
            codigo: "CIERRE_CON_PENDIENTES",
            mensaje: "No se puede aprobar y firmar el cuadro: un departamento con operativos no está aprobado.",
          },
        },
      },
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });
    const llamadas = vi.mocked(CuadroDiarioService.resumenAprobacion).mock.calls.length;
    await userEvent.type(await within(modal).findByLabelText(/Clave de su firma electrónica/), "secreta{Enter}");

    expect(await within(modal).findByText(/un departamento con operativos no está aprobado/)).toBeInTheDocument();
    expect(within(modal).getByText(/El cuadro no cambió de estado/)).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(vi.mocked(CuadroDiarioService.resumenAprobacion).mock.calls.length).toBeGreaterThan(llamadas),
    );
  });

  it("clave incorrecta: el mensaje de Auth bajo el campo, con borde rojo; el cuadro no cambia", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("APROBADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumenAprobacion());
    vi.mocked(CuadroDiarioService.aprobarFirmar).mockRejectedValueOnce({
      status: 400,
      originalError: {
        response: {
          data: {
            statusCode: 400,
            codigo: "FIRMA_RECHAZADA",
            mensaje: "Contraseña incorrecta",
          },
        },
      },
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });
    await userEvent.type(
      await within(modal).findByLabelText(/Clave de su firma electrónica/),
      "mala",
    );
    await userEvent.click(within(modal).getByRole("button", { name: /Aprobar y firmar/ }));

    expect(await within(modal).findByText(/Contraseña incorrecta/)).toBeInTheDocument();
    expect(modal.querySelector("[data-campo-clave]")).toHaveClass("border-error");
    expect(within(modal).getByLabelText(/Clave de su firma electrónica/)).toHaveAttribute("aria-invalid", "true");
    // Sigue en «Listo para aprobar»: no hay chip de firmado.
    expect(document.querySelector("[data-cuadro-firmado]")).toBeNull();
  });

  it("firmado: chip «Aprobado y firmado · fecha» y «Descargar PDF firmado»", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("CERRADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue({
      ...resumenAprobacion(),
      estadoCuadro: "CERRADO",
      listo: false,
      firma: FIRMA,
    });
    vi.mocked(DocumentoService.exportarMatriz).mockResolvedValue(new Blob(["%PDF"]));

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    expect(
      await screen.findByText("✓ Aprobado y firmado · 14/11/2026 8:05 AM"),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Descargar PDF firmado" }));
    expect(DocumentoService.exportarMatriz).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      "pdf",
      "",
    );
    expect(screen.queryByRole("button", { name: "Aprobar cuadro" })).toBeNull();
  });

  it("un cuadro cerrado antes de la firma se dice «Cerrado (sin firma)»", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(matrizEn("CERRADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue({
      ...resumenAprobacion(),
      estadoCuadro: "CERRADO",
      listo: false,
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    expect(await screen.findByText("Cerrado (sin firma)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar PDF" })).toBeInTheDocument();
  });

  it("la franja dice la aprobación del departamento dueño", () => {
    render(
      <TablaMatriz
        secciones={[
          seccion({
            aprobacion: {
              departamento: "DMIP_OPERATIVOS",
              departamentoNombre: "DMIP · Unidad de Operativos",
              estado: "APROBADO",
              aprobadoPor: "Pablo Osorio",
              aprobadoEn: "2026-11-13T14:40:00.000Z",
              texto: "Aprobado por Pablo Osorio · 09:40",
            },
          }),
        ]}
        mensajeVacio=""
      />,
    );

    expect(screen.getByText(/Aprobado por Pablo Osorio · 09:40/)).toBeInTheDocument();
  });

  it("firmado: el mismo modal dice «AMC-… firmado», la página relee y «Ir a Órdenes de servicio →» lleva a Órdenes", async () => {
    vi.mocked(DocumentoService.consultarMatriz)
      .mockResolvedValueOnce(matrizEn("APROBADO"))
      .mockResolvedValueOnce(matrizEn("CERRADO"));
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumenAprobacion());
    vi.mocked(CuadroDiarioService.aprobarFirmar).mockResolvedValue(aprobadoFirmado());

    render(
      <MemoryRouter initialEntries={["/home/cuadro/matriz"]}>
        <Routes>
          <Route path="/home/cuadro/matriz" element={<MatrizConsolidadaPage />} />
          <Route path="/home/cuadro/ordenes" element={<DestinoOrdenes />} />
        </Routes>
      </MemoryRouter>,
    );

    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    await userEvent.type(await screen.findByLabelText(/Clave de su firma electrónica/), "secreta");
    await userEvent.click(screen.getByRole("button", { name: /Aprobar y firmar/ }));

    const exito = await screen.findByRole("dialog", { name: "AMC-2026-10-09 firmado" });
    expect(exito).toHaveTextContent("Edición bloqueada. Ya puede emitir las órdenes de servicio del día.");
    expect(exito).toHaveTextContent("Firmado por LIDER FRANKLIN DE LA GUERRA PORTUGAL · 14/11/2026 8:05 AM");
    expect(within(exito).getByRole("button", { name: /Descargar PDF firmado/ })).toBeInTheDocument();
    // La página releyó la matriz: el cuadro quedó cerrado (edición bloqueada).
    await vi.waitFor(() => expect(DocumentoService.consultarMatriz).toHaveBeenCalledTimes(2));
    await userEvent.click(within(exito).getByRole("button", { name: "Ir a Órdenes de servicio →" }));

    expect(await screen.findByTestId("destino")).toHaveTextContent(
      /^\/home\/cuadro\/ordenes\?fecha=\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("si el servidor lo rechaza, muestra su mensaje tal cual", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue(
      matrizEn("CERRADO"),
    );
    // Forma en que `httpClient` normaliza el error del servidor.
    vi.mocked(CuadroDiarioService.reabrir).mockRejectedValue({
      status: 409,
      originalError: {
        response: {
          data: {
            statusCode: 409,
            codigo: "CUADRO_CERRADO",
            mensaje: "El cuadro del 2026-10-09 no está cerrado.",
          },
        },
      },
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });

    await userEvent.click(
      await screen.findByRole("button", { name: "Reabrir cuadro" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Sí, reabrir" }));

    // Mensajes estándar (2026-10-16): el error queda en el MISMO modal, con el texto del servidor.
    const error = await screen.findByRole("alertdialog", { name: "No se pudo reabrir el cuadro" });
    expect(error).toHaveTextContent(/no está cerrado/);
  });
});

/*
  OBSERVACIONES COMO NOTAS (2026-10-19, plan «notas-jornada-matriz»): las mismas tarjetas que Mis
  operativos, con la nota «Comparte con X», que lleva a la fila de X dentro de la matriz.
*/
describe("las observaciones de la matriz son notas", () => {
  const COMPARTIDA = {
    id: "compartida-62",
    tipo: "COMPARTIDA" as const,
    texto: "Comparte con OCPMO-001-20-OCT-2026",
    autor: "De La Guerra Portugal Lider Franklin",
    fecha: "2026-10-19T14:00:00.000Z",
    operativoRelacionadoId: 61,
  };
  const ESCRITA = {
    id: "nota-9",
    tipo: "NOTA" as const,
    texto: "Pruebas tecnicas 3",
    autor: "De La Guerra Portugal Lider Franklin",
    fecha: "2026-10-19T13:30:00.000Z",
    operativoRelacionadoId: null,
  };

  it("OCPMO-002 muestra la compartida y su nota; al pulsarla, OCPMO-001 se centra y destella", () => {
    const centrar = vi.fn();
    Element.prototype.scrollIntoView = centrar;
    render(
      <TablaMatriz
        secciones={[
          seccion({
            filas: [
              fila({ id: 61, identificador: "OCPMO-001-20-OCT-2026", observaciones: [], notas: [] }),
              fila({
                id: 62,
                identificador: "OCPMO-002-20-OCT-2026",
                observaciones: ["Pruebas tecnicas 3"],
                notas: [COMPARTIDA, ESCRITA],
              }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(screen.getByText("Pruebas tecnicas 3").closest(".app-nota")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Ir al operativo OCPMO-001-20-OCT-2026/ }));
    expect(document.querySelector('[data-operativo-id="61"]')).toHaveClass("app-fila-destello");
    expect(centrar).toHaveBeenCalledWith(expect.objectContaining({ block: "center" }));
  });

  it("un servidor que solo manda los textos: cada uno es una tarjeta; sin notas, «—»", () => {
    render(
      <TablaMatriz
        secciones={[
          seccion({
            filas: [
              fila({ id: 70, identificador: "A-1", observaciones: ["Una", "Dos"] }),
              fila({ id: 71, identificador: "A-2", observaciones: [] }),
            ],
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );
    // Las dos, completas, cada una en su tarjeta (2026-11-27).
    const popover = screen;
    expect(popover.getByText("Una").closest(".app-nota")).not.toBe(popover.getByText("Dos").closest(".app-nota"));
    expect(screen.getAllByText("—").some((nodo) => nodo.classList.contains("text-app-muted"))).toBe(true);
  });
});

/*
  CÓDIGOS INTERCALADOS (2026-10-26). El servidor puede entregar IG-001 (Caiza), IT-001 (Aguirre),
  IG-002 (Caiza). Las filas de una persona se pintan SEGUIDAS y cada fila suma las columnas de la
  cabecera: sin celdas fuera de la tabla ni huecos.
*/
describe("patrulla con los códigos de una persona intercalados", () => {
  const persona = (funcionarioId: number, nombre: string) => ({
    funcionarioId,
    nombre,
    telefono: null,
    esResponsable: false,
    horaInicio: "08:00",
    horaFin: "12:30",
  });
  const codigo = (id: number, identificador: string, funcionarioId: number, nombre: string) =>
    fila({
      id,
      identificador,
      grupo: "5-1",
      grupoRegistro: "lote-mezclado",
      esLote: true,
      horario: "08H00 A 12H30",
      esNocturno: false,
      personal: [persona(funcionarioId, nombre)],
    });

  const pintar = () =>
    ((secciones: SeccionMatriz[]) =>
      render(<TablaMatriz secciones={secciones} mensajeVacio="Sin datos" />))([
      seccion({
        numero: 8,
        codigo: "IGECU",
        totalOperativos: 3,
        filas: [
          codigo(1, "IG-001", 1, "CAIZA"),
          codigo(2, "IT-001", 2, "AGUIRRE"),
          codigo(3, "IG-002", 1, "CAIZA"),
        ],
      }),
    ]);

  it("A, B, A se pinta como A, A, B, y el nombre dice «(2)» y abarca sus dos filas", () => {
    pintar();

    const orden = screen.getAllByText(/^I[GT]-00\d$/).map((celda) => celda.textContent);
    expect(orden).toEqual(["IG-001", "IG-002", "IT-001"]);
    expect(screen.getByText("CAIZA (2)").closest("td")).toHaveAttribute("rowspan", "2");
    expect(screen.getByText("AGUIRRE").closest("td")).not.toHaveAttribute("rowspan");
  });

  it("cada fila del grupo suma exactamente las columnas de la cabecera", () => {
    const { container } = pintar();
    const tablaHtml = container.querySelector("table") as HTMLTableElement;
    const esperadas = columnasDeCabecera(tablaHtml);

    const delGrupo = ocupacionPorFila(tablaHtml).filter((fila) => /I[GT]-00\d/.test(fila.texto));
    expect(delGrupo).toHaveLength(3);
    for (const fila of delGrupo) expect(fila.columnas).toBe(esperadas);
  });

  it("el identificador va en una línea y Personal arriba a la izquierda", () => {
    pintar();

    expect(screen.getByText("IG-001").closest("td")).toHaveClass("ds-sin-salto", "app-id");
    const personal = screen.getByText("CAIZA (2)").closest("td");
    expect(personal).toHaveClass("align-top");
    expect(personal).not.toHaveClass("text-center");
  });
});

/*
  TODOS TIENEN ID DE REGISTRO (2026-10-27). Lo que agrupa es `esLote`, no el id: dos operativos de
  un formulario de un operativo nunca se funden en un bloque de patrulla, aunque compartan id.
*/
describe("un operativo que no es lote va suelto aunque tenga id de registro", () => {
  it("cada uno en su fila, sin celdas fusionadas", () => {
    const persona = (funcionarioId: number, nombre: string) => ({
      funcionarioId,
      nombre,
      telefono: null,
      esResponsable: false,
      horaInicio: "08:00",
      horaFin: "12:00",
    });
    const { container } = ((secciones: SeccionMatriz[]) =>
      render(<TablaMatriz secciones={secciones} mensajeVacio="Sin datos" />))([
      seccion({
        totalOperativos: 2,
        filas: [
          fila({
            id: 1,
            identificador: "OCF-001",
            grupoRegistro: "mismo-id",
            esLote: false,
            personal: [persona(1, "ABAD VERONICA")],
          }),
          fila({
            id: 2,
            identificador: "OCF-002",
            grupoRegistro: "mismo-id",
            esLote: false,
            personal: [persona(2, "AGUIRRE FLAVIO")],
          }),
        ],
      }),
    ]);

    expect(screen.getByText("OCF-001").closest("tr")).not.toBe(
      screen.getByText("OCF-002").closest("tr"),
    );
    expect(container.querySelectorAll("td[rowspan]")).toHaveLength(0);
  });
});

/*
  REGISTRO POR ZONAS DEL 8, EN DOS NIVELES (2026-10-30). VIZCAINO TRUJILLO atiende La Mariscal
  (la principal, IG-001 a IG-010) y Manuela Sáenz (IG-011 a IG-016). Lo del operativo abarca las 16
  filas; zonal, punto, tipo e instituciones abarcan solo las de su zona.
*/
describe("registro por zonas del formulario 8", () => {
  const vizcaino = {
    funcionarioId: 197,
    nombre: "VIZCAINO TRUJILLO MAYRA ROCIO",
    telefono: "0987471922",
    cargo: "Inspectora General",
    esResponsable: false,
    horaInicio: "08:00",
    horaFin: "13:00",
  };
  const numero = (n: number) => `IG-${String(n).padStart(3, "0")}-31-OCT-2026`;
  const codigo = (n: number, zonal: string, esZonaPrincipal: boolean) =>
    fila({
      id: n,
      identificador: numero(n),
      grupo: "8-1",
      grupoRegistro: "registro-vizcaino",
      esLote: true,
      esZonaPrincipal,
      horario: "08H00 A 13H00",
      esNocturno: false,
      zonales: [zonal],
      puntoEncuentro: `AMC ${zonal.replace("Zonal ", "")}`,
      tipoControl: "CCF / ITCC",
      instituciones: ["AMC"],
      personal: [vizcaino],
    });
  // El servidor puede entregarlas en cualquier orden: Manuela Sáenz llega primero.
  const filas = [
    ...[11, 12, 13, 14, 15, 16].map((n) => codigo(n, "Zonal Manuela Sáenz", false)),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => codigo(n, "Zonal La Mariscal", true)),
  ];
  const pintar = () =>
    render(
      <TablaMatriz
        secciones={[seccion({ numero: 8, totalOperativos: 16, filas })]}
        mensajeVacio="Sin datos"
      />,
    );
  const celdaCon = (texto: string) => screen.getByText(texto).closest("td") as HTMLTableCellElement;

  it("lo del operativo abarca las 16 filas: persona con cargo, (16) y «16 controles · 2 zonas»", () => {
    pintar();

    expect(celdaCon("VIZCAINO TRUJILLO MAYRA ROCIO (16)").rowSpan).toBe(16);
    expect(screen.getByText("Inspectora General")).toBeInTheDocument();
    expect(screen.getByText("16 controles · 2 zonas")).toBeInTheDocument();
    expect(celdaCon("0987471922").rowSpan).toBe(16);
    expect(celdaCon("Prioridad: Zonal La Mariscal").rowSpan).toBe(16);
  });

  it("cada zona es su bloque: La Mariscal (principal) 10 filas y Manuela Sáenz 6, con su rango", () => {
    pintar();

    const mariscal = celdaCon("Zonal La Mariscal");
    expect(mariscal.rowSpan).toBe(10);
    expect(within(mariscal).getByText("IG-001 a IG-010 · 10 controles")).toBeInTheDocument();
    expect(within(mariscal).getByText("Zona principal")).toBeInTheDocument();

    const saenz = celdaCon("Zonal Manuela Sáenz");
    expect(saenz.rowSpan).toBe(6);
    expect(within(saenz).getByText("IG-011 a IG-016 · 6 controles")).toBeInTheDocument();
    expect(within(saenz).queryByText("Zona principal")).toBeNull();
    expect(celdaCon("AMC Manuela Sáenz").rowSpan).toBe(6);
  });

  it("identificadores por fila, la zona principal primero, con su marca Z1 o Z2", () => {
    pintar();

    const identificadores = screen
      .getAllByText(/^IG-0\d\d-31-OCT-2026$/, { exact: false })
      .map((nodo) => nodo.closest("td")?.textContent);
    expect(identificadores).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `Z1${numero(n)}`),
      ...[11, 12, 13, 14, 15, 16].map((n) => `Z2${numero(n)}`),
    ]);
  });

  it("cada fila del bloque suma exactamente las columnas de la cabecera", () => {
    const { container } = pintar();
    const tablaHtml = container.querySelector("table") as HTMLTableElement;
    const esperadas = columnasDeCabecera(tablaHtml);
    const delGrupo = ocupacionPorFila(tablaHtml).filter((f) => /IG-0\d\d/.test(f.texto));
    expect(delGrupo).toHaveLength(16);
    for (const f of delGrupo) expect(f.columnas).toBe(esperadas);
  });

  /*
    UNA SOLA ZONA TAMBIÉN ES UN OPERATIVO (2026-11-06): una celda de zona con el rango sobre sus
    códigos, «(5)» y «5 controles · 1 zona», sin Z1, «Zona principal» ni «Prioridad».
  */
  it("con una sola zona: una celda de zona con su rango, sin Z1, «Zona principal» ni «Prioridad»", () => {
    const { container } = render(
      <TablaMatriz
        secciones={[
          seccion({
            numero: 8,
            totalOperativos: 5,
            filas: [3, 1, 5, 2, 4].map((n) => codigo(n, "Zonal Chocó Andino", true)),
          }),
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    const zona = celdaCon("Zonal Chocó Andino");
    expect(zona.rowSpan).toBe(5);
    expect(within(zona).getByText("IG-001 a IG-005 · 5 controles")).toBeInTheDocument();
    expect(celdaCon("VIZCAINO TRUJILLO MAYRA ROCIO (5)").rowSpan).toBe(5);
    expect(screen.getByText("5 controles · 1 zona")).toBeInTheDocument();
    expect(screen.queryByText("Zona principal")).toBeNull();
    expect(screen.queryByText(/^Prioridad:/)).toBeNull();
    expect(screen.queryByRole("list", { name: "Zonas del registro" })).toBeNull();
    const identificadores = screen
      .getAllByText(/^IG-00\d-31-OCT-2026$/, { exact: false })
      .map((nodo) => nodo.closest("td")?.textContent);
    expect(identificadores).toEqual([1, 2, 3, 4, 5].map(numero));
    const tablaHtml = container.querySelector("table") as HTMLTableElement;
    const delGrupo = ocupacionPorFila(tablaHtml).filter((f) => /IG-0\d\d/.test(f.texto));
    expect(delGrupo).toHaveLength(5);
    for (const f of delGrupo) expect(f.columnas).toBe(columnasDeCabecera(tablaHtml));
  });
});

/*
  APROBACIÓN POR PERSONA EN LOS FORMULARIOS COMPARTIDOS (2026-11-19). La Matriz dice el departamento
  de cada persona, el estado del operativo compartido y la aprobación de cada departamento en la
  franja; la Dirección ve en «Aprobar cuadro» los operativos de aprobación parcial.
*/
describe("aprobación por persona en la Matriz", () => {
  const compartida = () =>
    seccion({
      numero: 4,
      codigo: "OCECU",
      nombre: "PATRULLA ECU DIURNA",
      responsable: "DMIP · Unidad de Operativos + DMIT · Instrucción",
      esPatrulla: false,
      aprobacion: {
        departamento: "DMIP_OPERATIVOS",
        departamentoNombre: "DMIP · Unidad de Operativos",
        estado: "APROBADO",
        aprobadoPor: "Navarrete Jungal",
        aprobadoEn: "2026-11-19T14:21:00.000Z",
        texto: "Aprobado por Navarrete Jungal · 09:21",
      },
      aprobaciones: [
        {
          departamento: "DMIP_OPERATIVOS",
          departamentoNombre: "DMIP · Unidad de Operativos",
          estado: "APROBADO",
          aprobadoPor: "Navarrete Jungal",
          aprobadoEn: "2026-11-19T14:21:00.000Z",
          texto: "Aprobado por Navarrete Jungal · 09:21",
        },
        {
          departamento: "DMIT_INSTRUCTOR",
          departamentoNombre: "DMIT · Instrucción",
          estado: "EN_REVISION",
          aprobadoPor: null,
          aprobadoEn: null,
          texto: "En revisión",
        },
      ],
      filas: [
        fila({
          id: 320,
          identificador: "OCECU-001-20-NOV-2026",
          esNocturno: false,
          personal: [
            {
              funcionarioId: 154,
              nombre: "CAMILA NICOLLE AYALA GALÁRRAGA",
              telefono: null,
              esResponsable: false,
              horaInicio: "08:00",
              horaFin: "16:30",
              asignacionId: 501,
              departamento: "DMIT_INSTRUCTOR",
              departamentoNombre: "DMIT · Instrucción",
              aprobacion: { estado: "PENDIENTE", en: null },
            },
            {
              funcionarioId: 162,
              nombre: "BOLANOS YUNDA JHON JAIRO",
              telefono: null,
              esResponsable: false,
              horaInicio: "08:00",
              horaFin: "16:30",
              asignacionId: 502,
              departamento: "DMIP_OPERATIVOS",
              departamentoNombre: "DMIP · Unidad de Operativos",
              aprobacion: { estado: "APROBADA", en: "2026-11-19T14:21:00.000Z" },
            },
          ],
          aprobacionCompartida: {
            aprobados: 1,
            total: 2,
            estado: "PARCIAL",
            texto: "Aprobación parcial · 1 de 2",
            detalle: [
              {
                departamento: "DMIP_OPERATIVOS",
                nombre: "DMIP · Unidad de Operativos",
                aprobadoEn: "2026-11-19T14:21:00.000Z",
              },
              { departamento: "DMIT_INSTRUCTOR", nombre: "DMIT · Instrucción", aprobadoEn: null },
            ],
          },
        }),
      ],
    });

  it("dice el departamento de cada persona, el estado parcial con su detalle y la franja por departamento", () => {
    render(<TablaMatriz secciones={[compartida()]} mensajeVacio="Sin datos" />);

    const franja = screen.getByLabelText("Aprobación por departamento", { selector: "span" });
    expect(franja).toHaveTextContent("DMIP · Unidad de Operativos");
    expect(within(franja).getByText(/Aprobado por Navarrete Jungal · 09:21/)).toBeInTheDocument();
    expect(within(franja).getByText(/En revisión/)).toBeInTheDocument();

    const etiquetas = document.querySelectorAll("[data-departamento-persona]");
    // La Dirección: solo el departamento corto; el completo, en el tooltip (2026-11-19).
    expect([...etiquetas].map((e) => e.querySelector("[data-chip-atribucion]")?.textContent)).toEqual(
      ["DMIT", "Operativos"],
    );
    expect(screen.getByText("◐ Aprobación parcial · 1 de 2")).toBeInTheDocument();
    expect(screen.getByText(/DMIP · Unidad de Operativos · aprobó 9:21 AM/)).toBeInTheDocument();
    expect(screen.getByText(/DMIT · Instrucción · falta/)).toBeInTheDocument();
  });

  it("con `aprobacionOperativo` (2026-11-19): un solo distintivo, el detalle y «Validación»; «no requiere aprobación»", () => {
    const base = compartida();
    const [filaBase] = base.filas;
    render(
      <TablaMatriz
        secciones={[
          {
            ...base,
            filas: [
              {
                ...filaBase,
                personal: [
                  filaBase.personal[0],
                  {
                    ...filaBase.personal[1],
                    departamentoNombre: "DMIP · Inspecciones Técnicas y Generales",
                    aprobacion: { estado: "NO_REQUIERE", en: null },
                  },
                ],
                aprobacionOperativo: {
                  compartido: true,
                  aprobados: 0,
                  total: 1,
                  estado: "PENDIENTE",
                  texto: "Pendiente de aprobación",
                  detalle: [
                    {
                      departamento: "DMIT_INSTRUCTOR",
                      nombre: "DMIT · Instrucción",
                      estado: "EN_REVISION",
                      aprobadoEn: null,
                    },
                    {
                      departamento: "DMIP_INSPECCIONES",
                      nombre: "DMIP · Inspecciones Técnicas y Generales",
                      estado: "NO_REQUIERE",
                      aprobadoEn: null,
                    },
                  ],
                  faltan: ["DMIT · Instrucción"],
                  noRequieren: ["DMIP · Inspecciones Técnicas y Generales"],
                },
              },
            ],
          },
        ]}
        mensajeVacio="Sin datos"
      />,
    );

    expect(screen.getByRole("columnheader", { name: "Aprobación" })).toBeInTheDocument();
    const celda = document.querySelector("[data-aprobacion-operativo]") as HTMLElement;
    expect(celda.querySelectorAll(".badge")).toHaveLength(1);
    expect(celda).toHaveTextContent("◷ Pendiente de aprobación");
    expect(celda).toHaveTextContent("◷ DMIT · Instrucción · en revisión");
    expect(celda).toHaveTextContent("— DMIP · Inspecciones Técnicas y Generales · no requiere aprobación");
    expect(celda).toHaveTextContent("Validación: pendiente");
    const noRequiere = document.querySelector("[data-departamento-persona='noRequiere']");
    expect(noRequiere?.querySelector("[data-chip-atribucion]")).toHaveTextContent("No requiere aprobación");
    expect(noRequiere).toHaveTextContent("DMIP · Inspecciones Técnicas y Generales no tiene Aprobador");
  });

  it("un formulario no compartido no lleva etiquetas de departamento ni estado compartido", () => {
    render(<TablaMatriz secciones={[seccion()]} mensajeVacio="Sin datos" />);

    expect(document.querySelector("[data-departamento-persona]")).toBeNull();
    expect(document.querySelector("[data-aprobacion-compartida]")).toBeNull();
    expect(screen.queryByLabelText("Aprobación por departamento", { selector: "span" })).toBeNull();
  });

  it("«Aprobar cuadro» advierte los operativos de aprobación parcial", async () => {
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue({
      cabecera: {
        ordenTrabajo: "AMC-2026-11-20",
        fecha: "2026-11-20",
        fechaNatural: "viernes 20 de noviembre de 2026",
        nroSemana: 47,
        anioSemana: 2026,
        estado: "APROBADO",
        totalOperativos: 1,
        totalAlertas: 0,
        formulariosSinCarga: 0,
        flota: null,
      },
      secciones: [],
    } as unknown as Awaited<ReturnType<typeof DocumentoService.consultarMatriz>>);
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue({
      ...resumenAprobacion({ pendientes: 1, enRevision: true }),
      operativosParciales: [
        {
          identificador: "OCECU-001-20-NOV-2026",
          aprobados: 1,
          total: 2,
          texto: "Aprobación parcial · 1 de 2",
          faltan: ["DMIT · Instrucción"],
        },
      ],
    });

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });
    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });

    expect(await within(modal).findByText("Operativos con aprobación parcial")).toBeInTheDocument();
    expect(
      within(modal).getByText(
        "OCECU-001-20-NOV-2026 · Aprobación parcial · 1 de 2 · falta DMIT · Instrucción",
      ),
    ).toBeInTheDocument();
  });

  it("sin operativos parciales no hay advertencia", async () => {
    vi.mocked(CuadroDiarioService.resumenAprobacion).mockResolvedValue(resumenAprobacion());
    vi.mocked(DocumentoService.consultarMatriz).mockResolvedValue({
      cabecera: {
        ordenTrabajo: "AMC-2026-11-20",
        fecha: "2026-11-20",
        fechaNatural: "viernes 20 de noviembre de 2026",
        nroSemana: 47,
        anioSemana: 2026,
        estado: "APROBADO",
        totalOperativos: 1,
        totalAlertas: 0,
        formulariosSinCarga: 0,
        flota: null,
      },
      secciones: [],
    } as unknown as Awaited<ReturnType<typeof DocumentoService.consultarMatriz>>);

    render(<MatrizConsolidadaPage />, { wrapper: MemoryRouter });
    await userEvent.click(await screen.findByRole("button", { name: "Aprobar cuadro" }));
    const modal = await screen.findByRole("dialog", { name: /^Aprobar el cuadro / });
    expect(await within(modal).findByText(/6 formularios sin información/)).toBeInTheDocument();
    expect(within(modal).queryByText("Operativos con aprobación parcial")).toBeNull();
  });
});
