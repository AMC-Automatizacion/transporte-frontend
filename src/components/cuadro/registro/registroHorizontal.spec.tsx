/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: registroHorizontal.spec.tsx
 * Responsabilidad: Fijar las decisiones del registro horizontal que arma la matriz de configuración:
 *   Registrar apagado en los ocho formularios y que lleve al primer paso pendiente, OC/IC, varias
 *   zonas con selección única, la regla nocturna, la lista por puesto con «Ver solo», el bloque de
 *   seleccionados y el cajón «Reparto de carga» sincronizado.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan: `transporte-backend/docs/PLAN-registro-formulario-configurable.md` §4. Ninguna prueba
 * pregunta por el número del formulario: cada caso es una matriz.
 */

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type FC } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../services/operativo.service.ts", () => ({
  OperativoService: {
    proximoIdentificador: vi.fn(),
    proximoIdentificadorPorTipo: vi.fn(),
    coincidenciasTransporte: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("../../../services/tramitesInspeccion.service.ts", () => ({
  TramitesInspeccionService: { consultar: vi.fn() },
}));

import FormOperativo from "../FormOperativo.tsx";
import { TramitesInspeccionService } from "../../../services/tramitesInspeccion.service.ts";
import type {
  AreaPersonal,
  CatalogosFormulario,
  ConfiguracionDelRegistro,
  GrupoPersonal,
} from "../../../interfaces/Formulario.ts";
import type { PersonaElegible } from "../../../interfaces/Personal.ts";
import type { TipoTransporte } from "../../../interfaces/Operativo.ts";
import { OperativoService } from "../../../services/operativo.service.ts";
import { toast } from "../../../utils/mensaje.ts";
import { VALORES_INICIALES, type ValoresOperativo } from "../../../utils/valoresOperativo.util.ts";
import type { PersonaAgregada } from "../SelectorPersonal.tsx";

const GRUPO: Record<string, GrupoPersonal> = {
  uo: { area: "OPERATIVOS", codigo: "uo", etiqueta: "Unidad de Operativos", compartido: false },
  pi: { area: "INSTRUCCION", codigo: "pi", etiqueta: "Personal de Instrucción", compartido: false },
  ig: { area: "GENERAL", codigo: "ig", etiqueta: "Inspector General", compartido: false },
  it: { area: "TECNICO", codigo: "it", etiqueta: "Inspector Técnico", compartido: false },
};

const CON_VEHICULO: TipoTransporte[] = ["COMPLETO", "SOLO_MOVILIZACION", "SOLO_INICIO", "SOLO_FIN", "INICIO_Y_FIN"];
const TODOS: TipoTransporte[] = [...CON_VEHICULO, "PROPIOS_MEDIOS", "OTRA_INSTITUCION"];

const matriz = (parcial: Partial<ConfiguracionDelRegistro>): ConfiguracionDelRegistro => ({
  nombreCorto: "Fijos",
  color: "#A2C4C9",
  grupos: [GRUPO.uo],
  vehiculoObligatorio: false,
  conductorNocturno: false,
  transporteSugerido: "PROPIOS_MEDIOS",
  transportesPermitidos: TODOS,
  usaTipoOcIc: false,
  multiZona: false,
  seleccionUnica: false,
  prefijos: [{ prefijo: "OCF", area: null, predeterminado: true }],
  franjaNocturna: { inicio: "20:00", fin: "05:00" },
  horariosFrecuentes: [
    { inicio: "08:00", fin: "16:00" },
    { inicio: "20:00", fin: "04:00" },
  ],
  ...parcial,
});

/** Los ocho formularios del pedido, como los entrega el servidor (valores de la base). */
const OCHO: { nombre: string; configuracion: ConfiguracionDelRegistro }[] = [
  { nombre: "1 Fijos", configuracion: matriz({}) },
  { nombre: "2 PMO", configuracion: matriz({ nombreCorto: "PMO", conductorNocturno: true }) },
  { nombre: "3 Limpiaparabrisas", configuracion: matriz({ nombreCorto: "Limpiaparabrisas" }) },
  {
    nombre: "4 Patrulla ECU",
    configuracion: matriz({ grupos: [GRUPO.pi, GRUPO.uo], vehiculoObligatorio: true, transporteSugerido: "COMPLETO", transportesPermitidos: CON_VEHICULO }),
  },
  {
    nombre: "5 Patrulla UIG-UIT",
    configuracion: matriz({ grupos: [GRUPO.ig, GRUPO.it], vehiculoObligatorio: true, conductorNocturno: true, transporteSugerido: "COMPLETO", transportesPermitidos: CON_VEHICULO }),
  },
  {
    nombre: "6 Patrulla nocturna",
    configuracion: matriz({ grupos: [GRUPO.ig, GRUPO.it, GRUPO.pi], vehiculoObligatorio: true, conductorNocturno: true, transporteSugerido: "COMPLETO", transportesPermitidos: CON_VEHICULO }),
  },
  {
    nombre: "7 DMIT-DMIP",
    configuracion: matriz({ grupos: [GRUPO.ig, GRUPO.it, GRUPO.pi, GRUPO.uo], vehiculoObligatorio: true, conductorNocturno: true, transporteSugerido: "COMPLETO", transportesPermitidos: CON_VEHICULO, usaTipoOcIc: true }),
  },
  {
    nombre: "8 Inspecciones",
    configuracion: matriz({ grupos: [GRUPO.ig, GRUPO.it], vehiculoObligatorio: true, transporteSugerido: "COMPLETO", transportesPermitidos: CON_VEHICULO, multiZona: true, seleccionUnica: true }),
  },
];

const AMC = 371;
const catalogosDe = (configuracion: ConfiguracionDelRegistro): CatalogosFormulario => ({
  zonales: [{ id: 1, codigo: "CAL", nombre: "Zonal Calderón", sector: "NORTE", esDmq: false, activo: true }],
  puntos: [{ id: 4, formularioId: 1, nombre: "AZ Calderón", zonalId: 1 }],
  tiposControl: [{ id: 30, nombre: "CONTROL ESPACIO PÚBLICO", formularioId: 1 }],
  instituciones: [
    { id: AMC, formularioId: 1, sigla: "AMC", nombre: "AMC" },
    { id: 374, formularioId: 1, sigla: "PPNN", nombre: "Policía Nacional" },
  ],
  capturaLibrePunto: false,
  capturaLibreTipo: true,
  tipoControlMultiple: true,
  variosPorPersona: configuracion.multiZona,
  cantidadPorPersona: false,
  puntoManual: false,
  maxPersonas: configuracion.seleccionUnica ? 1 : null,
  elegirUnaArea: configuracion.seleccionUnica,
  cantidadPorZona: configuracion.multiZona,
  prefijosPorArea: configuracion.multiZona
    ? [
        { area: "GENERAL", prefijo: "IG" },
        { area: "TECNICO", prefijo: "IT" },
      ]
    : [],
  areasAdmitidas: configuracion.grupos.map((grupo) => grupo.area),
  idOperativo: configuracion.usaTipoOcIc
    ? {
        modo: "TIPO_ELEGIBLE",
        tipos: [
          { codigo: "OC", nombre: "Operativo de Control", orden: 1, activo: true },
          { codigo: "IC", nombre: "Intervención de Control", orden: 2, activo: true },
        ],
        regla: { criterio: "INSTITUCIONES_EXACTAS", institucionIds: [AMC], tipoSiCumple: "IC", tipoEnOtroCaso: "OC" },
      }
    : { modo: "PREFIJO_FIJO", tipos: [], regla: null },
  configuracion,
});

const persona = (
  id: number,
  apellidos: string,
  area: AreaPersonal,
  extra: Partial<PersonaElegible> = {},
): PersonaElegible => ({
  id,
  apellidos,
  nombres: "PRUEBA UNO",
  area,
  cargo: "Agente",
  elegible: true,
  motivo: null,
  indiceCarga: 4,
  cuotaJusta: 6,
  nivelEquidad: "DEBAJO",
  ...extra,
});

/** Monta el formulario con el personal en estado propio, como la página. */
const Arnes: FC<{
  configuracion: ConfiguracionDelRegistro;
  valores?: Partial<ValoresOperativo>;
  candidatos?: PersonaElegible[];
  /** El formulario que se ve: al cambiarlo, la página reinicia la captura. */
  clave?: string;
  /** Con fecha, se consultan los trámites de los inspectores elegidos. */
  conTramites?: boolean;
  /** Recibe el personal (con el horario de cada persona) que la página enviaría al registrar. */
  alGuardar?: (personal: PersonaAgregada[], valores?: ValoresOperativo) => void;
}> = ({ configuracion, valores, candidatos = [], clave = "FORM", conTramites = false, alGuardar }) => {
  const [personal, setPersonal] = useState<PersonaAgregada[]>([]);
  const catalogos = catalogosDe(configuracion);
  return (
    <FormOperativo
      formularioCodigo={clave}
      tipoTransportePorDefecto={valores?.tipoTransporte ?? configuracion.transporteSugerido}
      catalogos={catalogos}
      puntos={catalogos.puntos}
      cargandoPuntos={false}
      onZonalesElegidas={vi.fn()}
      candidatos={candidatos}
      cargandoPersonal={false}
      personalAgregado={personal}
      onAgregarPersona={(elegida) =>
        setPersonal((lista) => [
          ...lista,
          { funcionarioId: elegida.id, nombre: `${elegida.apellidos} ${elegida.nombres}`, telefono: null, area: elegida.area },
        ])
      }
      onRetirarPersona={(id) => setPersonal((lista) => lista.filter((p) => p.funcionarioId !== id))}
      onReemplazarPersona={(salienteId, entrante) =>
        setPersonal((lista) =>
          lista.map((p) =>
            p.funcionarioId === salienteId
              ? { ...p, funcionarioId: entrante.id, nombre: `${entrante.apellidos} ${entrante.nombres}`, area: entrante.area }
              : p,
          ),
        )
      }
      fechaTramites={conTramites ? "2026-11-25" : null}
      onCambiarTramitePersona={(id, codigo) =>
        setPersonal((lista) => lista.map((p) => (p.funcionarioId === id ? { ...p, tramiteCodigo: codigo } : p)))
      }
      onCambiarHorarioPersona={(id, horaInicio, horaFin) =>
        setPersonal((lista) => lista.map((p) => (p.funcionarioId === id ? { ...p, horaInicio, horaFin } : p)))
      }
      avisoPersonal={null}
      valoresIniciales={{
        ...VALORES_INICIALES,
        formularioCodigo: clave,
        tipoTransporte: configuracion.transporteSugerido,
        ...valores,
      }}
      bloqueado={false}
      guardando={false}
      onGuardar={(valoresEnviados) => alGuardar?.(personal, valoresEnviados)}
      onLimpiar={vi.fn()}
      fechaJornada="2026-11-25"
      repartoSubtitulo="FORMULARIO · semana 48"
    />
  );
};

const registrar = () => screen.getByRole("button", { name: /Registrar operativo/ });
const botonDeHorarioDe = (apellido: string) =>
  screen.getByRole("button", { name: new RegExp(`Cambiar el horario de esta persona: ${apellido}`) });

beforeEach(() => {
  vi.mocked(OperativoService.proximoIdentificador).mockResolvedValue({
    prefijo: "OCF",
    siguiente: 2,
    identificador: "OCF-002-25-NOV-2026",
  });
  vi.mocked(OperativoService.proximoIdentificadorPorTipo).mockImplementation((_f, _c, tipo) =>
    Promise.resolve({ prefijo: tipo, siguiente: 1, identificador: `${tipo}-001-25-NOV-2026` }),
  );
});

describe("Registrar apagado con datos faltantes, en cada uno de los ocho formularios", () => {
  it.each(OCHO)("$nombre: apagado, y al pulsarlo lleva al primer paso pendiente (Horario)", async ({ configuracion }) => {
    render(<Arnes configuracion={configuracion} />);

    expect(registrar()).toHaveAttribute("aria-disabled", "true");
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;
    expect(within(barra).getByRole("button", { name: "Horario" })).toBeInTheDocument();

    await userEvent.click(registrar());
    const fila1 = document.getElementById("paso-datos") as HTMLElement;
    expect(fila1).toHaveFocus();
    expect(fila1).toHaveClass("ring-4");
  });

  it("con el horario puesto, el primer pendiente pasa a Datos y lo nombra", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);

    await userEvent.click(screen.getByRole("button", { name: "08H00–16H00" }));

    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;
    expect(within(barra).getByText("✓ Horario")).toBeInTheDocument();
    expect(within(barra).getByRole("button", { name: "Datos · falta zonal" })).toBeInTheDocument();
  });

  it("los atajos de horario copian el horario y el Id que se asignará se ve en todos", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);

    // En el encabezado de la fila 1 y en el resumen de la barra.
    expect(await screen.findAllByText("OCF-002-25-NOV-2026")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "08H00–16H00" }));
    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("08:00");
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("16:00");
  });
});

describe("Transporte inicial = el sugerido de la matriz (2026-11-24, ajustes F1)", () => {
  it.each(OCHO)("$nombre: el selector abre en el sugerido", ({ configuracion }) => {
    render(<Arnes configuracion={configuracion} />);

    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent(
      configuracion.transporteSugerido === "PROPIOS_MEDIOS" ? "Propios medios" : "Completo",
    );
  });

  it("al cambiar del 4 al 1, aunque la matriz del 4 llegue primero, queda «Propios medios»", () => {
    const { rerender } = render(<Arnes configuracion={OCHO[3].configuracion} />);
    // La página cambia de formulario: los valores del 1, pero la matriz del 4 sigue un instante.
    rerender(
      <Arnes
        configuracion={OCHO[3].configuracion}
        valores={{ tipoTransporte: "PROPIOS_MEDIOS" }}
        clave="1"
      />,
    );
    rerender(
      <Arnes configuracion={OCHO[0].configuracion} valores={{ tipoTransporte: "PROPIOS_MEDIOS" }} clave="1" />,
    );

    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent("Propios medios");
  });
});

describe("Formulario con tipo OC / IC (usaTipoOcIc)", () => {
  it("es automático por las instituciones (solo AMC → IC) y se cambia a mano", async () => {
    render(<Arnes configuracion={OCHO[6].configuracion} valores={{ institucionesIds: [AMC] }} />);

    expect(await screen.findByText("IC · Intervención de Control")).toBeInTheDocument();
    expect(screen.getByText("automático")).toBeInTheDocument();
    // En el encabezado y en la barra (ajustes F2).
    expect(await screen.findAllByText("IC-001-25-NOV-2026")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Cambiar a OC" }));
    expect(screen.getByText("OC · Operativo de Control")).toBeInTheDocument();
    expect(screen.getByText("manual")).toBeInTheDocument();
  });

  it("el encabezado y la barra muestran el mismo Id (ajustes F2)", async () => {
    render(<Arnes configuracion={OCHO[6].configuracion} valores={{ institucionesIds: [374] }} />);

    const encabezado = document.getElementById("paso-datos") as HTMLElement;
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;
    expect(await within(encabezado).findByText("OC-001-25-NOV-2026")).toBeInTheDocument();
    expect(within(barra).getByText("OC-001-25-NOV-2026")).toBeInTheDocument();
    expect(screen.queryByText("según el tipo")).toBeNull();
  });

  it("con otra institución propone OC", async () => {
    render(<Arnes configuracion={OCHO[6].configuracion} valores={{ institucionesIds: [374] }} />);

    expect(await screen.findByText("OC · Operativo de Control")).toBeInTheDocument();
  });
});

describe("Varias zonas con selección única (multiZona, seleccionUnica)", () => {
  const candidatos = [
    persona(1, "CAIZA", "GENERAL"),
    persona(2, "LEMA", "TECNICO"),
  ];

  it("el personal se bloquea hasta elegir el tipo y la tabla da el Id por zona", async () => {
    vi.mocked(OperativoService.proximoIdentificador).mockResolvedValue({
      prefijo: "IG",
      siguiente: 5,
      identificador: "IG-005-25-NOV-2026",
    });
    render(
      <Arnes
        configuracion={OCHO[7].configuracion}
        candidatos={candidatos}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } }}
      />,
    );

    expect(screen.getByText("Elija el tipo de personal (paso 1) para ver a quién puede asignar.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "3 · Persona" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: /Inspector General/ }));
    expect(await screen.findByText("IG-005")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "+ Agregar zona" }));
    const zona2 = document.querySelector('[data-zona="2"]') as HTMLElement;
    expect(within(zona2).getByText("IG-006")).toBeInTheDocument();

    // Una sola persona: elegir a otra la reemplaza.
    await userEvent.click(screen.getByRole("button", { name: "Elegir a CAIZA PRUEBA UNO" }));
    expect(screen.getByText("Persona elegida:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar a CAIZA PRUEBA UNO" })).toHaveTextContent("✓ Elegido");
    expect(screen.queryByRole("button", { name: /Completar con/ })).toBeNull();
  });
});

describe("Trámite de Inspección en los seleccionados (ajustes F4)", () => {
  const conTramite = matriz({ ...OCHO[6].configuracion, requiereTramiteInspeccion: true });
  const candidatos = [persona(1, "CAIZA", "GENERAL"), persona(2, "LEMA", "TECNICO")];
  const montar = () =>
    render(
      <Arnes
        configuracion={conTramite}
        candidatos={candidatos}
        conTramites
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" }, institucionesIds: [374] }}
      />,
    );

  it("con Inspección caída: un solo aviso, y el popover del chip con el select apagado", async () => {
    vi.mocked(TramitesInspeccionService.consultar).mockResolvedValue({
      disponible: false,
      motivo: "Inspección no respondió.",
      personas: [],
    });
    montar();

    await userEvent.click(screen.getByRole("button", { name: "Agregar a CAIZA PRUEBA UNO" }));
    await userEvent.click(screen.getByRole("button", { name: "Agregar a LEMA PRUEBA UNO" }));

    expect(await screen.findAllByText(/Inspección no disponible:/)).toHaveLength(1);
    // Un indicador por chip, sin combos sueltos.
    expect(screen.getAllByTitle("Trámite de Inspección")).toHaveLength(2);
    expect(screen.queryByRole("combobox", { name: /Trámite de Inspección/ })).toBeNull();

    await userEvent.click(screen.getAllByTitle("Trámite de Inspección")[0]);
    const popover = screen.getByRole("dialog", { name: /Trámite de Inspección de CAIZA/ });
    expect(within(popover).getByRole("combobox")).toBeDisabled();
    expect(within(popover).getByText("No disponible ahora: podrá completarlo después.")).toBeInTheDocument();
  });

  it("con Inspección en línea: elegir el trámite lo pinta en verde dentro del chip", async () => {
    vi.mocked(TramitesInspeccionService.consultar).mockResolvedValue({
      disponible: true,
      motivo: null,
      personas: [
        {
          funcionarioId: 1,
          esInspector: true,
          tramites: [{ codigoTramite: "TR-2026-1184", nroSitra: null, predio: null, zonal: null, materia: null, tipoTramite: null }],
        },
      ],
    });
    montar();

    await userEvent.click(screen.getByRole("button", { name: "Agregar a CAIZA PRUEBA UNO" }));
    expect(screen.queryByText(/Inspección no disponible:/)).toBeNull();
    const indicador = await screen.findByTitle("Trámite de Inspección");
    expect(indicador).toHaveTextContent("Sin trámite ▾");

    await userEvent.click(indicador);
    const popover = screen.getByRole("dialog", { name: /Trámite de Inspección de CAIZA/ });
    await userEvent.selectOptions(within(popover).getByRole("combobox"), "TR-2026-1184");

    expect(screen.getByTitle("Trámite de Inspección")).toHaveTextContent("TR-2026-1184 ▾");
    expect(screen.queryByRole("dialog", { name: /Trámite de Inspección de CAIZA/ })).toBeNull();
  });

  it("solo un popover a la vez: abrir el horario cierra el del trámite (2026-11-25)", async () => {
    vi.mocked(TramitesInspeccionService.consultar).mockResolvedValue({ disponible: true, motivo: null, personas: [] });
    montar();

    await userEvent.click(screen.getByRole("button", { name: "Agregar a CAIZA PRUEBA UNO" }));
    await userEvent.click(await screen.findByTitle("Trámite de Inspección"));
    expect(screen.getByRole("dialog", { name: /Trámite de Inspección de CAIZA/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Cambiar el horario de esta persona: CAIZA/ }));
    expect(screen.queryByRole("dialog", { name: /Trámite de Inspección de CAIZA/ })).toBeNull();
    expect(screen.getByRole("dialog", { name: /Horario de CAIZA/ })).toBeInTheDocument();
  });
});

describe("Transporte según la matriz", () => {
  it("de noche, con conductor nocturno, «Propios medios» se apaga y pasa a Completo", async () => {
    render(<Arnes configuracion={OCHO[1].configuracion} />);

    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent("Propios medios");
    await userEvent.click(screen.getByRole("button", { name: "20H00–04H00" }));

    expect(await screen.findByText("Horario nocturno: se requiere conductor, por eso «Propios medios» se deshabilitó.")).toBeInTheDocument();
    expect(screen.getByText("🌙 Franja nocturna · conductor obligatorio")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent("Completo");

    await userEvent.click(screen.getByRole("combobox", { name: /Transporte requerido/ }));
    const propios = screen.getByRole("option", { name: /Propios medios/ });
    expect(propios).toHaveAttribute("aria-disabled", "true");
    expect(propios).toHaveTextContent("no permitido en franja nocturna");
  });

  it("con vehículo obligatorio, los tipos sin vehículo van apagados con su motivo", async () => {
    render(<Arnes configuracion={OCHO[3].configuracion} />);

    expect(screen.getByText("🚐 Siempre requiere vehículo")).toBeInTheDocument();
    expect(screen.getByText("Sugerido: Completo")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("combobox", { name: /Transporte requerido/ }));
    expect(screen.getByRole("option", { name: /Propios medios/ })).toHaveTextContent("no permitido en este formulario");
    expect(screen.getByRole("option", { name: /^Completo/ })).not.toHaveAttribute("aria-disabled");
  });
});

describe("Personal agrupado por puesto, búsqueda global y «Ver solo»", () => {
  const candidatos = [
    persona(1, "ESCOBAR", "INSTRUCCION", { indiceCarga: 4 }),
    persona(2, "AGUIRRE", "OPERATIVOS", { indiceCarga: 9, nivelEquidad: "ENCIMA" }),
    persona(3, "YUNDA", "OPERATIVOS", { indiceCarga: 2 }),
    persona(4, "BOLANOS", "OPERATIVOS", {
      indiceCarga: 1,
      operativosDelDia: [
        { ajeno: false, identificador: "OCF-001-25-NOV-2026", formulario: { numero: 1, codigo: "FIJOS" }, horaInicio: "08:00", horaFin: "16:00", zonal: null, punto: null },
      ],
    }),
  ];
  const montar = () =>
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={candidatos}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } }}
      />,
    );

  it("muestra a todos por puesto, disponibles primero y por menor índice; ocupado atenuado", () => {
    montar();

    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(within(lista).getByText("Personal de Instrucción")).toBeInTheDocument();
    expect(within(lista).getByText("Unidad de Operativos")).toBeInTheDocument();
    const operativos = [...lista.querySelectorAll("[data-persona]")].map((fila) => fila.getAttribute("data-persona"));
    // YUNDA (2) y AGUIRRE (9) disponibles; BOLANOS ocupado al final del grupo.
    expect(operativos.slice(1)).toEqual(["3", "2", "4"]);
    expect(within(lista).getByText("Ocupado 08H00–16H00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar a BOLANOS PRUEBA UNO" })).toHaveAttribute("aria-disabled", "true");
    expect(within(lista).getByText("Carga alta")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Todos/ })).toBeNull();
  });

  it("cada persona se compara con la cuota de SU puesto (ajustes F3)", () => {
    // El servidor manda la cuota por puesto: Instrucción 2 y Operativos 10. Con 4, Escobar queda
    // sobre la de su puesto aunque estaría bajo la de Operativos.
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={[
          persona(1, "ESCOBAR", "INSTRUCCION", { indiceCarga: 4, cuotaJusta: 2, nivelEquidad: "ENCIMA" }),
          persona(3, "YUNDA", "OPERATIVOS", { indiceCarga: 10, cuotaJusta: 10, nivelEquidad: "EQUILIBRADO" }),
        ]}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } }}
      />,
    );

    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(within(lista).getByText(/disponibles · cuota justa 2/)).toBeInTheDocument();
    expect(within(lista).getByText(/disponibles · cuota justa 10/)).toBeInTheDocument();
    const escobar = lista.querySelector('[data-persona="1"]') as HTMLElement;
    expect(escobar).toHaveTextContent("Carga alta");
    expect(screen.getByRole("button", { name: /Ver reparto de carga/ })).toHaveTextContent(
      "· 0 baja· 1 media· 1 alta",
    );
  });

  it("la búsqueda alcanza a todos los grupos", async () => {
    montar();

    await userEvent.type(screen.getByLabelText("Buscar personal"), "escobar");
    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(within(lista).getByText("ESCOBAR PRUEBA UNO")).toBeInTheDocument();
    expect(within(lista).queryByText("YUNDA PRUEBA UNO")).toBeNull();
  });

  it("«Ver solo» muestra un puesto y al pulsarlo de nuevo vuelve a todos", async () => {
    montar();

    const filtro = screen.getByRole("button", { name: /Personal de Instrucción 1/ });
    await userEvent.click(filtro);
    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(within(lista).queryByText("YUNDA PRUEBA UNO")).toBeNull();
    expect(filtro).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(filtro);
    expect(within(lista).getByText("YUNDA PRUEBA UNO")).toBeInTheDocument();
  });

  it("el bloque de seleccionados no aparece con 0 y sí con 1 o más", async () => {
    montar();

    expect(document.querySelector("[data-bloque-seleccionados]")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Agregar a YUNDA PRUEBA UNO" }));

    const bloque = document.querySelector("[data-bloque-seleccionados]") as HTMLElement;
    expect(bloque).toHaveTextContent("Seleccionados (1)");
    expect(within(bloque).getByText("08H00–16H00")).toBeInTheDocument();
    expect(screen.getByText("1 seleccionado")).toBeInTheDocument();
  });

  it("«Completar con N de menor carga» agrega a los disponibles de menor índice y los marca", async () => {
    montar();

    await userEvent.click(screen.getByRole("button", { name: "Completar con 3 de menor carga" }));
    expect(screen.getByText("Seleccionados (3)")).toBeInTheDocument();
    expect(screen.getAllByText("★ Sugerido")).toHaveLength(3);
  });

  it("el cajón «Reparto de carga» usa la misma escala y agrega al formulario", async () => {
    montar();

    await userEvent.click(screen.getByRole("button", { name: /Ver reparto de carga/ }));
    const cajon = screen.getByRole("dialog", { name: "Reparto de carga" });
    // Sin filtro y con dos puestos, la cuota se lee en cada puesto (ajustes F3).
    expect(within(cajon).getByText("Por puesto")).toBeInTheDocument();
    expect(within(cajon).getAllByText(/· cuota justa 6/).length).toBeGreaterThan(0);
    await userEvent.click(within(cajon).getByRole("button", { name: /Unidad de Operativos 3/ }));
    const indicadores = within(cajon).getByText("cuota justa del puesto").parentElement as HTMLElement;
    expect(indicadores).toHaveTextContent("6");
    expect(within(cajon).getByText("Carga alta · +3 sobre la cuota")).toBeInTheDocument();
    await userEvent.click(within(cajon).getByRole("button", { name: /Unidad de Operativos 3/ }));

    await userEvent.click(within(cajon).getByRole("button", { name: "Agregar a YUNDA PRUEBA UNO" }));
    expect(within(cajon).getByRole("button", { name: "Quitar a YUNDA PRUEBA UNO" })).toHaveTextContent("✓ Agregado");
    expect(within(cajon).getByText(/1 agregados al formulario/)).toBeInTheDocument();

    // El formulario lo ve en el acto.
    expect(document.querySelector("[data-bloque-seleccionados]")).toHaveTextContent("Seleccionados (1)");

    // Y quitar desde el formulario lo quita en el cajón.
    act(() => {
      fireEvent.click(
        screen.getByRole("button", { name: "Quitar a YUNDA PRUEBA UNO de los seleccionados", hidden: true }),
      );
    });
    expect(within(cajon).getByRole("button", { name: "Agregar a YUNDA PRUEBA UNO" })).toBeInTheDocument();
  });

  it("sin horario el cajón no ofrece agregar y lo dice", async () => {
    render(<Arnes configuracion={OCHO[3].configuracion} candidatos={candidatos} />);

    await userEvent.click(screen.getByRole("button", { name: /Ver reparto de carga/ }));
    const cajon = screen.getByRole("dialog", { name: "Reparto de carga" });
    expect(within(cajon).getByText("Ingrese el horario para poder agregar personas desde aquí.")).toBeInTheDocument();
    expect(within(cajon).queryByRole("button", { name: /Agregar a/ })).toBeNull();
  });
});


describe("Horario por persona en «Seleccionados» (2026-11-25, PLAN-registro-horario-por-persona)", () => {
  const candidatos = [
    persona(1, "YUNDA", "OPERATIVOS"),
    persona(2, "AGUIRRE", "OPERATIVOS", {
      operativosDelDia: [
        { ajeno: false, identificador: "OCF-001-25-NOV-2026", formulario: { numero: 1, codigo: "FIJOS" }, horaInicio: "18:00", horaFin: "22:00", zonal: null, punto: null },
      ],
    }),
  ];
  const montar = (extra: { alGuardar?: (personal: PersonaAgregada[]) => void; valores?: Partial<ValoresOperativo> } = {}) =>
    render(
      <Arnes
        configuracion={OCHO[0].configuracion}
        candidatos={candidatos}
        alGuardar={extra.alGuardar}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" }, ...extra.valores }}
      />,
    );
  const agregar = async (apellido: string) =>
    userEvent.click(screen.getByRole("button", { name: `Agregar a ${apellido} PRUEBA UNO` }));
  const botonHorario = (apellido: string) =>
    screen.getByRole("button", { name: new RegExp(`Cambiar el horario de esta persona: ${apellido}`) });
  const chip = (id: number) =>
    document.querySelector(`[data-seleccionado="${id}"] > span`) as HTMLElement;
  const barra = () => document.querySelector("[data-barra-acciones]") as HTMLElement;
  /** Abre el popover de la persona y escribe un horario. */
  const escribir = async (apellido: string, inicio: string, fin: string) => {
    await userEvent.click(botonHorario(apellido));
    const popover = screen.getByRole("dialog", { name: new RegExp(`Horario de ${apellido}`) });
    const campoInicio = within(popover).getByLabelText(/Inicio de/);
    const campoFin = within(popover).getByLabelText(/Fin de/);
    await userEvent.clear(campoInicio);
    await userEvent.type(campoInicio, inicio);
    await userEvent.clear(campoFin);
    await userEvent.type(campoFin, fin);
    return popover;
  };

  beforeEach(() => {
    vi.spyOn(toast, "exito").mockReturnValue(undefined);
    vi.spyOn(toast, "info").mockReturnValue(0);
  });

  it("muestra el horario del operativo sobre los chips y el botón sin subrayado", async () => {
    montar();
    await agregar("YUNDA");

    expect(document.querySelector("[data-horario-base]")).toHaveTextContent(
      "Horario del operativo: 08H00–16H00 · se aplica a todos; las excepciones van en naranja",
    );
    const boton = botonHorario("YUNDA");
    expect(boton).toHaveTextContent("🕘08H00–16H00▾");
    expect(boton).toHaveAttribute("title", "Cambiar el horario de esta persona");
    expect(boton.className).not.toMatch(/underline/);
  });

  it("aplicar un horario distinto marca el chip en naranja, suma «1 distinto» y avisa", async () => {
    montar();
    await agregar("YUNDA");

    const popover = await escribir("YUNDA", "10:00", "18:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));

    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();
    expect(chip(1)).toHaveAttribute("data-excepcion-horario", "true");
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00–18H00");
    expect(barra()).toHaveTextContent("1 distinto");
    expect(toast.exito).toHaveBeenCalledWith("🕘 Horario de YUNDA actualizado");
  });

  it("los atajos llenan los campos sin aplicar; Escape y el clic afuera no guardan", async () => {
    montar();
    await agregar("YUNDA");

    await userEvent.click(botonHorario("YUNDA"));
    let popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByRole("button", { name: "20H00–04H00" }));
    expect(within(popover).getByLabelText(/Inicio de/)).toHaveValue("20:00");
    expect(within(popover).getByLabelText(/Fin de/)).toHaveValue("04:00");
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00–16H00");

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();

    await userEvent.click(botonHorario("YUNDA"));
    popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByRole("button", { name: "20H00–04H00" }));
    await userEvent.click(document.body);
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00–16H00");
    expect(chip(1)).not.toHaveAttribute("data-excepcion-horario");
  });

  it("Enter aplica desde los campos", async () => {
    montar();
    await agregar("YUNDA");

    await escribir("YUNDA", "10:00", "18:00");
    await userEvent.keyboard("{Enter}");
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00–18H00");
  });

  it("«Usar horario del operativo» y aplicar el mismo horario quitan la excepción", async () => {
    montar();
    await agregar("YUNDA");

    let popover = await escribir("YUNDA", "10:00", "18:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(chip(1)).toHaveAttribute("data-excepcion-horario", "true");

    await userEvent.click(botonHorario("YUNDA"));
    popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByRole("button", { name: "Usar horario del operativo" }));
    expect(chip(1)).not.toHaveAttribute("data-excepcion-horario");
    expect(barra()).not.toHaveTextContent("distinto");

    // Con el horario del operativo, el enlace no se muestra (ni apagado).
    await userEvent.click(botonHorario("YUNDA"));
    popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    expect(within(popover).queryByRole("button", { name: "Usar horario del operativo" })).toBeNull();
    await userEvent.keyboard("{Escape}");

    popover = await escribir("YUNDA", "10:00", "18:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    popover = await escribir("YUNDA", "08:00", "16:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(chip(1)).not.toHaveAttribute("data-excepcion-horario");
  });

  it("cambiar el horario del operativo no pisa las excepciones, aunque se escriba tecla a tecla", async () => {
    montar();
    await agregar("YUNDA");
    await agregar("AGUIRRE");
    const popover = await escribir("YUNDA", "10:00", "18:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));

    const fin = screen.getByLabelText("Hora de fin");
    await userEvent.clear(fin);
    await userEvent.type(fin, "16:30");

    expect(botonHorario("AGUIRRE")).toHaveTextContent("08H00–16H30");
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00–18H00");
    expect(chip(1)).toHaveAttribute("data-excepcion-horario", "true");
    expect(toast.info).toHaveBeenCalledTimes(1);
    expect(toast.info).toHaveBeenCalledWith("1 persona mantiene su horario distinto");
  });

  it("fin igual al inicio no aplica y lo dice en rojo", async () => {
    montar();
    await agregar("YUNDA");

    const popover = await escribir("YUNDA", "10:00", "10:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent("El fin debe ser distinto al inicio.");
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00–16H00");
  });

  it("un horario que choca con otro operativo de ese día no aplica", async () => {
    montar();
    await agregar("AGUIRRE");

    const popover = await escribir("AGUIRRE", "14:00", "20:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent("Tiene otro operativo de 18H00 a 22H00");
    expect(botonHorario("AGUIRRE")).toHaveTextContent("08H00–16H00");
    expect(toast.exito).not.toHaveBeenCalled();
  });

  it("sin desborde: título corto con el nombre completo en el title y pie en dos filas", async () => {
    render(
      <Arnes
        configuracion={OCHO[0].configuracion}
        candidatos={[{ ...persona(7, "VELASQUEZ ARIAS", "OPERATIVOS"), nombres: "CHRISTIAN GUSTAVO" }]}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Agregar a VELASQUEZ ARIAS CHRISTIAN GUSTAVO" }));
    await userEvent.click(botonHorario("VELASQUEZ"));

    const titulo = screen.getByText("Horario de VELASQUEZ CHRISTIAN");
    expect(titulo).toHaveAttribute("title", "VELASQUEZ ARIAS CHRISTIAN GUSTAVO");
    expect(titulo).toHaveClass("truncate");
    const popover = screen.getByRole("dialog", { name: "Horario de VELASQUEZ CHRISTIAN" });
    expect(popover).toHaveClass("w-[340px]", "overflow-hidden", "box-border");
    const botones = popover.querySelector("[data-fila-botones]") as HTMLElement;
    expect(botones).toHaveClass("justify-end", "border-t");
    expect(within(botones).getAllByRole("button").map((b) => b.textContent)).toEqual(["Cancelar", "Aplicar"]);
    expect(popover.querySelector("[data-fila-usar-base]")).toBeNull();

    // Con excepción, el enlace va en su propia fila, encima de los botones.
    await userEvent.click(within(popover).getByRole("button", { name: "20H00–04H00" }));
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    await userEvent.click(botonHorario("VELASQUEZ"));
    const fila = screen.getByRole("dialog", { name: /Horario de VELASQUEZ/ }).querySelector("[data-fila-usar-base]") as HTMLElement;
    expect(within(fila).getByRole("button", { name: "Usar horario del operativo" })).toBeInTheDocument();
  });

  it("el popover flota en un portal fijo y, con el chip al borde derecho, queda dentro de la ventana", async () => {
    montar();
    await agregar("YUNDA");
    const boton = botonHorario("YUNDA");
    const ancho = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(340);
    vi.spyOn(boton, "getBoundingClientRect").mockReturnValue({
      left: 1250, right: 1350, top: 400, bottom: 422, width: 100, height: 22, x: 1250, y: 400, toJSON: () => ({}),
    } as DOMRect);
    const anchoVentana = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1366 });
    try {
      await userEvent.click(boton);
      const marco = document.querySelector("[data-popover-horario]") as HTMLElement;
      expect(marco.parentElement).toBe(document.body);
      expect(marco.style.position).toBe("fixed");
      expect(parseFloat(marco.style.left) + 340).toBeLessThanOrEqual(1366 - 8);
      expect(parseFloat(marco.style.top)).toBe(426);
    } finally {
      ancho.mockRestore();
      Object.defineProperty(window, "innerWidth", { configurable: true, value: anchoVentana });
    }
  });

  it("Escape y Cancelar devuelven el foco al botón de horario del chip", async () => {
    montar();
    await agregar("YUNDA");

    await userEvent.click(botonHorario("YUNDA"));
    expect(screen.getByLabelText(/Inicio de YUNDA/)).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(botonHorario("YUNDA")).toHaveFocus();

    await userEvent.click(botonHorario("YUNDA"));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();
    expect(botonHorario("YUNDA")).toHaveFocus();
  });

  it("solo un popover a la vez: abrir otro horario cierra el anterior", async () => {
    montar();
    await agregar("YUNDA");
    await agregar("AGUIRRE");

    await userEvent.click(botonHorario("YUNDA"));
    await userEvent.click(botonHorario("AGUIRRE"));
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();
    expect(screen.getByRole("dialog", { name: /Horario de AGUIRRE/ })).toBeInTheDocument();
  });

  it("al registrar viaja el horario de cada persona: el del operativo y la excepción", async () => {
    const alGuardar = vi.fn();
    montar({
      alGuardar,
      valores: { zonalesIds: [1], punto: "4", tiposControlIds: [30], institucionesIds: [374], tipoTransporte: "PROPIOS_MEDIOS" },
    });
    await agregar("YUNDA");
    await agregar("AGUIRRE");
    const popover = await escribir("YUNDA", "10:00", "18:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));

    await userEvent.click(registrar());
    await vi.waitFor(() => expect(alGuardar).toHaveBeenCalled());
    const enviado = alGuardar.mock.calls[0][0] as PersonaAgregada[];
    expect(enviado.map(({ funcionarioId, horaInicio, horaFin }) => ({ funcionarioId, horaInicio, horaFin }))).toEqual([
      { funcionarioId: 1, horaInicio: "10:00", horaFin: "18:00" },
      { funcionarioId: 2, horaInicio: "08:00", horaFin: "16:00" },
    ]);
  });
});


describe("Aviso de carga alta (2026-11-25, PLAN-aviso-carga-alta)", () => {
  const ocupadoMañana = [
    { ajeno: false as const, identificador: "OCF-001-25-NOV-2026", formulario: { numero: 1, codigo: "FIJOS" }, horaInicio: "08:00", horaFin: "16:00", zonal: null, punto: null },
  ];
  const candidatos = [
    persona(10, "ALTO", "OPERATIVOS", { indiceCarga: 9, cuotaJusta: 6, nivelEquidad: "ENCIMA", operativosAsignados: 5 }),
    persona(11, "UNO", "OPERATIVOS", { indiceCarga: 2, operativosAsignados: 1 }),
    persona(12, "DOS", "OPERATIVOS", { indiceCarga: 3 }),
    persona(13, "TRES", "OPERATIVOS", { indiceCarga: 1 }),
    persona(14, "CUATRO", "OPERATIVOS", { indiceCarga: 4 }),
    persona(15, "OCUPADO", "OPERATIVOS", { indiceCarga: 0.5, operativosDelDia: ocupadoMañana }),
    persona(16, "OTRA", "INSTRUCCION", { indiceCarga: 0.2 }),
    persona(17, "MAYOR", "OPERATIVOS", { indiceCarga: 10, nivelEquidad: "ENCIMA" }),
    persona(18, "MEDIO", "OPERATIVOS", { indiceCarga: 6, nivelEquidad: "EQUILIBRADO" }),
  ];
  const montar = (
    lista: PersonaElegible[] = candidatos,
    alGuardar?: (personal: PersonaAgregada[], valores?: ValoresOperativo) => void,
    valores: Partial<ValoresOperativo> = {},
  ) =>
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={lista}
        alGuardar={alGuardar}
        valores={{ horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" }, ...valores }}
      />,
    );
  const agregar = (apellido: string) =>
    userEvent.click(screen.getByRole("button", { name: `Agregar a ${apellido} PRUEBA UNO` }));
  const modal = () => screen.getByRole("dialog", { name: "ALTO PRUEBA UNO tiene carga alta" });
  const alternativas = () =>
    [...modal().querySelectorAll("[data-alternativa]")].map((fila) => fila.getAttribute("data-alternativa"));
  const seleccionados = () =>
    [...document.querySelectorAll("[data-seleccionado]")].map((chip) => chip.getAttribute("data-seleccionado"));

  beforeEach(() => {
    vi.spyOn(toast, "exito").mockReturnValue(undefined);
    vi.spyOn(toast, "advertencia").mockReturnValue(0);
  });

  it("la lista y el botón dicen «Carga baja · media · alta»", () => {
    montar();
    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(lista.querySelector('[data-persona="10"]')).toHaveTextContent("Carga alta");
    expect(lista.querySelector('[data-persona="18"]')).toHaveTextContent("Carga media");
    expect(lista.querySelector('[data-persona="11"]')).toHaveTextContent("Carga baja");
    expect(screen.getByRole("button", { name: /Ver reparto de carga/ })).toHaveTextContent(/baja.*media.*alta/);
  });

  it("el modal: cabecera, tarjeta de la persona y alternativas del mismo puesto, disponibles y por índice", async () => {
    montar();
    await agregar("ALTO");

    expect(within(modal()).getByText("CARGA ALTA · UNIDAD DE OPERATIVOS")).toBeInTheDocument();
    const tarjeta = modal().querySelector("[data-tarjeta-carga]") as HTMLElement;
    expect(tarjeta).toHaveTextContent("Índice 9 · cuota justa del puesto 6");
    expect(tarjeta).toHaveTextContent("5 operativos esta semana");
    expect(tarjeta).toHaveTextContent("1,5× la cuota justa");
    expect(tarjeta).toHaveTextContent("Carga alta");
    expect(within(modal()).getByText("Con menos carga y disponibles en 08H00–16H00")).toBeInTheDocument();
    // Sin OCUPADO (se cruza), OTRA (otro puesto) ni MAYOR (más índice); de menor a mayor, tres.
    expect(alternativas()).toEqual(["13", "11", "12"]);
    const primera = modal().querySelector('[data-alternativa="13"]') as HTMLElement;
    expect(primera).toHaveTextContent("Sugerido");
    expect(within(modal()).getByRole("button", { name: /Ver reparto de carga \(2 más\)/ })).toBeInTheDocument();
    expect(seleccionados()).toEqual([]);
  });

  it("las alternativas no repiten a quien ya está seleccionado", async () => {
    montar();
    await agregar("UNO");
    await agregar("ALTO");
    expect(alternativas()).toEqual(["13", "12", "14"]);
  });

  it("«Agregar en su lugar» agrega a la alternativa y no a la persona de carga alta", async () => {
    montar();
    await agregar("ALTO");
    await userEvent.click(within(modal()).getByRole("button", { name: "Agregar a TRES PRUEBA UNO en lugar de ALTO PRUEBA UNO" }));

    expect(screen.queryByRole("dialog", { name: /tiene carga alta/ })).toBeNull();
    expect(seleccionados()).toEqual(["13"]);
    expect(botonDeHorarioDe("TRES")).toHaveTextContent("08H00–16H00");
    expect(toast.exito).toHaveBeenCalledWith("✓ TRES agregado en lugar de ALTO");
  });

  it("«Agregar igual» agrega a la persona y deja la nota con el motivo, que viaja al registrar", async () => {
    const alGuardar = vi.fn();
    montar(candidatos, alGuardar, {
      zonalesIds: [1], punto: "4", tiposControlIds: [30], institucionesIds: [374], tipoTransporte: "COMPLETO",
    });
    await agregar("ALTO");
    await userEvent.type(within(modal()).getByLabelText(/Si lo agrega igual, motivo/), "conoce el sector");
    await userEvent.click(within(modal()).getByRole("button", { name: "Agregar a ALTO igual" }));

    expect(seleccionados()).toEqual(["10"]);
    expect(toast.advertencia).toHaveBeenCalledWith("⚠ ALTO agregado con carga alta");
    const nota = "Agregado con carga alta: ALTO PRUEBA UNO · índice 9 · cuota 6 · Motivo: conoce el sector";
    expect(screen.getByText(nota)).toBeInTheDocument();

    await userEvent.click(registrar());
    await vi.waitFor(() => expect(alGuardar).toHaveBeenCalled());
    expect((alGuardar.mock.calls[0][1] as ValoresOperativo).observaciones).toContain(nota);
  });

  it("sin motivo la nota lleva igual la persona, el índice y la cuota; al quitarla sale la nota", async () => {
    montar();
    await agregar("ALTO");
    await userEvent.click(within(modal()).getByRole("button", { name: "Agregar a ALTO igual" }));
    const nota = "Agregado con carga alta: ALTO PRUEBA UNO · índice 9 · cuota 6";
    expect(screen.getByText(nota)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Quitar a ALTO PRUEBA UNO de los seleccionados" }));
    expect(screen.queryByText(nota)).toBeNull();
  });

  it("no aparece con «Carga media» ni «Carga baja», ni con «Completar»", async () => {
    montar();
    await agregar("MEDIO");
    await agregar("UNO");
    expect(screen.queryByRole("dialog", { name: /tiene carga alta/ })).toBeNull();
    expect(seleccionados()).toEqual(["18", "11"]);

    cleanup();
    montar([candidatos[0], candidatos[1]]);
    await userEvent.click(screen.getByRole("button", { name: /Completar con 2 de menor carga/ }));
    expect(screen.queryByRole("dialog", { name: /tiene carga alta/ })).toBeNull();
    expect(seleccionados()).toEqual(["11", "10"]);
  });

  it("sin alternativas lo dice; Escape cancela sin agregar a nadie", async () => {
    montar([candidatos[0], candidatos[5], candidatos[6]]);
    await agregar("ALTO");
    expect(within(modal()).getByText("No hay otras personas disponibles del mismo puesto en ese horario")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /tiene carga alta/ })).toBeNull();
    expect(seleccionados()).toEqual([]);
  });

  it("el mismo modal desde el cajón «Reparto de carga», y «Ver reparto de carga» abre el cajón", async () => {
    montar();
    await agregar("ALTO");
    await userEvent.click(within(modal()).getByRole("button", { name: /Ver reparto de carga \(2 más\)/ }));
    const cajon = screen.getByRole("dialog", { name: "Reparto de carga" });
    expect(screen.queryByRole("dialog", { name: /tiene carga alta/ })).toBeNull();
    expect(within(cajon).getByText(/Carga alta · \+3 sobre la cuota/)).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Agregar a ALTO PRUEBA UNO" }));
    expect(modal()).toBeInTheDocument();
  });
});
