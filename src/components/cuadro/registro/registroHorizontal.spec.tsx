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
import { nombreTipoTransporte } from "../../../utils/tipoTransporte.util.ts";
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
  // Desde el 2026-12-04 (migración 20261204120000) Limpiaparabrisas es el 2 y sugiere «Vehículo de otra
  // institución»; PMO pasó al 3.
  {
    nombre: "2 Limpiaparabrisas",
    configuracion: matriz({ nombreCorto: "Limpiaparabrisas", transporteSugerido: "OTRA_INSTITUCION" }),
  },
  { nombre: "3 PMO", configuracion: matriz({ nombreCorto: "PMO", conductorNocturno: true }) },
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
  /** Un código por persona (la patrulla 5/6): el personal sigue siendo obligatorio (2026-12-08). */
  unCodigoPorPersona?: boolean;
  /** Patrulla (el 4): con un solo código, se registra sin personal (2026-12-08). */
  esPatrulla?: boolean;
}> = ({ configuracion, valores, candidatos = [], clave = "FORM", conTramites = false, alGuardar, unCodigoPorPersona = false, esPatrulla = false }) => {
  const [personal, setPersonal] = useState<PersonaAgregada[]>([]);
  const base = catalogosDe(configuracion);
  const catalogos = {
    ...base,
    esPatrulla: esPatrulla || unCodigoPorPersona,
    variosPorPersona: base.variosPorPersona || unCodigoPorPersona,
  };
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
    // 2026-11-26: la sección «1 Horario» tiene su propio `id` (`s-h`).
    const horario = document.getElementById("s-h") as HTMLElement;
    expect(horario).toHaveFocus();
    expect(horario).toHaveClass("ring-4");
  });

  it("con el horario puesto, el primer pendiente pasa a Datos y lo nombra", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);

    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));

    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;
    // El paso hecho lleva el ✓ en su punto y «(completo)» para el lector de pantalla.
    expect(barra).toHaveTextContent("✓Horario (completo)");
    expect(within(barra).queryByRole("button", { name: /^Horario/ })).toBeNull();
    expect(within(barra).getByRole("button", { name: "Datos · falta zonal" })).toBeInTheDocument();
  });

  it("los atajos de horario copian el horario y el Id que se asignará se ve en todos", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);

    // En el encabezado de «1 Horario» y en el resumen de la barra.
    // En el encabezado (con la fecha resaltada, 2026-12-01) y en la barra.
    expect(await screen.findByTestId("vista-previa-id")).toHaveTextContent("OCF-002-25-NOV-2026");
    expect(screen.getByTestId("vista-previa-id").querySelector("[data-id-fecha]")).toHaveTextContent("25-NOV-2026");
    expect(screen.getByText("OCF-002-25-NOV-2026")).toBeInTheDocument();
    // La barra inferior repite la jornada en su chip navy (2026-12-01).
    expect(document.querySelector("[data-chip-jornada]")).toHaveTextContent("Jornada 25/11/2026");
    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));
    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("08H00");
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("16H00");
  });
});

describe("Transporte inicial = el sugerido de la matriz (2026-11-24, ajustes F1)", () => {
  it.each(OCHO)("$nombre: el selector abre en el sugerido", ({ configuracion }) => {
    render(<Arnes configuracion={configuracion} />);

    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent(
      nombreTipoTransporte(configuracion.transporteSugerido),
    );
  });

  it("2 Limpiaparabrisas: viene en «Vehículo de otra institución (sugerido)», con su chip y su nota, y se puede cambiar (2026-12-04)", async () => {
    render(<Arnes configuracion={OCHO[1].configuracion} />);
    const selector = screen.getByRole("combobox", { name: /Transporte requerido/ });

    expect(selector).toHaveTextContent("Vehículo de otra institución");
    expect(screen.getByText("Sugerido: Vehículo de otra institución")).toBeInTheDocument();
    expect(
      screen.getByText("No se solicita vehículo a la DAF: va en el vehículo de otra institución."),
    ).toBeInTheDocument();

    await userEvent.click(selector);
    expect(screen.getByRole("option", { name: /Vehículo de otra institución.*\(sugerido\)/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: /^Propios medios/ }));
    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent("Propios medios");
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

    const encabezado = document.getElementById("s-h") as HTMLElement;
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

  it("el personal se bloquea hasta elegir el tipo y cada tarjeta de zona da su Id", async () => {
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

    expect(screen.getByText("Elija el tipo de personal (arriba, en Horario) para ver a quién puede asignar.")).toBeInTheDocument();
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
    render(<Arnes configuracion={OCHO[2].configuracion} />);

    expect(screen.getByRole("combobox", { name: /Transporte requerido/ })).toHaveTextContent("Propios medios");
    await userEvent.click(screen.getByRole("button", { name: "20H00 a 04H00" }));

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
    expect(within(lista).getByText("Ocupado 08H00 a 16H00")).toBeInTheDocument();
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
    // Cada número con su punto y su texto en el color del nivel (carga circular, 2026-11-27).
    expect(screen.getByRole("button", { name: /Ver reparto de carga/ })).toHaveTextContent(
      "0 baja1 media1 alta",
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
    expect(within(bloque).getByText("08H00 a 16H00")).toBeInTheDocument();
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
    // En carga alta, cuánto pasa de la cuota (carga circular, 2026-11-27).
    expect(within(cajon).getByText("Carga alta · +3")).toBeInTheDocument();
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
      "Horario del operativo: 08H00 a 16H00 · se aplica a todos; las excepciones van en naranja",
    );
    const boton = botonHorario("YUNDA");
    expect(boton).toHaveTextContent("🕘08H00 a 16H00▾");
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
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00 a 18H00");
    expect(barra()).toHaveTextContent("1 distinto");
    expect(toast.exito).toHaveBeenCalledWith("🕘 Horario de YUNDA actualizado");
  });

  it("los atajos llenan los campos sin aplicar; Escape y el clic afuera no guardan", async () => {
    montar();
    await agregar("YUNDA");

    await userEvent.click(botonHorario("YUNDA"));
    let popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByRole("button", { name: "20H00 a 04H00" }));
    expect(within(popover).getByLabelText(/Inicio de/)).toHaveValue("20H00");
    expect(within(popover).getByLabelText(/Fin de/)).toHaveValue("04H00");
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00 a 16H00");

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();

    await userEvent.click(botonHorario("YUNDA"));
    popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByRole("button", { name: "20H00 a 04H00" }));
    await userEvent.click(document.body);
    expect(screen.queryByRole("dialog", { name: /Horario de YUNDA/ })).toBeNull();
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00 a 16H00");
    expect(chip(1)).not.toHaveAttribute("data-excepcion-horario");
  });

  it("Enter aplica desde los campos", async () => {
    montar();
    await agregar("YUNDA");

    await escribir("YUNDA", "10:00", "18:00");
    await userEvent.keyboard("{Enter}");
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00 a 18H00");
  });

  it("Enter aplica una hora escrita en 24 h sin separador («13», «2030»; 2026-12-03)", async () => {
    montar();
    await agregar("YUNDA");

    await escribir("YUNDA", "13", "2030");
    await userEvent.keyboard("{Enter}");
    expect(botonHorario("YUNDA")).toHaveTextContent("13H00 a 20H30");
  });

  it("elegir en el selector de hora no cierra el popover de la persona (2026-12-02)", async () => {
    montar();
    await agregar("YUNDA");

    await userEvent.click(botonHorario("YUNDA"));
    const popover = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
    await userEvent.click(within(popover).getByLabelText(/Fin de/));
    const selector = screen.getByRole("dialog", { name: /Elegir Fin de/ });
    await userEvent.click(within(within(selector).getByRole("listbox", { name: "Hora" })).getByRole("option", { name: "18" }));
    // En 24 h (2026-12-03) elegir los minutos cierra el selector; el popover de la persona sigue abierto.
    await userEvent.click(within(within(selector).getByRole("listbox", { name: "Minutos" })).getByRole("option", { name: "00" }));
    expect(screen.queryByRole("dialog", { name: /Elegir Fin de/ })).toBeNull();

    expect(screen.getByRole("dialog", { name: /Horario de YUNDA/ })).toBeInTheDocument();
    expect(within(popover).getByLabelText(/Fin de/)).toHaveValue("18H00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00 a 18H00");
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

    expect(botonHorario("AGUIRRE")).toHaveTextContent("08H00 a 16H30");
    expect(botonHorario("YUNDA")).toHaveTextContent("10H00 a 18H00");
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
    expect(botonHorario("YUNDA")).toHaveTextContent("08H00 a 16H00");
  });

  it("un horario que choca con otro operativo de ese día no aplica", async () => {
    montar();
    await agregar("AGUIRRE");

    const popover = await escribir("AGUIRRE", "14:00", "20:00");
    await userEvent.click(within(popover).getByRole("button", { name: "Aplicar" }));
    expect(within(popover).getByRole("alert")).toHaveTextContent("Tiene otro operativo de 18H00 a 22H00");
    expect(botonHorario("AGUIRRE")).toHaveTextContent("08H00 a 16H00");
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
    // El popover del DS (330 px, nunca más ancho que la ventana) con los botones en su pie.
    expect(popover).toHaveClass("ds-popover");
    const botones = popover.querySelector(".ds-capa-pie") as HTMLElement;
    expect(within(botones).getAllByRole("button").map((b) => b.textContent)).toEqual(["Cancelar", "Aplicar"]);
    expect(popover.querySelector("[data-fila-usar-base]")).toBeNull();

    // Con excepción, el enlace va en su propia fila, encima de los botones.
    await userEvent.click(within(popover).getByRole("button", { name: "20H00 a 04H00" }));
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
      const marco = screen.getByRole("dialog", { name: /Horario de YUNDA/ });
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
  /** 2026-11-26: la lista va paginada de 6; avanza hasta la página donde está esa persona. */
  const mostrar = async (apellido: string) => {
    const nombre = new RegExp(`a ${apellido} PRUEBA UNO$`);
    while (!screen.queryByRole("button", { name: nombre })) {
      await userEvent.click(
        within(screen.getByRole("navigation", { name: "Paginación" })).getByRole("button", { name: "Página siguiente" }),
      );
    }
  };
  const agregar = async (apellido: string) => {
    await mostrar(apellido);
    await userEvent.click(screen.getByRole("button", { name: `Agregar a ${apellido} PRUEBA UNO` }));
  };
  const modal = () => screen.getByRole("dialog", { name: "ALTO PRUEBA UNO tiene carga alta" });
  const alternativas = () =>
    [...modal().querySelectorAll("[data-alternativa]")].map((fila) => fila.getAttribute("data-alternativa"));
  const seleccionados = () =>
    [...document.querySelectorAll("[data-seleccionado]")].map((chip) => chip.getAttribute("data-seleccionado"));

  beforeEach(() => {
    vi.spyOn(toast, "exito").mockReturnValue(undefined);
    vi.spyOn(toast, "advertencia").mockReturnValue(0);
  });

  it("la lista y el botón dicen «Carga baja · media · alta»", async () => {
    montar();
    const lista = document.querySelector("[data-lista-personal]") as HTMLElement;
    expect(lista.querySelector('[data-persona="18"]')).toHaveTextContent("Carga media");
    expect(lista.querySelector('[data-persona="11"]')).toHaveTextContent("Carga baja");
    expect(screen.getByRole("button", { name: /Ver reparto de carga/ })).toHaveTextContent(/baja.*media.*alta/);
    // 2026-11-26: ALTO (índice 9) cae en la página 2 de la lista paginada.
    await mostrar("ALTO");
    expect(lista.querySelector('[data-persona="10"]')).toHaveTextContent("Carga alta");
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
    expect(within(modal()).getByText("Con menos carga y disponibles en 08H00 a 16H00")).toBeInTheDocument();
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
    expect(botonDeHorarioDe("TRES")).toHaveTextContent("08H00 a 16H00");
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
    expect(within(cajon).getByText(/Carga alta · \+3/)).toBeInTheDocument();

    await userEvent.click(within(cajon).getByRole("button", { name: "Agregar a ALTO PRUEBA UNO" }));
    expect(modal()).toBeInTheDocument();
  });
});

describe("Paginación de la lista de personal (2026-11-26, PLAN-registro-paginacion-personal)", () => {
  const HORARIO = { horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } };
  /** `cuantas` personas de un área, con índices crecientes desde `indice`. */
  const varias = (desde: number, cuantas: number, area: AreaPersonal, indice: number, prefijo = "AP") =>
    Array.from({ length: cuantas }, (_, i) =>
      persona(desde + i, `${prefijo}${String(desde + i).padStart(2, "0")}`, area, { indiceCarga: indice + i * 0.1 }),
    );
  const paginador = () => screen.getByRole("navigation", { name: "Paginación" });
  const idsVisibles = () =>
    [...(document.querySelector("[data-lista-personal]") as HTMLElement).querySelectorAll("[data-persona]")].map(
      (fila) => Number(fila.getAttribute("data-persona")),
    );

  it("38 personas: 7 páginas de 6, «Mostrando 7–12 de 38» en la 2 y sin scroll interno", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} candidatos={varias(1, 38, "OPERATIVOS", 1)} valores={HORARIO} />);

    expect(idsVisibles()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(paginador()).toHaveTextContent("Mostrando 1–6 de 38");
    expect(Number(within(paginador()).getByLabelText("Página").getAttribute("max"))).toBeGreaterThanOrEqual(7);
    expect(document.querySelector("[data-lista-personal]")?.className).not.toMatch(/overflow-auto|max-h-/);

    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "2");
    expect(paginador()).toHaveTextContent("Mostrando 7–12 de 38");
    expect(idsVisibles()).toEqual([7, 8, 9, 10, 11, 12]);
    expect(within(paginador()).getByLabelText("Página")).toHaveValue(2);
  });

  it("buscar y «Ver solo» vuelven a la página 1", async () => {
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={[...varias(1, 10, "INSTRUCCION", 1, "IN"), ...varias(20, 10, "OPERATIVOS", 1, "OP")]}
        valores={HORARIO}
      />,
    );

    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "2");
    expect(paginador()).toHaveTextContent("Mostrando 7–12 de 20");
    await userEvent.type(screen.getByLabelText("Buscar personal"), "op");
    expect(paginador()).toHaveTextContent("Mostrando 1–6 de 10");

    await userEvent.clear(screen.getByLabelText("Buscar personal"));
    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "3");
    expect(paginador()).toHaveTextContent("Mostrando 13–18 de 20");
    await userEvent.click(screen.getByRole("button", { name: /Unidad de Operativos 10/ }));
    expect(paginador()).toHaveTextContent("Mostrando 1–6 de 10");
    expect(idsVisibles()).toEqual([20, 21, 22, 23, 24, 25]);
  });

  it("un puesto que sigue en la página siguiente repite su encabezado con «(cont.)»", async () => {
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={[...varias(1, 4, "INSTRUCCION", 1, "IN"), ...varias(20, 5, "OPERATIVOS", 1, "OP")]}
        valores={HORARIO}
      />,
    );

    expect(document.querySelector("[data-continuacion]")).toBeNull();
    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "2");
    const encabezado = document.querySelector('[data-grupo="OPERATIVOS"]') as HTMLElement;
    expect(encabezado).toHaveAttribute("data-continuacion", "true");
    expect(encabezado).toHaveTextContent("Unidad de Operativos (cont.)");
    // El encabezado conserva los datos del puesto entero, no los de la página.
    expect(encabezado).toHaveTextContent("· 5 · 5 disponibles");
    expect(idsVisibles()).toEqual([22, 23, 24]);
  });

  it("«Completar con menor carga» toma personas de otras páginas", async () => {
    // Instrucción (6, índice alto) llena la página 1; los de menor carga están en la 2.
    render(
      <Arnes
        configuracion={OCHO[3].configuracion}
        candidatos={[...varias(1, 6, "INSTRUCCION", 9, "IN"), ...varias(20, 6, "OPERATIVOS", 1, "OP")]}
        valores={HORARIO}
      />,
    );

    expect(idsVisibles()).toEqual([1, 2, 3, 4, 5, 6]);
    await userEvent.click(screen.getByRole("button", { name: "Completar con 4 de menor carga" }));
    const bloque = document.querySelector("[data-bloque-seleccionados]") as HTMLElement;
    expect(bloque).toHaveTextContent("Seleccionados (4)");
    expect([...bloque.querySelectorAll("[data-seleccionado]")].map((chip) => chip.getAttribute("data-seleccionado"))).toEqual(
      ["20", "21", "22", "23"],
    );
    // Completar no cambia la página.
    expect(paginador()).toHaveTextContent("Mostrando 1–6 de 12");
  });

  it("agregar en la página 2 no vuelve a la 1 y el agregado se ve en los chips", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} candidatos={varias(1, 14, "OPERATIVOS", 1)} valores={HORARIO} />);

    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "2");
    await userEvent.click(screen.getByRole("button", { name: "Agregar a AP08 PRUEBA UNO" }));
    expect(paginador()).toHaveTextContent("Mostrando 7–12 de 14");
    expect(document.querySelector("[data-bloque-seleccionados]")).toHaveTextContent("Seleccionados (1)");

    await userEvent.clear(within(paginador()).getByLabelText("Página"));
    await userEvent.type(within(paginador()).getByLabelText("Página"), "1");
    expect(document.querySelector('[data-seleccionado="8"]')).not.toBeNull();
  });

  it("bajo 900 px, una columna: 3 personas por página", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((consulta: string) => ({
      matches: false,
      media: consulta,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    try {
      render(<Arnes configuracion={OCHO[0].configuracion} candidatos={varias(1, 10, "OPERATIVOS", 1)} valores={HORARIO} />);
      expect(idsVisibles()).toEqual([1, 2, 3]);
      expect(paginador()).toHaveTextContent("Mostrando 1–3 de 10");
    } finally {
      window.matchMedia = original;
    }
  });
});

describe("Registro en dos columnas (2026-11-26, PLAN-registro-dos-columnas)", () => {
  const HORARIO = { horarioOperativo: { horaInicio: "08:00", horaFin: "16:00" } };

  it("grilla minmax(0,1fr) 440px desde 1300 px y una columna por debajo, en el orden pedido", () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);

    const grilla = document.querySelector("[data-grilla-registro]") as HTMLElement;
    expect(grilla).toHaveClass("grid-cols-1", "min-[1300px]:grid-cols-[minmax(0,1fr)_440px]", "gap-3", "items-start");
    const izquierda = grilla.querySelector('[data-columna="izquierda"]') as HTMLElement;
    const derecha = grilla.querySelector('[data-columna="derecha"]') as HTMLElement;
    const secciones = (columna: HTMLElement) =>
      [...columna.querySelectorAll(":scope > section, :scope > [id]")].map((s) => s.getAttribute("aria-label"));
    expect(secciones(izquierda)).toEqual(["1 · Horario", "3 · Personal"]);
    expect(secciones(derecha)).toEqual(["2 · Datos del operativo", "4 · Transporte", "5 · Observaciones"]);
    // Con una columna, el orden del DOM es el de lectura: Horario, Personal, Datos, Transporte, Observaciones.
    const orden = [...grilla.querySelectorAll("section[aria-label]")]
      .map((s) => s.getAttribute("aria-label"))
      .filter((nombre) => /^\d · /.test(nombre ?? ""));
    expect(orden).toEqual(["1 · Horario", "3 · Personal", "2 · Datos del operativo", "4 · Transporte", "5 · Observaciones"]);
  });

  it("Datos del operativo: los cuatro campos en una grilla de 2 × 2 sin desbordes", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);
    await screen.findAllByText("OCF-002-25-NOV-2026");

    const datos = screen.getByRole("region", { name: "2 · Datos del operativo" });
    const grilla = datos.querySelector("[data-datos-2x2]") as HTMLElement;
    expect(grilla).toHaveClass("grid-cols-[minmax(0,1fr)_minmax(0,1fr)]", "[&>*]:min-w-0");
    expect(within(datos).getByText("Zonales")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "1 · Horario" })).queryByText("Zonales")).toBeNull();
  });

  it("form. 8: tipo de personal en Horario, nota por zona y zonas como tarjetas", async () => {
    vi.mocked(OperativoService.proximoIdentificador).mockResolvedValue({
      prefijo: "IG",
      siguiente: 1,
      identificador: "IG-001-25-NOV-2026",
    });
    render(<Arnes configuracion={OCHO[7].configuracion} candidatos={[persona(1, "CAIZA", "GENERAL")]} valores={HORARIO} />);

    const horario = screen.getByRole("region", { name: "1 · Horario" });
    const tipo = within(horario).getByRole("radiogroup", { name: "Tipo de personal" });
    expect(within(tipo).getAllByRole("radio")).toHaveLength(2);
    expect(tipo.querySelector(".grid")).toHaveClass("min-[700px]:grid-cols-2");

    const datos = screen.getByRole("region", { name: "2 · Datos del operativo" });
    expect(datos.querySelector("[data-nota-zonas]")).toHaveTextContent("se eligen por zona");
    expect(document.querySelector("[data-tabla-zonas]")).toBeNull();
    expect(within(datos).getAllByRole("region", { name: /^Zona \d/ })).toHaveLength(1);
    // Con una sola zona no se puede quitar.
    expect(within(datos).queryByRole("button", { name: "Quitar la zona 1" })).toBeNull();

    await userEvent.click(within(tipo).getByRole("radio", { name: /Inspector General/ }));
    await userEvent.click(within(datos).getByRole("button", { name: "+ Agregar zona" }));
    const zona2 = within(datos).getByRole("region", { name: "Zona 2" });
    expect(within(zona2).getByRole("combobox", { name: /^Zonal/ })).toBeInTheDocument();
    expect(within(zona2).getByRole("combobox", { name: /^Punto de encuentro/ })).toBeDisabled();
    expect(await within(zona2).findByText("IG-002")).toBeInTheDocument();

    await userEvent.click(within(datos).getByRole("button", { name: "Quitar la zona 2" }));
    expect(within(datos).getAllByRole("region", { name: /^Zona \d/ })).toHaveLength(1);
  });

  it("Cantidad por zona: contador − [n] + con extremos, escritura acotada y ↑/↓", async () => {
    render(<Arnes configuracion={OCHO[7].configuracion} valores={HORARIO} />);

    const zona = screen.getByRole("region", { name: "Zona 1" });
    const campo = within(zona).getByLabelText("Cantidad de la zona 1") as HTMLInputElement;
    const restar = within(zona).getByRole("button", { name: "Restar" });
    const sumar = within(zona).getByRole("button", { name: "Sumar" });
    expect(campo).toHaveValue(1);
    expect(restar).toBeDisabled();

    await userEvent.click(sumar);
    await userEvent.click(sumar);
    expect(campo).toHaveValue(3);
    await userEvent.click(restar);
    expect(campo).toHaveValue(2);

    // ↑/↓ del teclado.
    campo.focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(campo).toHaveValue(3);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(campo).toHaveValue(1);

    // Escribir fuera del rango: al salir se limita al máximo (50, D1 = A) y el «+» se apaga.
    await userEvent.clear(campo);
    await userEvent.type(campo, "80");
    await userEvent.tab();
    expect(campo).toHaveValue(50);
    expect(sumar).toBeDisabled();

    // Un valor inválido vuelve a 1.
    await userEvent.clear(campo);
    await userEvent.tab();
    expect(campo).toHaveValue(1);
    expect(within(zona).getByRole("button", { name: "Restar" })).toBeDisabled();
  });

  it("los chips de la barra llevan a la sección correcta y la resaltan", async () => {
    // Un código por persona: el paso Personal sigue pendiente y su chip lleva a la sección.
    render(<Arnes configuracion={OCHO[0].configuracion} unCodigoPorPersona />);
    const barra = () => document.querySelector("[data-barra-acciones]") as HTMLElement;

    await userEvent.click(within(barra()).getByRole("button", { name: "Horario" }));
    expect(document.getElementById("s-h")).toHaveFocus();
    expect(document.getElementById("s-h")).toHaveClass("ring-4");

    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));
    await userEvent.click(within(barra()).getByRole("button", { name: /^Datos/ }));
    expect(document.getElementById("s-d")).toHaveFocus();
    expect(document.getElementById("s-d")).toHaveAttribute("aria-label", "2 · Datos del operativo");

    await userEvent.click(within(barra()).getByRole("button", { name: /^Personal/ }));
    expect(document.getElementById("s-p")).toHaveFocus();
    expect(document.getElementById("s-p")).toHaveAttribute("aria-label", "3 · Personal");
    expect(document.getElementById("s-t")).toHaveAttribute("aria-label", "4 · Transporte");
  });
});


/*
  CARGA CIRCULAR (2026-11-27, plan `PLAN-carga-circular.md`): una persona de cada nivel. El anillo y el
  texto van en el color del nivel (el índice contra la cuota del puesto), la tarjeta dice cuántos
  operativos tiene esta semana y, ocupada, «Agregar» queda deshabilitado con su motivo.
*/
describe("Carga circular en las tarjetas del Registro", () => {
  const ocupadaMañana = [
    { ajeno: false, identificador: "OCF-001-25-NOV-2026", formulario: { numero: 1, codigo: "FIJOS" }, horaInicio: "08:00", horaFin: "16:00", zonal: null, punto: null },
  ];
  const candidatos = [
    persona(1, "BAJA", "OPERATIVOS", { indiceCarga: 2, cuotaJusta: 10, nivelEquidad: "DEBAJO", operativosAsignados: 1 }),
    persona(2, "MEDIA", "OPERATIVOS", { indiceCarga: 10.5, cuotaJusta: 10, nivelEquidad: "EQUILIBRADO", operativosAsignados: 2 }),
    persona(3, "ALTA", "OPERATIVOS", { indiceCarga: 15, cuotaJusta: 10, nivelEquidad: "ENCIMA", operativosAsignados: 4 }),
    persona(4, "OCUPADA", "OPERATIVOS", {
      indiceCarga: 9,
      cuotaJusta: 10,
      nivelEquidad: "EQUILIBRADO",
      operativosAsignados: 2,
      operativosDelDia: ocupadaMañana,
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
  const tarjeta = (id: number) =>
    document.querySelector(`[data-lista-personal] [data-persona="${id}"]`) as HTMLElement;

  it.each([
    [1, "baja", "Índice 2 · Carga baja", "1 op. esta semana"],
    [2, "media", "Índice 10,5 · Carga media", "2 op. esta semana"],
    [3, "alta", "Índice 15 · Carga alta", "4 op. esta semana"],
  ] as const)("persona %i: anillo y texto en el color de carga %s, con sus operativos", (id, nivel, ayuda, operativos) => {
    montar();

    const anillo = within(tarjeta(id)).getByRole("img", { name: ayuda });
    expect(anillo).toHaveClass("ds-carga-ring", `ds-carga-ring-${nivel}`);
    expect(anillo).toHaveAttribute("title", ayuda);
    const texto = within(tarjeta(id)).getByText(`Carga ${nivel}`);
    expect(texto).toHaveClass(`text-carga-${nivel}-texto`);
    expect(within(tarjeta(id)).getByText(operativos)).toBeInTheDocument();
  });

  it("ocupada: «Ocupado» en gris y «Agregar» deshabilitado con su motivo", () => {
    montar();

    expect(within(tarjeta(4)).getByText("Ocupado 08H00 a 16H00").closest(".badge")).toHaveClass("badge-ghost");
    expect(screen.getByRole("button", { name: "Agregar a OCUPADA PRUEBA UNO" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Agregar a BAJA PRUEBA UNO" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("el botón del reparto y la leyenda dicen los tres niveles en su color", () => {
    montar();

    const boton = screen.getByRole("button", { name: /Ver reparto de carga/ });
    expect(within(boton).getByText(/1 baja/)).toHaveClass("text-carga-baja-texto");
    expect(within(boton).getByText(/2 media/)).toHaveClass("text-carga-media-texto");
    expect(within(boton).getByText(/1 alta/)).toHaveClass("text-carga-alta-texto");
    const leyenda = document.querySelector("[data-leyenda-carga]") as HTMLElement;
    expect(leyenda).toHaveTextContent("Número del círculo = índice de carga de la semana · cuota justa del puesto 10");
  });

  it("el cajón del reparto ordena de menor a mayor índice y suma «· +X» en carga alta", async () => {
    montar();

    await userEvent.click(screen.getByRole("button", { name: /Ver reparto de carga/ }));
    const cajon = screen.getByRole("dialog", { name: "Reparto de carga" });
    const orden = [...cajon.querySelectorAll("[data-reparto-persona]")].map((fila) => fila.getAttribute("data-reparto-persona"));
    expect(orden).toEqual(["1", "4", "2", "3"]);
    expect(within(cajon).getByText("Carga alta · +5")).toHaveClass("text-carga-alta-texto");
    expect(within(cajon).getByText("4 op.")).toBeInTheDocument();
    expect(within(cajon).getByRole("img", { name: "Índice 15 · Carga alta" })).toHaveClass("ds-carga-ring-lg");
  });
});

describe("Horario en 24 h en el registro de operativo (2026-12-03)", () => {
  it("elegir 22 y 30 en Inicio guarda «22:30» sin AM/PM; «1830» en Fin guarda 18:30", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);
    const inicio = screen.getByLabelText("Hora de inicio");
    expect(inicio).toHaveAttribute("placeholder", "Inicio · ej. 08H00");

    await userEvent.click(inicio);
    const selector = screen.getByRole("dialog", { name: /Elegir/ });
    expect(within(selector).queryByRole("listbox", { name: "AM o PM" })).toBeNull();
    await userEvent.click(within(within(selector).getByRole("listbox", { name: "Hora" })).getByRole("option", { name: "22" }));
    await userEvent.click(within(within(selector).getByRole("listbox", { name: "Minutos" })).getByRole("option", { name: "30" }));
    expect(inicio).toHaveValue("22H30");

    const fin = screen.getByLabelText("Hora de fin");
    await userEvent.type(fin, "1830");
    await userEvent.tab();
    expect(fin).toHaveValue("18H30");
  });

  it("el atajo 20H00 a 04H00 muestra «8 h» sin «+1 día», y la barra dice «20H00 a 04H00» (2026-12-04)", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);
    await userEvent.click(screen.getByRole("button", { name: "20H00 a 04H00" }));

    expect(screen.getByLabelText("Hora de inicio")).toHaveValue("20H00");
    expect(screen.getByLabelText("Hora de fin")).toHaveValue("04H00");
    expect(screen.getByText("8 h")).toBeInTheDocument();
    expect(screen.queryByText("+1 día")).toBeNull();
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;
    expect(barra).toHaveTextContent("20H00 a 04H00");
    expect(barra).not.toHaveTextContent(/AM|PM/);
  });
});

describe("Registrar sin personal en los formularios simples (2026-12-04)", () => {
  it("1 Fijos: el paso Personal no queda pendiente, la barra dice «0 · opcional» y sale el aviso", async () => {
    render(<Arnes configuracion={OCHO[0].configuracion} />);
    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;

    expect(within(barra).queryByRole("button", { name: /^Personal/ })).toBeNull();
    expect(barra).toHaveTextContent("✓Personal (completo)");
    expect(barra).toHaveTextContent("Personal0 · opcional");
    expect(document.querySelector("[data-aviso-sin-personal]")).toHaveTextContent(
      "Sin personal: el operativo queda registrado; asigne al personal antes del cierre del cuadro.",
    );
  });

  it("4 Patrulla ECU (un solo código): también se registra sin personal (2026-12-08)", async () => {
    render(<Arnes configuracion={OCHO[3].configuracion} esPatrulla />);
    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;

    expect(within(barra).queryByRole("button", { name: /^Personal/ })).toBeNull();
    expect(barra).toHaveTextContent("Personal0 · opcional");
    expect(document.querySelector("[data-aviso-sin-personal]")).not.toBeNull();
  });

  it("en una patrulla de un código por persona (5/6) el personal sigue siendo obligatorio", async () => {
    render(<Arnes configuracion={OCHO[4].configuracion} unCodigoPorPersona />);
    await userEvent.click(screen.getByRole("button", { name: "08H00 a 16H00" }));
    const barra = document.querySelector("[data-barra-acciones]") as HTMLElement;

    expect(within(barra).getByRole("button", { name: /^Personal/ })).toBeInTheDocument();
    expect(document.querySelector("[data-aviso-sin-personal]")).toBeNull();
  });
});
