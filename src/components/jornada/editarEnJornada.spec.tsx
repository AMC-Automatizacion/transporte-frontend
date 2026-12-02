/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del día (P-13)
 * Archivo: editarEnJornada.spec.tsx
 * Responsabilidad: Fijar que «Editar operativo» se abre y se guarda sin salir de la Jornada del Día.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-16
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * QUÉ SE PRUEBA. Hasta el 2026-11-16 el ✎ navegaba a Mis operativos con `?editar=<id>`. Ahora el
 * cajón (`EditarOperativoDrawer`) se monta en la Jornada:
 *   · el ✎ lo abre aquí, con `?editar=<id>` en la URL; guardar lo cierra, relee la jornada, pinta el
 *     valor nuevo y resalta la fila (`app-fila-editada`), y el filtro y la fecha se conservan;
 *   · un enlace con `?editar=<id>` abre el cajón al cargar;
 *   · donde no se edita (otro departamento, ventana cerrada) el ✎ va apagado con su motivo y el
 *     enlace abre el cajón en lectura, con el aviso y «Guardar cambios» apagado.
 * Lo que se bloquea por la aprobación (en revisión, aprobada) lo fija `aprobacionJornada.spec.tsx`.
 *
 * SE MOCKEA `FormOperativo`, como en `edicionCajonP02.spec.tsx`: es la hoja de Formik y tiene su
 * propia cobertura. El cajón y la página van reales.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import JornadaDiaPage from "../../pages/JornadaDiaPage.tsx";
import type { FilaJornada, Jornada, SeccionJornada } from "../../interfaces/Jornada.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";
import { JornadaService } from "../../services/jornada.service.ts";
import { OperativoService } from "../../services/operativo.service.ts";
import { PersonalService } from "../../services/personal.service.ts";
import { toast } from "../../utils/mensaje.ts";

const ventana = vi.hoisted(() => ({ puedeEscribir: true }));

vi.mock("../cuadro/FormOperativo.tsx", async () => {
  const { useEffect } = await import("react");
  type Estado = { faltantes: string[]; hayCambios: boolean; zonalesIds: number[] };
  return {
    default: ({
      idForm,
      onGuardar,
      onEstadoEnvio,
    }: {
      idForm?: string;
      onGuardar: (valores: unknown, ayudas: unknown) => void;
      onEstadoEnvio?: (estado: Estado) => void;
    }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useEffect(() => {
        onEstadoEnvio?.({ faltantes: [], hayCambios: false, zonalesIds: [1] });
      }, [onEstadoEnvio]);
      return (
        <form
          id={idForm}
          onSubmit={(evento) => {
            evento.preventDefault();
            onGuardar(
              {
                formularioCodigo: "PMO",
                horaInicio: "09:00",
                horaFin: "18:00",
                zonalesIds: [1],
                punto: "5",
                puntoLibre: "",
                puntoNuevo: null,
                tipoControl: "30",
                tiposControlIds: [],
                tipoLibre: "",
                institucionesIds: [],
                observaciones: [],
              },
              { resetForm: vi.fn() },
            );
          }}
        >
          <p>formulario simulado</p>
          <button
            type="button"
            onClick={() => onEstadoEnvio?.({ faltantes: [], hayCambios: true, zonalesIds: [1] })}
          >
            ensuciar formulario
          </button>
        </form>
      );
    },
  };
});

vi.mock("../../services/jornada.service.ts", () => ({
  JornadaService: { consultarJornada: vi.fn(), exportarJornada: vi.fn() },
}));
vi.mock("../../services/operativo.service.ts", () => ({
  OperativoService: { obtener: vi.fn(), editar: vi.fn(), consultar: vi.fn() },
}));
vi.mock("../../services/personal.service.ts", () => ({
  PersonalService: { consultarElegibles: vi.fn() },
}));
vi.mock("../../hooks/useUser.ts", () => ({
  useUser: () => ({
    user: {
      rolName: "DMIP Operativos",
      displayName: "DMIP Operativos",
      rolCodes: ["DMIP_OPERATIVOS"],
      apruebaDepartamentos: [],
      permisos: [],
    },
  }),
}));
// RN-56 por jornada (2026-12-01): el registro de la fecha que se mira, abierto o cerrado.
vi.mock("../../hooks/useVentanaJornada.ts", async () => {
  const { usoDeJornadaDePrueba } = await import("../../pruebas/jornadaDePrueba.ts");
  return {
    useVentanaJornada: (fecha: string) => usoDeJornadaDePrueba(fecha, ventana.puedeEscribir),
  };
});
vi.mock("../../hooks/useCatalogosFormulario.ts", () => ({
  useCatalogosFormulario: () => ({
    catalogos: null,
    cargando: false,
    error: null,
    recargar: vi.fn(),
    puntos: [],
    cargandoPuntos: false,
    errorPuntos: null,
    cargarPuntosDeZonal: vi.fn(),
    cargarPuntosDeZonales: vi.fn(),
    limpiarPuntos: vi.fn(),
  }),
}));

const IDENTIFICADOR = "OCPMO-004-31-JUL-2026";

const fila = (parcial: Partial<FilaJornada> = {}): FilaJornada => ({
  id: 1,
  identificador: IDENTIFICADOR,
  grupoRegistro: "registro-1",
  esLote: false,
  esAdicional: false,
  origen: null,
  horario: "09H00 A 18H00",
  personal: [],
  zonales: ["La Delicia"],
  puntoEncuentro: "AMC Matriz",
  tipoControl: "CONTROL DE VENTAS",
  instituciones: [],
  conductor: null,
  placa: null,
  observaciones: [],
  estadoTransporte: "PENDIENTE",
  esNocturno: false,
  areasPendientesDelRol: [],
  composicionPorInformar: [],
  alertas: [],
  ...parcial,
});

const seccion = (parcial: Partial<SeccionJornada>): SeccionJornada => ({
  numero: 2,
  codigo: "PMO",
  nombre: "PLANIFICACIÓN Y MONITOREO",
  colorFondo: "#2e7d32",
  colorAcento: "#000000",
  colorNombre: "verde",
  responsable: "DMIP · Unidad de Operativos",
  acceso: "ESCRITURA",
  puedeEditarPersonal: false,
  totalOperativos: 1,
  filas: [fila()],
  evidencia: null,
  ...parcial,
});

/** La propia (PMO, ESCRITURA) y una ajena (DAF, solo lectura). */
const jornada = (punto = "AMC Matriz"): Jornada => ({
  cabecera: {
    ordenTrabajo: "AMC-2026-07-31",
    fecha: "2026-07-31",
    fechaNatural: "viernes 31 de julio de 2026",
    nroSemana: 31,
    anioSemana: 2026,
    estado: "BORRADOR",
    totalOperativos: 2,
    totalAlertas: 0,
    formulariosSinCarga: 0,
  },
  secciones: [
    seccion({ filas: [fila({ puntoEncuentro: punto })] }),
    seccion({
      numero: 4,
      codigo: "DAF",
      nombre: "LOGÍSTICA",
      acceso: "LECTURA",
      filas: [fila({ id: 2, identificador: "OCDAF-001-31-JUL-2026", grupoRegistro: "registro-2" })],
    }),
  ],
  aprobacion: null,
});

const operativo = (parcial: Partial<Operativo> = {}): Operativo => ({
  id: 1,
  identificador: IDENTIFICADOR,
  grupoRegistro: "registro-1",
  esLote: false,
  secuencial: 4,
  cuadroFecha: "2026-07-31",
  esAdicional: false,
  origen: null,
  adicionales: 0,
  formulario: {
    codigo: "PMO",
    nombre: "PLANIFICACIÓN Y MONITOREO",
    numero: 2,
    colorFondo: "#2e7d32",
    colorAcento: "#000000",
    colorNombre: "verde",
    esPatrulla: false,
    condicionanteNoct: false,
    politicaVehiculo: "CONDICIONAL",
    admiteAdicionales: true,
    rolDueno: "DMIP_OPERATIVOS",
    roles: [{ rol: "DMIP_OPERATIVOS", acceso: "ESCRITURA" }],
  },
  horaInicio: "09:00",
  horaFin: "18:00",
  horario: "09H00 A 18H00",
  duracionHoras: 9,
  esNocturno: false,
  cruzaMedianoche: false,
  zonales: [{ id: 1, codigo: "Z1", nombre: "La Delicia" }],
  puntoEncuentro: { id: 4, nombre: "AMC Matriz", zonalNombre: "La Delicia" },
  puntoLibre: null,
  tipoControl: { id: 30, nombre: "CONTROL DE VENTAS" },
  tipoLibre: null,
  instituciones: [],
  personal: [],
  composicion: { esPatrulla: false, completa: true, areasPendientes: [] },
  estadoTransporte: "PENDIENTE",
  alertaActiva: false,
  alertas: [],
  observaciones: [],
  creadoPorRol: "DMIP_OPERATIVOS",
  creadoPor: 1,
  modificadoPorRol: "DMIP_OPERATIVOS",
  modificadoPor: 1,
  version: 1,
  creadoEn: "2026-07-31T12:00:00.000Z",
  ...parcial,
});

/** Dónde está el navegador: la prueba lee la URL que deja la pantalla. */
const Ubicacion = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="ubicacion">{`${pathname}${search}`}</output>;
};
const ubicacion = () => screen.getByTestId("ubicacion").textContent ?? "";

const montar = async (consulta = "?fecha=2026-07-31") => {
  render(
    <MemoryRouter initialEntries={[`/home/cuadro/jornada${consulta}`]}>
      <Routes>
        <Route
          path="/home/cuadro/jornada"
          element={
            <>
              <JornadaDiaPage />
              <Ubicacion />
            </>
          }
        />
        <Route path="*" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findAllByText(IDENTIFICADOR);
};

const botonEditar = (identificador = IDENTIFICADOR) =>
  screen.getByRole("button", { name: `Editar operativo ${identificador}` });

beforeEach(() => {
  ventana.puedeEscribir = true;
  vi.mocked(JornadaService.consultarJornada).mockResolvedValue(jornada());
  vi.mocked(OperativoService.obtener).mockResolvedValue(operativo());
  vi.mocked(PersonalService.consultarElegibles).mockResolvedValue([]);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("Jornada del Día · editar operativo sin salir de la pantalla", () => {
  it("✎ abre el cajón aquí; guardar relee la jornada, resalta la fila y conserva filtro y fecha", async () => {
    const exito = vi.spyOn(toast, "exito");
    vi.mocked(OperativoService.editar).mockResolvedValue(
      operativo({ puntoEncuentro: { id: 5, nombre: "PMO Norte", zonalNombre: "La Delicia" } }),
    );
    await montar();

    // Un filtro activo antes de editar: debe seguir igual al volver.
    fireEvent.change(screen.getByLabelText("Filtrar por formulario"), {
      target: { value: "PMO" },
    });
    fireEvent.click(botonEditar());

    const dialogo = await screen.findByRole("dialog", { name: "Editar operativo" });
    expect(within(dialogo).getByText(IDENTIFICADOR)).toBeInTheDocument();
    expect(ubicacion()).toBe("/home/cuadro/jornada?fecha=2026-07-31&editar=1");
    expect(OperativoService.obtener).toHaveBeenCalledWith(1);

    // La jornada releída trae el valor nuevo.
    vi.mocked(JornadaService.consultarJornada).mockResolvedValue(jornada("PMO Norte"));
    fireEvent.click(within(dialogo).getByRole("button", { name: "ensuciar formulario" }));
    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Editar operativo" })).not.toBeInTheDocument(),
    );
    expect(OperativoService.editar).toHaveBeenCalledTimes(1);
    expect(exito).toHaveBeenCalledWith(`Operativo ${IDENTIFICADOR} actualizado`, expect.anything());
    expect(await screen.findByText("PMO Norte")).toBeInTheDocument();
    expect(JornadaService.consultarJornada).toHaveBeenCalledTimes(2);
    expect(JornadaService.consultarJornada).toHaveBeenLastCalledWith("2026-07-31", "");

    // Sigue en la Jornada, sin `editar`, con la misma fecha y el mismo filtro.
    expect(ubicacion()).toBe("/home/cuadro/jornada?fecha=2026-07-31");
    // La fecha la dice la franja (2026-12-01): «Viernes 31 de julio de 2026».
    expect(document.querySelector("[data-fecha-jornada]")).toHaveTextContent("31 de julio de 2026");
    expect(screen.getByLabelText("Filtrar por formulario")).toHaveValue("PMO");
    expect(screen.queryByText("OCDAF-001-31-JUL-2026")).not.toBeInTheDocument();

    // La fila editada se resalta y deja de estarlo a los 2 s.
    const filaEditada = document.querySelector('[data-operativo-id="1"]');
    expect(filaEditada).toHaveClass("app-fila-editada");
    await waitFor(() => expect(filaEditada).not.toHaveClass("app-fila-editada"), {
      timeout: 3000,
    });
  });

  it("cerrar el cajón quita `editar` de la URL y no relee la jornada", async () => {
    await montar();
    fireEvent.click(botonEditar());
    const dialogo = await screen.findByRole("dialog", { name: "Editar operativo" });

    // Sin cambios, «Cancelar» cierra sin preguntar.
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Editar operativo" })).not.toBeInTheDocument(),
    );
    expect(ubicacion()).toBe("/home/cuadro/jornada?fecha=2026-07-31");
    expect(JornadaService.consultarJornada).toHaveBeenCalledTimes(1);
  });

  it("un enlace con ?editar=<id> abre el cajón al cargar", async () => {
    await montar("?fecha=2026-07-31&editar=1");

    const dialogo = await screen.findByRole("dialog", { name: "Editar operativo" });
    expect(within(dialogo).getByText(IDENTIFICADOR)).toBeInTheDocument();
    // Editable: «Guardar cambios» solo espera un cambio, no está bloqueado.
    fireEvent.click(within(dialogo).getByRole("button", { name: "ensuciar formulario" }));
    expect(within(dialogo).getByRole("button", { name: "Guardar cambios" })).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("en un formulario de otro departamento el ✎ va apagado con el motivo", async () => {
    await montar();

    const ajeno = botonEditar("OCDAF-001-31-JUL-2026");
    expect(ajeno).toHaveAttribute("aria-disabled", "true");
    expect(ajeno).toHaveAccessibleDescription(
      "Solo el departamento dueño del formulario edita el operativo",
    );
    fireEvent.click(ajeno);
    expect(screen.queryByRole("dialog", { name: "Editar operativo" })).not.toBeInTheDocument();
    expect(botonEditar()).not.toHaveAttribute("aria-disabled");
  });

  it("con el registro de la jornada cerrado el ✎ va apagado, y el enlace abre el cajón en lectura", async () => {
    ventana.puedeEscribir = false;
    await montar("?fecha=2026-07-31&editar=1");

    expect(botonEditar()).toHaveAttribute("aria-disabled", "true");
    expect(botonEditar()).toHaveAccessibleDescription("El registro de esta jornada ya cerró");

    const dialogo = await screen.findByRole("dialog", { name: "Editar operativo" });
    expect(
      within(dialogo).getByText(
        "El registro de esta jornada ya cerró. Puede consultar el operativo, pero no guardar cambios.",
      ),
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Guardar cambios" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("el enlace a un operativo de otro departamento abre en lectura", async () => {
    vi.mocked(OperativoService.obtener).mockResolvedValue(
      operativo({ id: 2, identificador: "OCDAF-001-31-JUL-2026", creadoPorRol: "DAF" }),
    );
    await montar("?fecha=2026-07-31&editar=2");

    const dialogo = await screen.findByRole("dialog", { name: "Editar operativo" });
    expect(
      within(dialogo).getByText(
        "Solo el departamento dueño del formulario edita el operativo. Puede consultar el operativo, pero no guardar cambios.",
      ),
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Guardar cambios" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
