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
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REESCRITA EL 2026-09-01 POR LA TARDE, AL UNIFICAR LOS DOS FORMULARIOS.
 *
 * Hasta esa mañana «Editar» abría `PanelEdicionOperativo` debajo de la tabla, y estas
 * pruebas afirmaban contra su doble. Ahora la corrección ocurre **en el formulario de
 * captura**, así que lo que hay que fijar cambió de sitio: ya no es «se abrió el panel»
 * sino «el formulario cargó el operativo», «no hay un segundo formulario en pantalla» y
 * —lo que más importa— «el borrador de la captura volvió».
 *
 * EL DOBLE HACE DE FORMIK, y por eso publica `refFormik`. Es lo único del componente real
 * que la página necesita para guardar el borrador: sin ello estas pruebas comprobarían
 * que se restaura un objeto vacío, que es exactamente el fallo que deben detectar.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MutableRefObject, Ref } from "react";
import type { FormikProps } from "formik";

import CuadroRegistroPage from "../../pages/CuadroRegistroPage.tsx";
import { OperativoService } from "../../services/operativo.service.ts";
import type { Operativo } from "../../interfaces/Operativo.ts";
import type { ValoresOperativo } from "../../utils/valoresOperativo.util.ts";

/** Lo que el formulario de captura entregaría tras rellenarlo. */
const VALORES: ValoresOperativo = {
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

/**
 * Lo que en cada momento hay «tecleado» en el formulario.
 *
 * ES EL MISMO OBJETO SIEMPRE, y se muta: la referencia que publica el doble apunta a él,
 * igual que `innerRef` apunta al estado vivo de Formik. Reemplazarlo por uno nuevo dejaría
 * a la página leyendo el anterior, que es justo lo que no ocurre con el componente real.
 */
const TECLEADO: ValoresOperativo = { ...VALORES };

const AYUDAS = { resetForm: vi.fn() };

vi.mock("../../components/cuadro/FormularioOperativo.tsx", () => ({
  default: ({
    valoresIniciales,
    textoAccion = "Registrar operativo",
    onCancelar,
    onGuardar,
    refFormik,
  }: {
    valoresIniciales?: ValoresOperativo;
    textoAccion?: string;
    onCancelar?: () => void;
    onGuardar: (valores: unknown, ayudas: unknown) => void;
    refFormik?: Ref<FormikProps<ValoresOperativo>>;
  }) => {
    if (refFormik && typeof refFormik === "object") {
      (
        refFormik as MutableRefObject<FormikProps<ValoresOperativo> | null>
      ).current = {
        values: TECLEADO,
      } as FormikProps<ValoresOperativo>;
    }

    return (
      <div>
        {/*
          QUÉ LLEVA CARGADO EL FORMULARIO, en palabras, para poder afirmar de dónde salen
          sus valores: del operativo que se corrige, del borrador que se apartó, o de
          ninguno de los dos.
        */}
        <p>
          {valoresIniciales
            ? `cargado con: ${valoresIniciales.observaciones || "(sin observaciones)"}`
            : "cargado con: (formulario en blanco)"}
        </p>
        <button
          type="button"
          onClick={() => onGuardar({ ...VALORES, horaFin: "13:00" }, AYUDAS)}
        >
          {textoAccion}
        </button>
        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
          >
            Cancelar
          </button>
        )}
      </div>
    );
  },
}));

vi.mock("../../components/cuadro/PanelEdicionOperativo.tsx", () => ({
  default: ({ operativo }: { operativo: { identificador: string } }) => (
    <p>panel de aporte para {operativo.identificador}</p>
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
    screen.getByRole("button", { name: "Registrar operativo" }),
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
  Object.assign(TECLEADO, VALORES);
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
      screen.getByRole("button", { name: "Registrar operativo" }),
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
      screen.getByRole("button", { name: "Guardar cambios" }),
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
      screen.getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(OperativoService.editar).toHaveBeenLastCalledWith(
        7,
        expect.objectContaining({ version: 2 }),
      ),
    );
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * SE CORRIGE EN EL MISMO FORMULARIO, Y NO SE ABRE UN SEGUNDO. 2026-09-01, tarde.
   *
   * Las dos mitades importan. Que el formulario cargue el operativo es lo que se pidió;
   * que **no** aparezca un segundo formulario es lo que hace que se haya pedido, porque
   * el defecto era tener que desplazarse hasta el final de la página para corregir una
   * hora. Comprobar solo la primera dejaría pasar una pantalla con los dos.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("editar carga el operativo en el formulario de captura, sin abrir un segundo", async () => {
    await registrarUno(operativo({ observaciones: "lo ya registrado" }));
    await cerrarExito();

    expect(
      screen.getByText("cargado con: (formulario en blanco)"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(
      screen.getByText("cargado con: lo ya registrado"),
    ).toBeInTheDocument();
    // Un solo formulario en pantalla: el de captura, ahora en modo corrección.
    expect(screen.getAllByText(/^cargado con: /)).toHaveLength(1);
    expect(screen.queryByText(/panel de aporte/)).toBeNull();
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * «LO CAPTURADO NUNCA SE PIERDE», Y AHORA CUESTA MÁS CUMPLIRLO.
   *
   * Es la promesa de la cabecera de P-01. Mientras registrar y corregir tenían cada uno
   * su formulario se cumplía sola: el de captura seguía montado. Con un solo formulario,
   * los valores del operativo caen **sobre los mismos campos**, así que sin el borrador
   * pulsar «Editar» borraría media captura sin avisar.
   *
   * SE COMPRUEBAN LOS DOS CAMINOS DE SALIDA. Cancelar y guardar salen del modo por sitios
   * distintos del código, y el segundo pasa además por la respuesta del servidor: una
   * sola de las dos pruebas dejaría el otro camino sin fijar.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("al cancelar la corrección, vuelve lo que se estaba capturando", async () => {
    await registrarUno(operativo({ observaciones: "lo ya registrado" }));
    await cerrarExito();

    TECLEADO.observaciones = "media captura sin enviar";

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(
      screen.getByText("cargado con: lo ya registrado"),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.getByText("cargado con: media captura sin enviar"),
    ).toBeInTheDocument();
  });

  it("al guardar la corrección, vuelve lo que se estaba capturando", async () => {
    vi.mocked(OperativoService.editar).mockResolvedValue(
      operativo({ version: 2, horaFin: "13:00" }),
    );

    await registrarUno(operativo({ observaciones: "lo ya registrado" }));
    await cerrarExito();

    TECLEADO.observaciones = "media captura sin enviar";

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(
        screen.getByText("cargado con: media captura sin enviar"),
      ).toBeInTheDocument(),
    );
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

