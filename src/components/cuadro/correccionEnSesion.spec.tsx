/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo (P-01)
 * Archivo: correccionEnSesion.spec.tsx
 * Responsabilidad: Que se pueda corregir lo recién registrado sin cambiar de pantalla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-09-01
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL WIREFRAME LO PEDÍA DESDE EL DISEÑO Y NUNCA SE CONSTRUYÓ.
 *
 * `docs/FASE5-diseno-interfaz.md` §4.1 dibuja la fila de esta tabla terminando en
 * `[✎] [🗑]`. Todo lo demás —prototipo, plan, M-22, M-23 y el manual— describe la tabla
 * de P-01 como resultado de solo lectura y sitúa la corrección en P-02. Nadie escribió
 * nunca que P-01 **no** deba corregir: era un hueco, no una decisión, y ni siquiera
 * estaba registrado en `DOCUMENTACION_INCONSISTENCIAS.md` I-06 junto a sus tres análogos.
 *
 * El negocio lo resolvió el 2026-09-01 a favor del wireframe.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * SE SUSTITUYEN DOS HIJOS POR DOBLES, Y CONVIENE DECIR POR QUÉ NO ES HACER TRAMPA.
 * `FormularioOperativo` y `PanelEdicionOperativo` tienen su propia cobertura y conducirlos
 * de verdad —seis campos, selectores dependientes de catálogo y Yup— haría que estas
 * pruebas fallaran por motivos ajenos a lo que fijan. Lo que se prueba aquí es **la
 * pantalla**: qué acciones ofrece la tabla de la sesión, cuándo las apaga y qué hace con
 * la lista después. Los dobles solo disparan las devoluciones de llamada que P-01 pasa.
 *
 * SE PRUEBA LA DECISIÓN, NO EL MAQUETADO (CLAUDE.md §3).
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import CuadroRegistroPage from "../../pages/CuadroRegistroPage.tsx";
import { OperativoService } from "../../services/operativo.service.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";

/** Lo que el formulario de captura entregaría tras rellenarlo. */
const VALORES = {
  formularioCodigo: "OCF",
  horaInicio: "08:00",
  horaFin: "12:00",
  zonalId: 1,
  punto: "1",
  puntoLibre: "",
  tipoControl: "1",
  tipoLibre: "",
  institucionesIds: [] as number[],
  observaciones: "",
};

const AYUDAS = { resetForm: vi.fn() };

vi.mock("../../components/cuadro/FormularioOperativo.tsx", () => ({
  default: ({
    onGuardar,
  }: {
    onGuardar: (valores: unknown, ayudas: unknown) => void;
  }) => (
    <button
      type="button"
      onClick={() => onGuardar(VALORES, AYUDAS)}
    >
      captura-de-prueba
    </button>
  ),
}));

vi.mock("../../components/cuadro/PanelEdicionOperativo.tsx", () => ({
  default: ({
    operativo,
    onGuardar,
  }: {
    operativo: { identificador: string };
    onGuardar: (valores: unknown, ayudas: unknown) => void;
  }) => (
    <button
      type="button"
      onClick={() => onGuardar({ ...VALORES, horaFin: "13:00" }, AYUDAS)}
    >
      guardar-edicion de {operativo.identificador}
    </button>
  ),
}));

vi.mock("../../services/operativo.service.ts", () => ({
  OperativoService: {
    registrar: vi.fn(),
    editar: vi.fn(),
    retirar: vi.fn(),
    consultarDeFormulario: vi.fn(),
    asignarPersonal: vi.fn(),
    retirarPersonal: vi.fn(),
  },
}));
vi.mock("../../services/personal.service.ts", () => ({
  PersonalService: { consultarElegibles: vi.fn().mockResolvedValue([]) },
}));
vi.mock("../../hooks/useUser.ts", () => ({
  useUser: () => ({
    user: { rolCodes: ["DMIP_OPERATIVOS"], rolName: "DMIP Operativos" },
  }),
}));
/*
 * LOS SIMULACROS DEVUELVEN SIEMPRE EL MISMO OBJETO, y no es una manía de estilo: la
 * página tiene efectos que dependen de la IDENTIDAD de `catalogos`. Devolviendo uno nuevo
 * en cada pintado el efecto se vuelve a disparar sin fin, y el proceso de pruebas muere
 * con `ERR_IPC_CHANNEL_CLOSED`, sin decir por qué. Costó encontrarlo una vez.
 */
const CUADRO = {
  cuadro: { fecha: "2026-09-02", estado: "Borrador" },
  cargando: false,
  puedeEscribir: true,
  sinJornada: false,
  recargar: vi.fn(),
};
const CATALOGOS = {
  catalogos: { zonales: [], tiposControl: [], instituciones: [] },
  puntos: [],
  cargandoPuntos: false,
  cargarPuntosDeZonal: vi.fn(),
  limpiarPuntos: vi.fn(),
};
const PERMITIDOS = {
  formularios: [
    {
      codigo: "OCF",
      numero: 1,
      nombre: "Operativos de Control Fijos",
      acceso: "ESCRITURA",
      colorFondo: "#EEEEEE",
      colorAcento: "#000000",
    },
  ],
  cargando: false,
};

vi.mock("../../hooks/useCuadroDiario.ts", () => ({
  useCuadroDiario: () => CUADRO,
}));
vi.mock("../../hooks/useCatalogosFormulario.ts", () => ({
  useCatalogosFormulario: () => CATALOGOS,
}));
vi.mock("../../hooks/useFormulariosPermitidos.ts", () => ({
  useFormulariosPermitidos: () => PERMITIDOS,
}));

const VENTANA = {
  ventana: null,
  puedeEscribir: true,
  mensaje: null,
  horaCierre: null,
  cuentaAtras: null,
};

vi.mock("../../hooks/useVentanaCarga.ts", () => ({
  useVentanaCarga: () => VENTANA,
}));

const operativo = (parcial: Partial<Operativo> = {}): Operativo =>
  ({
    id: 7,
    identificador: "OCF-001-02-SEP-2026",
    version: 1,
    horaInicio: "08:00",
    horaFin: "12:00",
    esAdicional: false,
    creadoPorRol: "DMIP_OPERATIVOS",
    personal: [],
    zonales: [{ id: 1, nombre: "EUGENIO ESPEJO" }],
    puntoEncuentro: { id: 1, nombre: "AMC Matriz" },
    puntoLibre: null,
    tipoControl: { id: 1, nombre: "Control fijo" },
    instituciones: [],
    conductor: null,
    vehiculo: null,
    estadoTransporte: "PENDIENTE",
    observaciones: null,
    alertas: [],
    formulario: {
      codigo: "OCF",
      numero: 1,
      nombre: "Operativos de Control Fijos",
      admiteAdicionales: false,
      politicaVehiculo: "CONDICIONAL",
    },
    ...parcial,
  }) as unknown as Operativo;

/** Elige el formulario y dispara una captura: es lo que llena la tabla de la sesión. */
const registrarUno = async (devuelve: Operativo = operativo()) => {
  vi.mocked(OperativoService.registrar).mockResolvedValue(devuelve);

  render(
    <MemoryRouter>
      <CuadroRegistroPage />
    </MemoryRouter>,
  );

  await userEvent.click(
    screen.getByRole("button", { name: /Operativos de Control Fijos/ }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "captura-de-prueba" }),
  );

  await waitFor(() =>
    expect(screen.getByText(devuelve.identificador)).toBeInTheDocument(),
  );
};

/** El modal de éxito tapa la tabla tras cada operación; se cierra para seguir. */
const cerrarExito = async () => {
  const cerrar = screen.queryByRole("button", { name: /Aceptar|Cerrar|Entendido/ });
  if (cerrar) await userEvent.click(cerrar);
};

beforeEach(() => {
  VENTANA.puedeEscribir = true;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("P-01 · corregir lo que se acaba de registrar", () => {
  it("cada fila de la sesión ofrece editar y eliminar", async () => {
    await registrarUno();
    await cerrarExito();

    const fila = screen.getByText("OCF-001-02-SEP-2026").closest("tr");

    expect(
      within(fila as HTMLElement).getByRole("button", { name: "Editar" }),
    ).toBeEnabled();
    expect(
      within(fila as HTMLElement).getByRole("button", { name: "Eliminar" }),
    ).toBeEnabled();
  });

  /**
   * RF-016 y RF-017: editar y retirar solo mientras la ventana siga abierta. La pantalla
   * no lo descubre al guardar —eso es lo que devuelve a la gente al WhatsApp—: lo dice
   * antes, y dice por qué.
   */
  it("con la ventana cerrada llegan apagados y explican el motivo", async () => {
    await registrarUno();
    await cerrarExito();

    VENTANA.puedeEscribir = false;
    // Se vuelve a pintar con la ventana cerrada: el estado de la sesión no se pierde.
    await userEvent.click(
      screen.getByRole("button", { name: "captura-de-prueba" }),
    );

    await waitFor(() => {
      const editar = screen.getAllByRole("button", { name: "Editar" })[0];
      expect(editar).toBeDisabled();
      expect(editar).toHaveAttribute(
        "title",
        expect.stringContaining("ventana de carga"),
      );
    });
  });

  /**
   * CU-03, paso 2: «el sistema solicita confirmación indicando identificador, punto,
   * horario y formulario». No pregunta en abstracto.
   */
  it("la confirmación de la baja nombra el operativo", async () => {
    await registrarUno();
    await cerrarExito();

    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));

    // Se acota al diálogo: el identificador también está en la fila de la tabla, y
    // encontrarlo ahí no probaría que la confirmación lo nombre.
    const dialogo = within(screen.getByRole("dialog"));

    expect(dialogo.getByText(/OCF-001-02-SEP-2026/)).toBeInTheDocument();
    expect(dialogo.getByText(/AMC Matriz/)).toBeInTheDocument();
  });

  it("al confirmar, retira con su versión y la fila desaparece de la sesión", async () => {
    vi.mocked(OperativoService.retirar).mockResolvedValue({
      id: 7,
      identificador: "OCF-001-02-SEP-2026",
      retirado: true,
      eliminado: true,
      ordenesEmitidas: 0,
    } as Awaited<ReturnType<typeof OperativoService.retirar>>);

    await registrarUno();
    await cerrarExito();

    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    await userEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));

    await waitFor(() =>
      expect(OperativoService.retirar).toHaveBeenCalledWith(7, 1),
    );

    await waitFor(() =>
      expect(screen.queryByText("OCF-001-02-SEP-2026")).toBeNull(),
    );
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * ES LA QUE DISCRIMINA: LA FILA SE EMPALMA CON LA RESPUESTA, NO SE DEJA VIEJA.
   *
   * `registrados` es memoria de la sesión, no una consulta. Si tras editar se conservara
   * la fila anterior, en pantalla no se notaría nada —el identificador no cambia— pero la
   * `version` quedaría caduca y **el segundo guardado recibiría un 409**. Se comprueba
   * pidiendo dos ediciones seguidas: la segunda tiene que mandar la versión nueva.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("tras editar, la siguiente edición usa la versión nueva", async () => {
    vi.mocked(OperativoService.editar).mockResolvedValue(
      operativo({ version: 2, horaFin: "13:00" }),
    );

    await registrarUno();
    await cerrarExito();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await userEvent.click(
      screen.getByRole("button", { name: /guardar-edicion/ }),
    );

    await waitFor(() =>
      expect(OperativoService.editar).toHaveBeenCalledWith(
        7,
        expect.objectContaining({ version: 1 }),
      ),
    );

    await cerrarExito();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await userEvent.click(
      screen.getByRole("button", { name: /guardar-edicion/ }),
    );

    await waitFor(() =>
      expect(OperativoService.editar).toHaveBeenLastCalledWith(
        7,
        expect.objectContaining({ version: 2 }),
      ),
    );
  });

  /**
   * «LO CAPTURADO NUNCA SE PIERDE», dice la cabecera de esta pantalla. Abrir el panel de
   * corrección **no desmonta el formulario de captura**: quien tuviera media captura
   * escrita la conservaría. Es la razón de que el panel no sea un modal a pantalla
   * completa ni sustituya al formulario, y de que P-01 no imite aquí al modo aporte.
   */
  it("abrir la corrección no se lleva por delante la captura en curso", async () => {
    await registrarUno();
    await cerrarExito();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(
      screen.getByRole("button", { name: "captura-de-prueba" }),
    ).toBeInTheDocument();
  });
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL ENLACE LLEVA EL PREFIJO `/home`, Y SE AFIRMA AQUÍ POR ALGO.
   *
   * Todas las rutas privadas cuelgan de `/home`. Un enlace absoluto sin ese prefijo
   * compila, se pinta y **lleva a una pantalla en blanco**: ya ocurrió con el aviso de
   * personal pendiente, y costó tres diagnósticos porque la prueba de entonces declaraba
   * sus propias rutas en un `MemoryRouter` y verificaba su universo, no el de la
   * aplicación.
   *
   * Por eso esto no comprueba que la navegación funcione —eso sería volver a probar el
   * universo del `MemoryRouter`— sino que el destino escrito **es el que la aplicación
   * declara** en `routes.tsx`.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("ofrece la visión general del día, con el prefijo de las rutas privadas", async () => {
    await registrarUno();
    await cerrarExito();

    expect(
      screen.getByRole("link", { name: "Ver la Jornada del Día" }),
    ).toHaveAttribute("href", "/home/cuadro/jornada");
  });
});

