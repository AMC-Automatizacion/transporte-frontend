/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: PasoPersonal.tsx
 * Responsabilidad: El paso 3 · Personal (o «Persona» en selección única) del registro horizontal:
 *   seleccionados, buscador global, «Completar con N de menor carga», «Ver solo» por puesto y la
 *   lista agrupada por puesto en dos columnas, sin paginación.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan: `transporte-backend/docs/PLAN-registro-formulario-configurable.md` F11 y F12. Reemplaza en la
 * PÁGINA a la lista compacta de `SelectorPersonal`, que sigue en los cajones (D5).
 *
 *   · Bloqueado hasta tener horario (y, en selección única, el tipo de personal).
 *   · Cada persona: nombre, cargo («Sin cargo» si falta), barra de índice con la marca de la cuota
 *     justa, «índice · bajo/en/sobre su parte», estado y botón. Quien choca con el horario va
 *     atenuado con «Ocupado HHHMM–HHHMM»; quien no es convocable, con su motivo (D6).
 *   · «★ Sugerido» solo para los que agregó «Completar».
 *   · La hora de cada persona se corrige desde su chip (D4); quien se cruza lo dice debajo.
 *   · «Carga alta» sigue preguntando antes de agregar.
 */

import { useEffect, useMemo, useState, type FC } from "react";

import type { AreaPersonal, GrupoPersonal } from "../../../interfaces/Formulario.ts";
import { nombreDePersona, type PersonaElegible } from "../../../interfaces/Personal.ts";
import { useTramitesInspeccion } from "../../../hooks/useTramitesInspeccion.ts";
import {
  comoHoraInstitucional,
  horasSeleccionables,
} from "../../../utils/horario.util.ts";
import {
  agruparPorPuesto,
  cargoDeTarjeta,
  claseDePersona,
  conUnDecimal,
  conteoDeReparto,
  cuantosPorArea,
  cuotaDeArea,
  escalaDeIndice,
  estadoDePersona,
  estaDisponible,
  etiquetaDePuesto,
  nombreCortoDePersona,
  TEXTO_CLASE,
} from "../../../utils/listaPersonal.util.ts";
import {
  avisoCruceSeleccionado,
  cuantosCompletar,
  horarioCompleto,
  MAXIMO_COMPLETAR,
  ocupacionDe,
  pideConfirmarCarga,
  sugerenciasDeMenorCarga,
  textoModalCargaAlta,
  type HorarioDelOperativo,
} from "../../../utils/personal.util.ts";
import AvisoEnLinea from "../../common/AvisoEnLinea.tsx";
import Boton from "../../common/Boton.tsx";
import MensajeModal from "../../common/MensajeModal.tsx";
import { rotuloTramite } from "../../../utils/tramiteInspeccion.util.ts";
import type { PersonaAgregada } from "../SelectorPersonal.tsx";
import DrawerRepartoCarga from "./DrawerRepartoCarga.tsx";
import EncabezadoPaso from "./EncabezadoPaso.tsx";

const HORAS = horasSeleccionables();
const AREAS_INSPECTOR: readonly AreaPersonal[] = ["GENERAL", "TECNICO"];

export type PasoPersonalProps = {
  numero: number;
  completo: boolean;
  candidatos: PersonaElegible[];
  cargando: boolean;
  agregadas: PersonaAgregada[];
  onAgregar: (persona: PersonaElegible) => void;
  onRetirar: (funcionarioId: number) => void;
  /** Selección única: la nueva toma el lugar de la elegida. */
  onReemplazar?: (salienteId: number, entrante: PersonaElegible) => void;
  onCambiarHorario?: (funcionarioId: number, horaInicio: string, horaFin: string) => void;
  /** El horario del paso 1: lo hereda quien se agrega y decide quién está ocupado. */
  horario: HorarioDelOperativo;
  grupos: readonly GrupoPersonal[];
  seleccionUnica: boolean;
  /** Selección única: el tipo de personal elegido en la fila 1 (`null` = bloqueado). */
  tipoPersonal: AreaPersonal | null;
  deshabilitado: boolean;
  /** Rechazo del servidor (tal cual), o el error local tras intentar. */
  aviso: string | null;
  idPersonaRechazada?: number | null;
  /** Áreas que le faltan a la patrulla: se nombran sin bloquear (PV-29). */
  faltaComposicion?: string[];
  onCrucesCambian?: (cuantas: number) => void;
  /** Subtítulo del cajón «Reparto de carga»: «<formulario> · semana N». */
  subtituloReparto: string;
  fechaTramites?: string | null;
  onCambiarTramite?: (funcionarioId: number, codigoTramite: string | null) => void;
  /** La matriz pide el trámite de Inspección (`requiereTramiteInspeccion`, ajustes D1). */
  requiereTramite?: boolean;
  /** `id` del bloque: destino del «ir al paso» y del foco al primer error. */
  id: string;
  resaltado?: boolean;
};

const PasoPersonal: FC<PasoPersonalProps> = ({
  numero,
  completo,
  candidatos,
  cargando,
  agregadas,
  onAgregar,
  onRetirar,
  onReemplazar,
  onCambiarHorario,
  horario,
  grupos,
  seleccionUnica,
  tipoPersonal,
  deshabilitado,
  aviso,
  idPersonaRechazada = null,
  faltaComposicion = [],
  onCrucesCambian,
  subtituloReparto,
  fechaTramites = null,
  onCambiarTramite,
  requiereTramite = false,
  id,
  resaltado = false,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [verSolo, setVerSolo] = useState<AreaPersonal | null>(null);
  const [editandoHora, setEditandoHora] = useState<number | null>(null);
  const [pendienteCarga, setPendienteCarga] = useState<PersonaElegible | null>(null);
  const [repartoAbierto, setRepartoAbierto] = useState(false);
  const [tramiteAbierto, setTramiteAbierto] = useState<number | null>(null);
  /** Ids que agregó «Completar»: «★ Sugerido». La página remonta el paso al cambiar de captura. */
  const [sugeridos, setSugeridos] = useState<ReadonlySet<number>>(new Set());
  const onSugeridos = setSugeridos;

  const horarioValido = horarioCompleto(horario) ? horario : null;
  const bloqueoTipo = seleccionUnica && tipoPersonal === null;
  const bloqueado = bloqueoTipo || horarioValido === null;
  /** Los grupos que se ven: en selección única, solo el tipo elegido. */
  const gruposVisibles = useMemo(
    () => (seleccionUnica && tipoPersonal ? grupos.filter((g) => g.area === tipoPersonal) : grupos),
    [grupos, seleccionUnica, tipoPersonal],
  );
  const delAlcance = useMemo(
    () =>
      seleccionUnica && tipoPersonal
        ? candidatos.filter((persona) => persona.area === tipoPersonal)
        : candidatos,
    [candidatos, seleccionUnica, tipoPersonal],
  );
  const idsAgregados = useMemo(
    () => new Set(agregadas.map((persona) => persona.funcionarioId)),
    [agregadas],
  );
  const escala = escalaDeIndice(delAlcance);
  const conteo = conteoDeReparto(delAlcance);
  const hayCarga = delAlcance.some((persona) => persona.indiceCarga !== undefined);
  const soloArea = gruposVisibles.length > 1 ? verSolo : null;
  const lista = agruparPorPuesto(delAlcance, gruposVisibles, {
    busqueda,
    soloArea,
    horario: horarioValido,
  });

  /* Las ELEGIDAS que se cruzan con otro operativo, cada una con SU horario. */
  const crucesElegidas = useMemo(() => {
    const porId = new Map(candidatos.map((persona) => [persona.id, persona]));
    const cruces = new Map<number, string>();
    for (const elegida of agregadas) {
      const candidato = porId.get(elegida.funcionarioId);
      const suyo = { horaInicio: elegida.horaInicio ?? "", horaFin: elegida.horaFin ?? "" };
      if (!candidato || !horarioCompleto(suyo)) continue;
      const texto = avisoCruceSeleccionado(ocupacionDe(candidato, suyo));
      if (texto) cruces.set(elegida.funcionarioId, texto);
    }
    return cruces;
  }, [candidatos, agregadas]);
  useEffect(() => {
    onCrucesCambian?.(crucesElegidas.size);
  }, [crucesElegidas, onCrucesCambian]);

  /* Trámites de inspección: una consulta para los inspectores elegidos. */
  const idsInspectores = useMemo(
    () =>
      onCambiarTramite && requiereTramite
        ? agregadas
            .filter((persona) => persona.area === undefined || AREAS_INSPECTOR.includes(persona.area))
            .map((persona) => persona.funcionarioId)
        : [],
    [agregadas, onCambiarTramite, requiereTramite],
  );
  const tramites = useTramitesInspeccion(fechaTramites, idsInspectores);

  /** Agrega con el horario del paso 1; en selección única reemplaza a la elegida. */
  const aplicar = (persona: PersonaElegible) => {
    const saliente = seleccionUnica ? agregadas[0] : undefined;
    if (saliente && onReemplazar) {
      onReemplazar(saliente.funcionarioId, persona);
    } else {
      if (saliente) onRetirar(saliente.funcionarioId);
      onAgregar(persona);
    }
    if (horarioValido && onCambiarHorario) {
      onCambiarHorario(persona.id, horarioValido.horaInicio, horarioValido.horaFin);
    }
  };
  const elegir = (persona: PersonaElegible) => {
    if (pideConfirmarCarga(persona)) setPendienteCarga(persona);
    else aplicar(persona);
  };
  const retirar = (funcionarioId: number) => {
    onRetirar(funcionarioId);
    if (sugeridos.has(funcionarioId)) {
      const resto = new Set(sugeridos);
      resto.delete(funcionarioId);
      onSugeridos(resto);
    }
  };

  /* «Completar con N de menor carga»: disponibles del alcance (o del «Ver solo»), por menor índice. */
  const completables = lista
    .flatMap((grupo) => grupo.personas)
    .filter((persona) => !idsAgregados.has(persona.id) && estaDisponible(persona, horarioValido))
    .sort((a, b) => (a.indiceCarga ?? Infinity) - (b.indiceCarga ?? Infinity));
  const nCompletar = cuantosCompletar(completables.length, agregadas.length, null);
  const completar = () => {
    const nuevos = completables.slice(0, nCompletar);
    for (const persona of nuevos) aplicar(persona);
    onSugeridos(new Set([...sugeridos, ...nuevos.map((persona) => persona.id)]));
  };

  const textoCarga = pendienteCarga ? textoModalCargaAlta(pendienteCarga) : null;
  const alternativas = pendienteCarga
    ? sugerenciasDeMenorCarga(pendienteCarga, candidatos, [...idsAgregados], horarioValido)
    : [];
  const resolverCarga = (persona: PersonaElegible | null) => {
    if (persona) aplicar(persona);
    setPendienteCarga(null);
  };

  const encabezado = (
    <EncabezadoPaso
      numero={numero}
      completo={completo}
      titulo={seleccionUnica ? "Persona" : "Personal"}
    >
      {!bloqueado && (
        <span className="ml-auto text-xs text-ayuda" data-seleccionados>
          {seleccionUnica
            ? agregadas.length > 0
              ? "1 elegida"
              : "sin elegir"
            : `${agregadas.length} ${agregadas.length === 1 ? "seleccionado" : "seleccionados"}`}
        </span>
      )}
      {hayCarga && (
        <button
          type="button"
          className={`inline-flex h-[30px] items-center gap-2 rounded-control border border-neutro-borde bg-base-100 px-2.5 text-xs font-semibold text-neutro-texto hover:border-primary ${bloqueado ? "ml-auto" : ""}`}
          aria-expanded={repartoAbierto}
          title="Ver reparto de carga de la semana"
          onClick={() => setRepartoAbierto(true)}
        >
          📊 Ver reparto de carga
          <span className="text-exito-texto">· {conteo.bajo} bajo</span>
          <span>· {conteo.en} en su parte</span>
          <span className="text-aviso-texto">· {conteo.sobre} sobre</span>
        </button>
      )}
    </EncabezadoPaso>
  );

  const tarjeta = (persona: PersonaElegible) => {
    const estado = estadoDePersona(persona, horarioValido);
    const elegida = idsAgregados.has(persona.id);
    // La cuota de SU puesto, que manda el servidor (ajustes F3).
    const cuota = persona.cuotaJusta;
    const clase = claseDePersona(persona);
    const nombre = nombreDePersona(persona);
    const apagada = estado.tipo !== "disponible";
    const ancho = persona.indiceCarga === undefined ? 0 : Math.min(100, (persona.indiceCarga / escala) * 100);
    return (
      <li
        key={persona.id}
        data-persona={persona.id}
        className={`flex items-center gap-2.5 rounded-control border px-2.5 py-1.5 ${
          elegida ? "border-info-borde bg-info-fondo" : "border-base-200"
        } ${apagada ? "text-app-disabled" : ""}`}
      >
        <div className="min-w-0 flex-1">
          <b className="block truncate text-xs font-semibold text-app-strong" title={nombre}>
            {nombre}
          </b>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-11 text-ayuda">
            <span>{cargoDeTarjeta(persona)}</span>
            {persona.indiceCarga !== undefined && (
              <span
                className="inline-flex items-center gap-1.5"
                title={`Índice ${conUnDecimal(persona.indiceCarga)} · cuota justa del puesto ${cuota === undefined ? "—" : conUnDecimal(cuota)} (±20 % = en su parte)`}
              >
                <span className="relative h-1.5 w-[70px] rounded-full bg-base-200" aria-hidden="true">
                  <i
                    className={`absolute inset-y-0 left-0 rounded-full ${clase === "sobre" ? "bg-warning" : "bg-[var(--app-exito-relleno)]"}`}
                    style={{ width: `${ancho}%` }}
                  />
                  {cuota !== undefined && (
                    <u
                      className="absolute -inset-y-[3px] w-0.5 bg-neutro-texto"
                      style={{ left: `${Math.min(100, (cuota / escala) * 100)}%` }}
                    />
                  )}
                </span>
                {conUnDecimal(persona.indiceCarga)} ·{" "}
                {clase === "sobre" ? (
                  <b className="text-aviso-texto">{TEXTO_CLASE[clase]}</b>
                ) : (
                  TEXTO_CLASE[clase]
                )}
              </span>
            )}
            {estado.tipo !== "disponible" ? (
              <span className="rounded-badge border border-neutro-borde bg-neutro-fondo px-2 text-neutro-texto">
                {estado.texto}
              </span>
            ) : (
              sugeridos.has(persona.id) && (
                <span className="rounded-badge border border-info-borde bg-info-fondo px-2 text-info-texto">
                  ★ Sugerido
                </span>
              )
            )}
          </div>
        </div>
        <Boton
          tamano="sm"
          variante={elegida ? "primario" : "secundario"}
          className="min-w-[92px] whitespace-nowrap"
          deshabilitado={deshabilitado || (apagada && !elegida)}
          motivoDeshabilitado={apagada && !elegida ? estado.texto : null}
          aria-pressed={elegida}
          aria-label={`${elegida ? "Quitar a" : seleccionUnica ? "Elegir a" : "Agregar a"} ${nombre}`}
          onClick={() => (elegida ? retirar(persona.id) : elegir(persona))}
        >
          {elegida
            ? `✓ ${seleccionUnica ? "Elegido" : "Agregado"}`
            : seleccionUnica
              ? "Elegir"
              : "+ Agregar"}
        </Boton>
      </li>
    );
  };

  const chipDe = (persona: PersonaAgregada) => {
    const horaTexto =
      persona.horaInicio && persona.horaFin
        ? `${comoHoraInstitucional(persona.horaInicio)}–${comoHoraInstitucional(persona.horaFin)}`
        : "sin horario";
    const cruce = crucesElegidas.get(persona.funcionarioId);
    const rechazo = idPersonaRechazada === persona.funcionarioId ? aviso : null;
    const suyos = tramites.porPersona.get(persona.funcionarioId);
    const conTramite =
      requiereTramite &&
      onCambiarTramite &&
      idsInspectores.includes(persona.funcionarioId) &&
      !(suyos && !suyos.esInspector);
    return (
      <li key={persona.funcionarioId} className="relative flex flex-col gap-1" data-seleccionado={persona.funcionarioId}>
        <span className="inline-flex h-7 items-center gap-1.5 rounded-badge border border-info-borde bg-base-100 pl-2.5 pr-1 text-xs font-semibold">
          <span title={persona.nombre}>
            {seleccionUnica ? persona.nombre : nombreCortoDePersona(persona.nombre)}
          </span>
          {editandoHora === persona.funcionarioId && onCambiarHorario ? (
            <span className="inline-flex items-center gap-1">
              <input
                className="input input-bordered input-xs w-16"
                aria-label={`Inicio de ${persona.nombre}`}
                list="horas-persona-registro"
                defaultValue={persona.horaInicio ?? ""}
                onBlur={(evento) =>
                  onCambiarHorario(persona.funcionarioId, evento.target.value.trim(), persona.horaFin ?? "")
                }
              />
              <input
                className="input input-bordered input-xs w-16"
                aria-label={`Fin de ${persona.nombre}`}
                list="horas-persona-registro"
                defaultValue={persona.horaFin ?? ""}
                onBlur={(evento) =>
                  onCambiarHorario(persona.funcionarioId, persona.horaInicio ?? "", evento.target.value.trim())
                }
              />
              <Boton variante="enlace" tamano="sm" onClick={() => setEditandoHora(null)}>
                Listo
              </Boton>
            </span>
          ) : (
            <button
              type="button"
              className="font-medium text-ayuda underline-offset-2 hover:underline"
              title="Cambiar el horario de esta persona"
              disabled={deshabilitado || !onCambiarHorario}
              onClick={() => setEditandoHora(persona.funcionarioId)}
            >
              {horaTexto}
            </button>
          )}
          {conTramite && (
            /* TRÁMITE DENTRO DEL CHIP (ajustes F4): «Sin trámite ▾» o el código, que abre el popover. */
            <button
              type="button"
              data-tramite={persona.funcionarioId}
              aria-haspopup="dialog"
              aria-expanded={tramiteAbierto === persona.funcionarioId}
              title="Trámite de Inspección"
              className={`ml-0.5 inline-flex h-5 items-center gap-1 rounded-badge border px-1.5 text-11 font-semibold ${
                persona.tramiteCodigo
                  ? "border-exito-borde bg-exito-fondo text-exito-texto"
                  : "border-dashed border-aviso-borde bg-aviso-fondo text-aviso-texto"
              }`}
              onClick={() =>
                setTramiteAbierto((abierto) =>
                  abierto === persona.funcionarioId ? null : persona.funcionarioId,
                )
              }
            >
              {persona.tramiteCodigo ?? "Sin trámite"} ▾
            </button>
          )}
          {persona.editable !== false && (
            <button
              type="button"
              className="px-1 text-sm text-ayuda"
              aria-label={`Quitar a ${persona.nombre} de los seleccionados`}
              disabled={deshabilitado}
              onClick={() => retirar(persona.funcionarioId)}
            >
              ✕
            </button>
          )}
        </span>
        {conTramite && tramiteAbierto === persona.funcionarioId && (
          <div
            role="dialog"
            aria-label={`Trámite de Inspección de ${persona.nombre}`}
            className="absolute left-0 top-full z-[15] mt-1.5 w-[260px] rounded-card border border-base-300 bg-base-100 p-2.5 shadow-lg"
            onKeyDown={(evento) => {
              if (evento.key === "Escape") setTramiteAbierto(null);
            }}
          >
            <label
              htmlFor={`tramite-${persona.funcionarioId}`}
              className="mb-1 block text-11 font-bold uppercase tracking-wider text-ayuda"
            >
              Trámite de Inspección
            </label>
            <select
              id={`tramite-${persona.funcionarioId}`}
              className="select select-bordered select-sm w-full"
              value={persona.tramiteCodigo ?? ""}
              disabled={
                deshabilitado || persona.editable === false || !tramites.disponible || tramites.cargando
              }
              onChange={(evento) => {
                onCambiarTramite(persona.funcionarioId, evento.target.value || null);
                setTramiteAbierto(null);
              }}
            >
              <option value="">Sin trámite de Inspección</option>
              {(suyos?.tramites ?? []).map((tramite) => (
                <option key={tramite.codigoTramite} value={tramite.codigoTramite}>
                  {rotuloTramite(tramite)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ayuda">
              {!tramites.disponible
                ? "No disponible ahora: podrá completarlo después."
                : tramites.cargando
                  ? "Cargando trámites…"
                  : "Opcional."}
            </p>
          </div>
        )}
        {cruce && <span className="text-xs text-error-texto">{cruce}</span>}
        {rechazo && (
          <span role="alert" className="text-xs text-error-texto">
            {rechazo}
          </span>
        )}
      </li>
    );
  };

  let cuerpo;
  if (bloqueoTipo) {
    cuerpo = (
      <p className="rounded-card border border-dashed border-base-300 bg-base-200/40 p-4 text-center text-xs text-ayuda">
        Elija el tipo de personal (paso 1) para ver a quién puede asignar.
      </p>
    );
  } else if (horarioValido === null) {
    cuerpo = (
      <p className="rounded-card border border-dashed border-base-300 bg-base-200/40 p-4 text-center text-xs text-ayuda">
        🕘 Ingrese el horario para ver quién está disponible.
      </p>
    );
  } else {
    cuerpo = (
      <>
        {/* UN SOLO AVISO si Inspección no responde (ajustes F4), no uno por persona. */}
        {requiereTramite && idsInspectores.length > 0 && !tramites.disponible && (
          <div className="mb-2.5" data-aviso-inspeccion>
            <AvisoEnLinea variante="advertencia">
              <b>Inspección no disponible:</b> el sistema no respondió. Puede registrar sin trámite y
              completarlo después.
            </AvisoEnLinea>
          </div>
        )}
        {agregadas.length > 0 && (
          <div
            className="mb-2.5 flex flex-wrap items-start gap-1.5 rounded-card border border-info-borde bg-info-fondo px-2.5 py-2"
            data-bloque-seleccionados
          >
            <b className="self-center text-xs">
              {seleccionUnica ? "Persona elegida:" : `Seleccionados (${agregadas.length})`}
            </b>
            <ul className="contents">{agregadas.map(chipDe)}</ul>
            {!seleccionUnica && (
              <Boton
                className="font-semibold text-primary no-underline hover:no-underline"
                variante="enlace"
                tamano="sm"
                deshabilitado={deshabilitado}
                onClick={() => {
                  for (const persona of agregadas) {
                    if (persona.editable !== false) onRetirar(persona.funcionarioId);
                  }
                  onSugeridos(new Set());
                }}
              >
                Quitar todos
              </Boton>
            )}
          </div>
        )}
        {aviso && idPersonaRechazada === null && (
          <div className="mb-2">
            <AvisoEnLinea variante="error">{aviso}</AvisoEnLinea>
          </div>
        )}
        {faltaComposicion.length > 0 && agregadas.length > 0 && (
          <p className="mb-2 text-xs text-aviso-texto">
            Falta: {faltaComposicion.join(", ")} · puede registrar igual
          </p>
        )}
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <input
            type="search"
            className="input input-bordered min-w-[220px] flex-1"
            aria-label="Buscar personal"
            placeholder={`Buscar por apellido o cargo${gruposVisibles.length > 1 ? " (en todos los grupos)" : ""}…`}
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
          {!seleccionUnica && (
            <Boton
              deshabilitado={deshabilitado || nCompletar === 0}
              motivoDeshabilitado={nCompletar === 0 ? "No hay personas disponibles para completar" : null}
              onClick={completar}
            >
              Completar con {nCompletar || MAXIMO_COMPLETAR} de menor carga
            </Boton>
          )}
        </div>
        {gruposVisibles.length > 1 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5" aria-label="Ver solo un puesto">
            <span className="text-xs text-ayuda">Ver solo:</span>
            {gruposVisibles.map((grupo) => {
              const activo = verSolo === grupo.area;
              return (
                <button
                  key={grupo.area}
                  type="button"
                  className={`h-7 rounded-badge border px-2.5 text-xs font-semibold ${
                    activo
                      ? "border-secondary bg-secondary text-secondary-content"
                      : "border-neutro-borde bg-base-100 text-neutro-texto"
                  }`}
                  aria-pressed={activo}
                  title={activo ? "Mostrar todos los puestos" : `Mostrar solo ${grupo.etiqueta}`}
                  onClick={() => setVerSolo(activo ? null : grupo.area)}
                >
                  {grupo.etiqueta} <span className="font-medium">{cuantosPorArea(delAlcance, grupo.area)}</span>
                  {activo && " ✕"}
                </button>
              );
            })}
          </div>
        )}
        {cargando ? (
          <p className="p-4 text-center text-xs text-ayuda">Cargando personal…</p>
        ) : lista.length === 0 ? (
          <p className="p-4 text-center text-xs text-ayuda">Sin resultados.</p>
        ) : (
          <div
            className="grid max-h-[300px] grid-cols-1 gap-1.5 overflow-auto p-0.5 min-[900px]:grid-cols-2"
            data-lista-personal
          >
            {lista.map((grupo) => (
              <section key={grupo.area} className="contents" aria-label={grupo.etiqueta}>
                {(gruposVisibles.length > 1 || seleccionUnica) && (
                  <h4
                    className="sticky top-0 z-[1] col-span-full flex items-center gap-2 border-b border-base-200 bg-base-100 px-1 pb-1 pt-1.5 text-11 font-bold uppercase tracking-wider text-secondary"
                    data-grupo={grupo.area}
                  >
                    {etiquetaDePuesto(grupo.area, gruposVisibles)}
                    <span className="font-semibold normal-case tracking-normal text-ayuda">
                      · {grupo.personas.length} · {grupo.disponibles} disponibles
                      {cuotaDeArea(delAlcance, grupo.area) !== undefined &&
                        ` · cuota justa ${conUnDecimal(cuotaDeArea(delAlcance, grupo.area) ?? 0)}`}
                    </span>
                  </h4>
                )}
                <ul className="contents">{grupo.personas.map(tarjeta)}</ul>
              </section>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-label={seleccionUnica ? "3 · Persona" : "3 · Personal"}
      className={`min-w-0 scroll-mt-4 rounded-card border focus:outline-none ${
        resaltado ? "border-aviso-borde ring-4 ring-warning/30" : "border-base-200"
      }`}
    >
      {encabezado}
      <div className="p-3">{cuerpo}</div>
      <datalist id="horas-persona-registro">
        {HORAS.map((hora) => (
          <option key={hora} value={hora} />
        ))}
      </datalist>
      <DrawerRepartoCarga
        abierto={repartoAbierto}
        onCerrar={() => setRepartoAbierto(false)}
        subtitulo={subtituloReparto}
        candidatos={candidatos}
        grupos={grupos}
        seleccionUnica={seleccionUnica}
        tipoPersonal={tipoPersonal}
        horario={horario}
        idsAgregados={idsAgregados}
        onAgregar={elegir}
        onRetirar={retirar}
        deshabilitado={deshabilitado || bloqueoTipo}
      />
      {pendienteCarga && textoCarga && (
        <MensajeModal
          variante="advertencia"
          titulo={textoCarga.titulo}
          mensaje={textoCarga.mensaje}
          onSecundario={() => resolverCarga(null)}
          pie={
            <>
              <Boton
                variante="secundario"
                tamano="lg"
                className="w-full"
                onClick={() => resolverCarga(pendienteCarga)}
              >
                Agregar igual
              </Boton>
              <Boton variante="enlace" tamano="sm" onClick={() => resolverCarga(null)}>
                Cancelar
              </Boton>
            </>
          }
        >
          {alternativas.length > 0 && (
            <ul aria-label="Con menos carga" className="flex flex-col divide-y divide-base-200 rounded-card border border-base-300">
              {alternativas.map((alternativa) => (
                <li key={alternativa.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="truncate text-sm">{nombreDePersona(alternativa)}</span>
                  <Boton
                    variante="acento"
                    tamano="sm"
                    aria-label={`Elegir a ${nombreDePersona(alternativa)}`}
                    onClick={() => resolverCarga(alternativa)}
                  >
                    Elegir
                  </Boton>
                </li>
              ))}
            </ul>
          )}
        </MensajeModal>
      )}
    </section>
  );
};

export default PasoPersonal;
