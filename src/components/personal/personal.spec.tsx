/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: personal.spec.tsx
 * Responsabilidad: Verificar los casos del plan que son de interfaz, y el filtrado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-06
 *
 * LOS CASOS 3 Y 4 SON LA MISMA REGLA VISTA DOS VECES: ninguna información depende solo
 * del color. Una fila atenuada y un distintivo naranja son indistinguibles de lo normal
 * para quien no percibe bien el contraste, y en un maestro de personal confundir activo
 * con inactivo significa convocar a alguien que ya no trabaja aquí.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ModalDirectorioAuth from "./ModalDirectorioAuth.tsx";
import { PARA_FICHA } from "./propositoDirectorio.ts";
import ModalFuncionario from "./ModalFuncionario.tsx";
import TablaPersonal from "./TablaPersonal.tsx";
import {
  partirNombre,
  type FilaDirectorio,
} from "../../interfaces/DirectorioAuth.ts";
import type { AreaPersonal } from "../../interfaces/Formulario.ts";
import { esquemaAusencia } from "../../config/validationSchemas.ts";
import type { Disponibilidad, Funcionario } from "../../interfaces/Personal.ts";
import {
  SITUACIONES_DE_AUSENCIA,
  ausenciaVigente,
  filtrarPersonal,
  hayFiltrosDePersonal,
} from "../../utils/personal.util.ts";

const HOY = "2026-07-31";

const funcionario = (parcial: Partial<Funcionario> = {}): Funcionario => ({
  id: 1,
  cedula: "1712345678",
  apellidos: "YUNDA",
  nombres: "JESSICA",
  telefono: "0987150000",
  correo: "jessica.yunda@quito.gob.ec",
  cargo: "Agente de control metropolitano",
  area: "GENERAL",
  tipoContrato: "OCASIONAL",
  direccion: "DMIP_OPERATIVOS",
  activo: true,
  ...parcial,
});

const ausencia = (parcial: Partial<Disponibilidad> = {}): Disponibilidad => ({
  id: 10,
  estado: "VACACIONES",
  desde: "2026-07-28",
  hasta: "2026-08-08",
  motivo: null,
  registradoPor: 1,
  ...parcial,
});

const propiedades = {
  hoy: HOY,
  seleccionadoId: null,
  zonales: [{ id: 1, codigo: "CAL", nombre: "Zonal Calderón" }],
  onSeleccionar: vi.fn(),
  onEditar: vi.fn(),
  onDarDeBaja: vi.fn(),
  // El banco por omisión administra: es lo que comprobaban las pruebas de M-27.
  puedeAdministrar: true,
  mensajeVacio: "Sin registros",
};

describe("caso 3 · la ausencia vigente se lee, no solo se ve", () => {
  it("el distintivo dice la situación y hasta cuándo", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [ausencia()] }}
      />,
    );

    const distintivo = screen.getByText("Vacaciones hasta el 2026-08-08");

    expect(distintivo.className).toContain("badge-warning");
  });

  it("el motivo, que puede ser de salud, va en el texto emergente y no en la fila", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{
          1: [ausencia({ estado: "REPOSO_MEDICO", motivo: "Cirugía programada" })],
        }}
      />,
    );

    expect(
      screen.getByText("Reposo médico hasta el 2026-08-08"),
    ).toHaveAttribute("title", "Cirugía programada");
    // No se imprime en la celda: la fila la puede ver cualquiera que pase por detrás.
    expect(screen.queryByText("Cirugía programada")).toBeNull();
  });

  it("sin ausencias consultadas todavía, no se afirma que esté activo", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{}}
      />,
    );

    expect(screen.getByText("Consultando…")).toBeInTheDocument();
    expect(screen.queryByText("Activo")).toBeNull();
  });

  it("consultadas y sin periodo vigente, dice «Activo»", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(screen.getByText("Activo")).toBeInTheDocument();
  });
});

describe("caso 4 · el funcionario inactivo se atenúa Y se rotula", () => {
  it("la fila lleva `opacity-60` y además el distintivo «Inactivo»", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ activo: false })]}
        ausencias={{ 1: [] }}
      />,
    );

    const fila = screen.getAllByRole("row")[1];

    expect(fila.className).toContain("opacity-60");
    expect(within(fila).getByText("Inactivo")).toBeInTheDocument();
  });

  /**
   * ANTES ESTE BOTÓN SE DESHABILITABA Y LA FICHA INACTIVA QUEDABA ATASCADA. Desde el
   * reingreso, la fila desactivada ofrece «Reactivar» en su lugar, no «Dar de baja».
   */
  it("la ficha inactiva ofrece «Reactivar», no «Dar de baja»", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ activo: false })]}
        ausencias={{ 1: [] }}
        onReactivar={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Reactivar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dar de baja" })).toBeNull();
  });

  it("reactivar entrega la ficha, para readmitirla por su identificador", async () => {
    const reactivar = vi.fn();

    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ activo: false })]}
        ausencias={{ 1: [] }}
        onReactivar={reactivar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Reactivar" }));
    expect(reactivar).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, activo: false }),
    );
  });

  it("la cédula y el teléfono se muestran: es la única pantalla que los tiene", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(screen.getByText("1712345678")).toBeInTheDocument();
    expect(screen.getByText("0987150000")).toBeInTheDocument();
  });

  it("cada fila ofrece editar, ausencias y baja", async () => {
    const editar = vi.fn();

    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
        onEditar={editar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(editar).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });
});

describe("ausenciaVigente · los extremos entran", () => {
  it("el primer día cuenta", () => {
    expect(ausenciaVigente([ausencia()], "2026-07-28")).not.toBeNull();
  });

  it("el último día también: quien está de permiso lo está el día entero", () => {
    expect(ausenciaVigente([ausencia()], "2026-08-08")).not.toBeNull();
  });

  it("el día siguiente ya no", () => {
    expect(ausenciaVigente([ausencia()], "2026-08-09")).toBeNull();
  });

  it("una ausencia de un solo día se reconoce", () => {
    const unDia = ausencia({ desde: "2026-07-31", hasta: "2026-07-31" });

    expect(ausenciaVigente([unDia], HOY)).not.toBeNull();
  });
});

describe("los filtros del maestro", () => {
  const maestro = [
    funcionario({ id: 1, apellidos: "YUNDA", area: "GENERAL", activo: true }),
    funcionario({
      id: 2,
      cedula: "1798765432",
      apellidos: "REDROVÁN",
      nombres: "CARLA",
      area: "TECNICO",
      tipoContrato: "NOMBRAMIENTO",
      activo: false,
    }),
  ];

  it("la búsqueda ignora las tildes", () => {
    expect(filtrarPersonal(maestro, { busqueda: "redrovan" })).toHaveLength(1);
  });

  it("busca también por cédula y por cargo", () => {
    expect(filtrarPersonal(maestro, { busqueda: "1798765" })).toHaveLength(1);
    expect(filtrarPersonal(maestro, { busqueda: "agente" })).toHaveLength(2);
  });

  it("los filtros se acumulan", () => {
    expect(
      filtrarPersonal(maestro, { area: "TECNICO", estado: "activos" }),
    ).toHaveLength(0);
    expect(
      filtrarPersonal(maestro, { area: "TECNICO", estado: "inactivos" }),
    ).toHaveLength(1);
  });

  it("el filtro de contrato distingue nombramiento de ocasional", () => {
    expect(
      filtrarPersonal(maestro, { contrato: "NOMBRAMIENTO" }),
    ).toHaveLength(1);
  });

  it("sin filtros no se descarta nada", () => {
    expect(filtrarPersonal(maestro, {})).toHaveLength(2);
    expect(hayFiltrosDePersonal({ busqueda: "  " })).toBe(false);
    expect(hayFiltrosDePersonal({ area: "TECNICO" })).toBe(true);
  });
});

describe("el esquema de la ausencia", () => {
  const motivoDeRechazo = async (
    valores: Record<string, unknown>,
  ): Promise<string | null> => {
    try {
      await esquemaAusencia.validate(valores);
      return null;
    } catch (error: unknown) {
      return (error as { message: string }).message;
    }
  };

  const VALIDA = {
    estado: "VACACIONES",
    desde: "2026-08-01",
    hasta: "2026-08-15",
    motivo: "",
  };

  it("admite un rango correcto", async () => {
    expect(await motivoDeRechazo(VALIDA)).toBeNull();
  });

  it("rechaza que termine antes de empezar", async () => {
    const motivo = await motivoDeRechazo({
      ...VALIDA,
      desde: "2026-08-15",
      hasta: "2026-08-01",
    });

    expect(motivo).toContain("no puede terminar antes de empezar");
  });

  it("admite el mismo día de inicio y fin: es una ausencia de un día", async () => {
    expect(
      await motivoDeRechazo({
        ...VALIDA,
        desde: "2026-08-01",
        hasta: "2026-08-01",
      }),
    ).toBeNull();
  });

  it("MANTENIMIENTO no se ofrece: es de vehículos, no de personas", () => {
    expect(SITUACIONES_DE_AUSENCIA).not.toContain("MANTENIMIENTO");
    // Tampoco DISPONIBLE: quien vuelve al servicio **retira** el periodo.
    expect(SITUACIONES_DE_AUSENCIA).not.toContain("DISPONIBLE");
  });

  it("el solape NO está en el esquema: lo decide el servidor", async () => {
    // INV-14 depende de los demás periodos de esa persona, incluidos los que otro
    // administrador acabe de registrar. Llega como 409 y se muestra tal cual.
    const campos = Object.keys(esquemaAusencia.fields);

    expect(campos).not.toContain("funcionarioId");
    expect(campos).toEqual(["estado", "desde", "hasta", "motivo"]);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════════
   EL DIRECTORIO DE AUTH CENTRAL · 2026-08-21

   Lo que se prueba aquí es **una decisión**, no un maquetado: quién puede ser convocado a
   un operativo y quién no. La ausencia de ficha no produce ningún error hasta el día en
   que alguien busca a esa persona en el selector de P-01 y no está, así que la pantalla
   tiene que decirlo con palabras antes.
   ═══════════════════════════════════════════════════════════════════════════════ */

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * 2026-08-24 · EL DIRECTORIO DEJÓ DE SER UNA PESTAÑA Y ES EL PRIMER PASO DEL ALTA.
 *
 * Estas pruebas venían de `TablaDirectorioAuth`, que se retiró al quedarse sin
 * importadores. **No se borraron: se trasladaron**, porque lo que fijan no es el
 * componente sino lo que la pantalla tiene que decir — «Sin ficha: no puede ser
 * convocado», la ficha dada de baja que no se confunde con una vigente, la cédula que
 * falta en Auth, y la sigla de inspector que nunca va sola.
 *
 * Lo nuevo, y lo que más importa: **la salida manual**. `CLAUDE.md` §7 exige que el
 * maestro se siga administrando aunque Auth no responda, y ahora que el alta empieza en
 * el directorio, esa exigencia vive en un solo botón. Si desaparece, la regla se rompe
 * sin que nada falle.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("el directorio de Auth como primer paso del alta", () => {
  const fila = (parcial: Partial<FilaDirectorio> = {}): FilaDirectorio => ({
    authId: 501,
    cedula: "1712345678",
    nombre: "PEREZ LOPEZ JUAN CARLOS",
    usuario: "jcperez",
    correo: "jcperez@amc.gob.ec",
    dependencia: "DMIP",
    roles: ["(Cuadro de Colores) Administrador"],
    inspector: null,
    ficha: null,
    cuenta: null,
    ...parcial,
  });

  const CON_FICHA = {
    id: 7,
    apellidos: "PEREZ LOPEZ",
    nombres: "JUAN CARLOS",
    area: "GENERAL",
    tipoContrato: "NOMBRAMIENTO",
    activo: true,
  };

  const delDirectorio = {
    abierto: true,
    // P-07 crea fichas. P-11 usa este mismo modal con `PARA_CUENTA`.
    proposito: PARA_FICHA,
    disponible: true,
    motivo: null,
    cargando: false,
    procesando: false,
    onElegir: vi.fn(),
    onRegistrarAMano: vi.fn(),
    onActualizar: vi.fn(),
    onCerrar: vi.fn(),
  };

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * BUSCAR SIN ENCONTRAR NO ES FILTRAR SIN ENCONTRAR. 2026-08-31.
   *
   * Antes eran dos frases genéricas, y quien buscaba a alguien que no está en Auth se
   * quedaba sin saber que podía crearlo igualmente: el camino existía, en el pie, y nada
   * lo señalaba.
   *
   * Y la distinción importa: con el filtro puesto la persona probablemente **sí** está,
   * solo que ya tiene ficha, y decir «no existe» sería falso.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("al buscar sin resultados dice que no existe y adónde ir", async () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila()]}
      />,
    );

    await userEvent.type(
      screen.getByLabelText("Buscar en el directorio de Auth"),
      "ZZZZ_NO_EXISTE",
    );

    expect(screen.getByText("Funcionario no existe.")).toBeInTheDocument();

    // El botón del pie lleva el mismo rótulo, así que se afirma la FRASE que señala
    // hacia él: es lo que faltaba antes, no la existencia del botón.
    expect(screen.getByText(/para crearlo a mano/)).toBeInTheDocument();
  });

  /**
   * ES LA QUE DISCRIMINA ENTRE LOS DOS VACÍOS. Sin buscar nada, con todo el directorio
   * ya fichado, afirmar «no existe» sería mentir: están, y por eso se ofrece quitar el
   * filtro en lugar de crear a nadie.
   */
  it("y con todos fichados propone quitar el filtro, no crear", () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila({ ficha: CON_FICHA })]}
      />,
    );

    expect(screen.getByText(/ya tienen ficha/)).toBeInTheDocument();
    expect(screen.queryByText("Funcionario no existe.")).toBeNull();
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA VENTANA MUESTRA CUATRO FILAS, Y EL SELECTOR TIENE QUE OFRECER ESE 4.
   *
   * `Paginacion` trae `[10, 25, 50]` por omisión. Con `tamanio = 4` y sin pasarle el 4,
   * el desplegable queda **en blanco**: ningún `option` coincide con el valor, y el
   * control aparece vacío sin que nada falle.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("el selector de tamaño ofrece el 4 con el que abre la ventana", async () => {
    const cinco = [1, 2, 3, 4, 5].map((n) =>
      fila({ authId: 500 + n, cedula: `171234567${n}`, nombre: `PERSONA ${n}` }),
    );

    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={cinco}
      />,
    );

    const selector = screen.getByLabelText("Registros por página");

    expect(selector).toHaveValue("4");
    expect(
      within(selector)
        .getAllByRole("option")
        .map((o) => (o as HTMLOptionElement).value),
    ).toEqual(["4", "10", "25"]);
  });

  /** La ventana nace filtrando a quien no tiene ficha: hay que quitarlo para ver al resto. */
  const verATodos = async () =>
    userEvent.click(screen.getByLabelText("Solo quienes no tienen ficha"));

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * SE RETIRÓ EL DISTINTIVO «Sin ficha: no puede ser convocado». 2026-08-31.
   *
   * Esta prueba lo exigía, por la regla 6: ninguna información depende solo del color.
   * El negocio pidió quitarlo porque en una lista de la institución entera **la mayoría
   * no tiene ficha**, y repetir el mismo aviso en cada fila dejaba de informar y solo
   * ensuciaba: lo que hay que mirar es quién sí la tiene.
   *
   * Lo que la regla 6 protege sigue en pie y es lo que esta prueba conserva: la fila
   * **ofrece la acción con palabras** —«Crear ficha»—, no un color ni un icono suelto.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("quien no tiene ficha ofrece crearla, con palabras y sin distintivo", async () => {
    const elegir = vi.fn();

    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila()]}
        onElegir={elegir}
      />,
    );

    expect(screen.queryByText(/no puede ser convocado/)).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Crear ficha" }));

    expect(elegir).toHaveBeenCalledWith(
      expect.objectContaining({ cedula: "1712345678" }),
    );
  });

  it("quien ya tiene ficha no ofrece crear otra", async () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila({ ficha: CON_FICHA })]}
      />,
    );

    await verATodos();

    expect(screen.getByText("Con ficha")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Crear ficha" })).toBeNull();
  });

  it("una ficha dada de baja no se confunde con una vigente, y se dice", async () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila({ ficha: { ...CON_FICHA, activo: false } })]}
      />,
    );

    await verATodos();

    expect(screen.getByText("Ficha dada de baja")).toBeInTheDocument();
    expect(screen.queryByText("Con ficha")).toBeNull();
  });

  it("sin cédula en Auth no se puede crear la ficha, y se explica por qué", () => {
    // La cédula es la llave con la que se enlazan cuenta y ficha: sin ella el alta se
    // haría a ciegas y quedarían dos personas donde hay una.
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila({ cedula: "" })]}
      />,
    );

    const boton = screen.getByRole("button", { name: "Crear ficha" });

    expect(boton).toBeDisabled();
    expect(boton.getAttribute("title")).toContain("es la llave");
    expect(screen.getByText("Sin cédula en Auth")).toBeInTheDocument();
  });

  it("el tipo de inspector no se muestra como una sigla suelta", () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[
          fila({
            inspector: { tipo: "IT", zonal: "Zonal Norte", codigo: "IT-014" },
          }),
        ]}
      />,
    );

    expect(screen.getByText(/Inspector Técnico/)).toBeInTheDocument();
    expect(screen.queryByText("IT")).toBeNull();
  });

  it("nace filtrando a quien no tiene ficha: es a lo que se viene", () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[
          fila(),
          fila({ authId: 502, nombre: "TORRES ANA", ficha: CON_FICHA }),
        ]}
      />,
    );

    expect(screen.getByText("PEREZ LOPEZ JUAN CARLOS")).toBeInTheDocument();
    expect(screen.queryByText("TORRES ANA")).toBeNull();
  });

  /**
   * ES LA REGLA DE `CLAUDE.md` §7 HECHA BOTÓN. Si esta prueba cae, el alta pasó a
   * depender de que Auth conteste, y con ella el maestro entero.
   */
  it("con Auth caído lo dice, y la salida manual sigue estando", async () => {
    const aMano = vi.fn();

    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[]}
        disponible={false}
        motivo="Auth central no respondió. Vuelva a intentarlo en unos minutos."
        onRegistrarAMano={aMano}
      />,
    );

    // El texto es del servidor y se muestra tal cual (regla 7).
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Auth central no respondió",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Crear Funcionario Operativo" }),
    );

    expect(aMano).toHaveBeenCalled();
  });

  it("la salida manual también está cuando el directorio sí responde", () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        personas={[fila()]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Crear Funcionario Operativo" }),
    ).toBeEnabled();
  });

  it("cerrada no se monta", () => {
    render(
      <ModalDirectorioAuth
        {...delDirectorio}
        abierto={false}
        personas={[fila()]}
      />,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("partirNombre · Auth guarda el nombre en un solo campo", () => {
  it("las dos primeras palabras son los apellidos", () => {
    expect(partirNombre("PEREZ LOPEZ JUAN CARLOS")).toEqual({
      apellidos: "PEREZ LOPEZ",
      nombres: "JUAN CARLOS",
    });
  });

  it("con dos palabras no se inventa un nombre", () => {
    expect(partirNombre("PEREZ JUAN")).toEqual({
      apellidos: "PEREZ JUAN",
      nombres: "",
    });
  });

  it("ES UNA HEURÍSTICA Y CON APELLIDO COMPUESTO FALLA: por eso es editable", () => {
    // «DE LA TORRE» son tres palabras. La partición sale mal a propósito y esta prueba
    // lo deja escrito: quien da de alta lo corrige en el formulario.
    expect(partirNombre("DE LA TORRE PEREZ JUAN")).toEqual({
      apellidos: "DE LA",
      nombres: "TORRE PEREZ JUAN",
    });
  });
});

describe("el alta que nace del directorio", () => {
  const delModal = {
    abierto: true,
    funcionario: null,
    /*
     * Lo que `GET /administracion/personal/areas` responde a quien administra la DMIP: sus
     * tres áreas. Las pruebas del reparto la sustituyen por otra lista.
     */
    areasQueGestiona: ["OPERATIVOS", "GENERAL", "TECNICO"] as AreaPersonal[],
    // Zonal opcional para el personal DMIP (2026-09-21): el catálogo para el `<select>`.
    zonales: [
      { id: 1, codigo: "Z1", nombre: "LA DELICIA", esDmq: false, orden: 1, activo: true },
    ],
    guardando: false,
    aviso: null,
    onGuardar: vi.fn(),
    onCancelar: vi.fn(),
  };

  const PRECARGA = {
    cedula: "1712345678",
    apellidos: "PEREZ LOPEZ",
    nombres: "JUAN CARLOS",
    correo: "juan.perez@quito.gob.ec",
  };

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * LA DIRECCIÓN NI SE PIDE NI SE ENVÍA. 2026-09-01.
   *
   * Aquí había cuatro pruebas del desplegable «Dirección»: cuál se proponía, cuáles se
   * ofrecían y cuál ganaba al editar. El campo se retiró, y con él la pregunta que
   * respondían.
   *
   * LO QUE NO SE RETIRÓ ES LA REGLA. `func_direccion` sigue decidiendo qué departamento ve
   * cada ficha (PER-09); la **deduce el servidor del área**, con `ROL_DEL_AREA`, y quien
   * comprueba que esa dirección esté al alcance de quien da el alta sigue siendo
   * `exigirEnSuAlcance`. Esa parte se fija en `funcionarios.service.spec.ts`, que es donde
   * vive: un control de acceso probado solo en el navegador no es un control de acceso.
   *
   * ESTAS DOS SON UN CABLE TRAMPA, no una comprobación de maquetado. Si alguien vuelve a
   * añadir el campo —o peor, lo deja oculto y lo sigue enviando— el servidor tendría que
   * elegir entre lo que le mandan y lo que deduce, que es exactamente la contradicción que
   * se cerró. La segunda es la que discrimina: un campo escondido pasaría la primera.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * CADA ADMINISTRADOR SOLO OFRECE SUS ÁREAS. 2026-09-01, tarde.
   *
   * El negocio lo pidió con las etiquetas de pantalla: el de la DMIP da de alta «Unidad de
   * Operativos», «Inspector General» e «Inspector Técnico»; **«Personal de Instrucción» es
   * solo del DMIT**.
   *
   * NO ES UNA COMPROBACIÓN DE PERMISO, ES EVITAR OFRECER UN CAMINO CERRADO. Quien decide
   * es el servidor —`exigirEnSuAlcance` sobre la dirección deducida del área— y estas
   * pruebas fijan que la pantalla no proponga lo que aquél va a rechazar: un 403 al pulsar
   * Guardar, sin explicación en el formulario, es el defecto que este módulo lleva
   * evitando desde que la administración se repartió.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("el de la DMIP ofrece sus tres áreas y no la de Instrucción", () => {
    // `document`, no `container`: MarcoModal se pinta por portal en `document.body` (2026-09-22).
    render(<ModalFuncionario {...delModal} />);

    const opciones = Array.from(
      document.querySelectorAll<HTMLOptionElement>('[name="area"] option'),
    )
      .map((opcion) => opcion.value)
      .filter(Boolean);

    expect(opciones).toEqual(["OPERATIVOS", "GENERAL", "TECNICO"]);
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con un desplegable que ignorase la propiedad
   * y pintara siempre las tres de la DMIP; ésta exige que dependa de lo que llega.
   */
  it("y el del DMIT ofrece únicamente Personal de Instrucción", () => {
    // `document`, no `container`: el modal se pinta por portal en `document.body`.
    render(
      <ModalFuncionario
        {...delModal}
        areasQueGestiona={["INSTRUCCION"]}
      />,
    );

    const opciones = Array.from(
      document.querySelectorAll<HTMLOptionElement>('[name="area"] option'),
    )
      .map((opcion) => opcion.value)
      .filter(Boolean);

    expect(opciones).toEqual(["INSTRUCCION"]);
    // Y el formulario nace en ella: no en un área que el servidor rechazaría.
    expect(
      document.querySelector<HTMLSelectElement>('[name="area"]')?.value,
    ).toBe("INSTRUCCION");
  });

  it("el formulario de ficha no pide la dirección", () => {
    render(<ModalFuncionario {...delModal} />);

    // El área sí se sigue pidiendo: es de donde sale la dirección.
    expect(screen.getByLabelText(/Área/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Dirección/)).toBeNull();
  });

  it("y tampoco la manda al guardar", async () => {
    const onGuardar = vi.fn();

    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
        onGuardar={onGuardar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Guardar/ }));

    await waitFor(() => expect(onGuardar).toHaveBeenCalled());
    expect(onGuardar.mock.calls[0][0]).not.toHaveProperty("direccion");
  });

  it("la zonal aparece para el personal DMIP y NO para Instrucción (2026-09-21)", () => {
    // Área DMIP por defecto (OPERATIVOS): el campo zonal se pinta.
    // `document`, no `container`: el modal se pinta por portal en `document.body`.
    const { unmount } = render(<ModalFuncionario {...delModal} />);
    expect(document.querySelector('[name="zonalId"]')).not.toBeNull();
    unmount();

    // Con solo Instrucción, la zonal no aparece (la fija su matriz de cobertura).
    render(
      <ModalFuncionario
        {...delModal}
        areasQueGestiona={["INSTRUCCION"] as AreaPersonal[]}
      />,
    );
    expect(document.querySelector('[name="zonalId"]')).toBeNull();
  });

  it("la zonal NO es obligatoria: la ficha DMIP se guarda sin elegirla (2026-09-21)", async () => {
    const onGuardar = vi.fn();

    // `document`, no `container`: el modal se pinta por portal en `document.body`.
    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
        onGuardar={onGuardar}
      />,
    );

    // Área DMIP por defecto: la zonal se pinta, pero se deja en blanco a propósito.
    const zonal = document.querySelector<HTMLSelectElement>('[name="zonalId"]');
    expect(zonal).not.toBeNull();
    expect(zonal!.value).toBe("");
    // No lleva asterisco ni `aria-required`: es un dato optativo.
    expect(zonal!.getAttribute("aria-required")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Guardar/ }));

    await waitFor(() => expect(onGuardar).toHaveBeenCalled());
  });

  it("llega precargado con cédula, apellidos y nombres, y son editables", async () => {
    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
      />,
    );

    const cedula = screen.getByDisplayValue("1712345678");
    const apellidos = screen.getByDisplayValue("PEREZ LOPEZ");

    expect(screen.getByDisplayValue("JUAN CARLOS")).toBeInTheDocument();
    expect(cedula).toBeEnabled();
    expect(apellidos).toBeEnabled();

    await userEvent.clear(apellidos);
    await userEvent.type(apellidos, "DE LA TORRE");

    expect(screen.getByDisplayValue("DE LA TORRE")).toBeInTheDocument();
  });

  /**
   * ═══════════════════════════════════════════════════════════════════════════════
   * EL CORREO TAMBIÉN LLEGA DE AUTH. 2026-09-01.
   *
   * Es el único de los datos nuevos que Auth conoce, y por eso se precarga mientras el
   * área, el contrato y el teléfono siguen en blanco: teclear a mano algo que el
   * directorio acaba de entregar es la misma copia manual que el paso 1 vino a suprimir.
   *
   * LLEGA EDITABLE, como la cédula y el nombre: el correo de Auth puede estar caduco, y
   * quien da de alta lo confirma mirándolo.
   * ═══════════════════════════════════════════════════════════════════════════════
   */
  it("el correo llega precargado desde Auth, y se puede corregir", async () => {
    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
      />,
    );

    const correo = screen.getByDisplayValue("juan.perez@quito.gob.ec");
    expect(correo).toBeEnabled();

    await userEvent.clear(correo);
    await userEvent.type(correo, "jc.perez@quito.gob.ec");

    expect(
      screen.getByDisplayValue("jc.perez@quito.gob.ec"),
    ).toBeInTheDocument();
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con un campo obligatorio, y no lo es: el
   * maestro se administra el día que la persona entra, no el día que Sistemas le crea la
   * cuenta. Se comprueba enviando el formulario con el correo vacío.
   */
  it("y no es obligatorio: sin él la ficha se guarda igual", async () => {
    const onGuardar = vi.fn();

    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
        onGuardar={onGuardar}
      />,
    );

    await userEvent.clear(screen.getByDisplayValue("juan.perez@quito.gob.ec"));
    await userEvent.click(screen.getByRole("button", { name: /Guardar/ }));

    await waitFor(() => expect(onGuardar).toHaveBeenCalled());
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ correo: "" });
  });

  /**
   * SE ANUNCIA CON `role="status"`, NO CON `role="alert"`, y la diferencia importa.
   *
   * `alert` es asertivo: interrumpe lo que el lector de pantalla esté diciendo. Está para
   * los errores, no para un texto descriptivo que aparece solo con abrir el modal. Esta
   * prueba nació afirmando `alert` —copiando el aviso de error que tiene al lado— y con
   * ello dejaba fijado el defecto. Ver la regla de accesibilidad de `pantallas-cuadro`.
   */
  it("se avisa de que el nombre viene partido y de qué falta por poner", () => {
    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
      />,
    );

    const aviso = screen.getByRole("status");

    expect(aviso.textContent).toContain("Revise cómo quedaron partidos");
    expect(aviso.textContent).toContain("no los conoce");
    // Y no grita: sin error del servidor no hay nada que interrumpa.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("el área y el contrato NO vienen de Auth: Auth no los sabe", () => {
    /*
      Salen en su valor neutro, el mismo de un alta desde cero. RN-26 depende del contrato,
      y proponerlo desde un dato que no existe sería inventarlo.

      EL ÁREA NEUTRA ES LA PRIMERA QUE SE ALCANZA, no `GENERAL` fija, desde el reparto del
      2026-09-01 por la tarde: para el administrador del DMIT, `GENERAL` es de otro
      departamento y el formulario habría nacido con un valor que el servidor rechaza. Lo
      que esta prueba fija sigue siendo lo mismo —que no salga de Auth—, no cuál es.
    */
    // `document`, no `container`: el modal se pinta por portal en `document.body`.
    render(
      <ModalFuncionario
        {...delModal}
        precarga={PRECARGA}
      />,
    );

    const area = document.querySelector<HTMLSelectElement>('[name="area"]');
    const contrato = document.querySelector<HTMLSelectElement>(
      '[name="tipoContrato"]',
    );

    expect(area?.value).toBe(delModal.areasQueGestiona[0]);
    expect(contrato?.value).toBe("NOMBRAMIENTO");

    /*
      ═══════════════════════════════════════════════════════════════════════════════
      LA FORMA DE LA PRECARGA SE AFIRMA ENTERA, y por eso esta prueba cayó el 2026-09-01
      al añadir el correo. Hizo justo lo que tiene que hacer: obligó a que la ampliación
      fuera deliberada en lugar de colarse.

      EL CORREO ENTRA PORQUE AUTH LO CONOCE. Es la misma frase de siempre, no una
      excepción a ella: se precarga lo que el directorio entrega y se deja en blanco lo
      que ignora. El teléfono sigue fuera aunque parezca del mismo tipo de dato —Auth no
      lo tiene—, y el contrato también, que es el que decide si alguien sale de noche.

      Si mañana alguien añade aquí un cuarto campo, esta línea vuelve a caer. Debe.
      ═══════════════════════════════════════════════════════════════════════════════
    */
    expect(Object.keys(PRECARGA)).toEqual([
      "cedula",
      "apellidos",
      "nombres",
      "correo",
    ]);
  });

  it("sin precarga el formulario sigue en blanco y no aparece el aviso", () => {
    render(
      <ModalFuncionario
        {...delModal}
        precarga={null}
      />,
    );

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByDisplayValue("PEREZ LOPEZ")).toBeNull();
  });
});

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * DOS PERFILES EN LA MISMA TABLA. 2026-08-27.
 *
 * P-07 dejó de ser exclusiva del administrador: los tres roles departamentales entran
 * desde la bandeja del Cuadro a consultar y a anotar ausencias de su gente.
 *
 * LO QUE NO PUEDEN HACER NO SE PINTA, y no se pinta apagado. Un botón deshabilitado
 * insinúa que en otro momento serviría, y a ese perfil no le servirá nunca: el servidor
 * cierra el alta, la edición y la baja con su propio `@Roles` de método.
 *
 * Y conviene no confundirse: **esto no autoriza nada**. Es presentación. Quien decide es
 * el servidor, y tiene sus propias pruebas.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
describe("la tabla del maestro distingue quién administra", () => {
  it("quien administra ve editar, ausencias y dar de baja", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
        puedeAdministrar
      />,
    );

    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Dar de baja" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ausencias" }),
    ).toBeInTheDocument();
  });

  /**
   * ES LA QUE DISCRIMINA. La anterior pasaría con una tabla que ignorase la propiedad;
   * esta exige que las dos escrituras del maestro desaparezcan y que la de ausencias
   * **se quede**, que es justo lo que ese perfil sí puede hacer.
   */
  it("quien solo consulta no ve editar ni dar de baja, pero sí ausencias", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
        puedeAdministrar={false}
      />,
    );

    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Dar de baja" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ausencias" }),
    ).toBeInTheDocument();
  });

  it("y no los deja apagados: no están en el documento", () => {
    // Se afirma sobre la ausencia y no sobre `toBeDisabled`, porque son dos diseños
    // distintos y el elegido fue ocultar.
    const { container } = render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario()]}
        ausencias={{ 1: [] }}
        puedeAdministrar={false}
      />,
    );

    expect(container.querySelectorAll("button[disabled]")).toHaveLength(0);
  });
});

describe("la tabla muestra la zona que gestiona la persona", () => {
  it("pinta el NOMBRE de la zonal de la ficha, no su id", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ zonalId: 1, area: "OPERATIVOS" })]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: "Zonal" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Zonal Calderón")).toBeInTheDocument();
  });

  it("sin zonal (no es DMIP), la columna existe y la persona no muestra ninguna", () => {
    render(
      <TablaPersonal
        {...propiedades}
        personal={[funcionario({ zonalId: null })]}
        ausencias={{ 1: [] }}
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: "Zonal" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Zonal Calderón")).toBeNull();
  });
});
