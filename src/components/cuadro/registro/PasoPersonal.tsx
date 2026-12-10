/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: PasoPersonal.tsx
 * Responsabilidad: El paso 3 · Personal (o «Persona» en selección única) del registro horizontal:
 *   seleccionados, buscador global, «Completar con N de menor carga», «Ver solo» por puesto y la
 *   lista agrupada por puesto en dos columnas, paginada de 3 filas.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan: `transporte-backend/docs/PLAN-registro-formulario-configurable.md` F11 y F12. Reemplaza en la
 * PÁGINA a la lista compacta de `SelectorPersonal`, que sigue en los cajones (D5).
 *
 *   · Bloqueado hasta tener horario (y, en selección única, el tipo de personal).
 *   · Cada persona: nombre, cargo («Sin cargo» si falta), barra de índice con la marca de la cuota
 *     justa, «índice · Carga baja/media/alta», estado y botón. Quien choca con el horario va
 *     atenuado con «Ocupado HHHMM–HHHMM»; quien no es convocable, con su motivo (D6).
 *   · «★ Sugerido» solo para los que agregó «Completar».
 *   · La hora de cada persona se corrige desde su chip: el botón «🕘 08H00–16H30 ▾» abre
 *     `PopoverHorarioPersona` (2026-11-25, `PLAN-registro-horario-por-persona.md`). Sobre los chips,
 *     «Horario del operativo: …»; quien lleva otro horario (excepción derivada, D1) va en naranja.
 *     Un solo popover a la vez: el del horario y el del trámite comparten `abierto`.
 *     Quien se cruza lo dice debajo.
 *   · «Carga alta» pregunta antes de agregar con `ModalCargaAlta` (2026-11-25, plan
 *     `PLAN-aviso-carga-alta.md`): alternativas del mismo puesto o «Agregar igual» con motivo, que
 *     queda como nota del operativo (`onNotaCargaAlta`). «Completar» nunca pregunta.
 *   · PAGINACIÓN (2026-11-26, `PLAN-registro-paginacion-personal.md`, D1 = A, D2 = A): 3 filas por
 *     página (6 personas en 2 columnas, 3 bajo 900 px), sin scroll interno, con el `Paginacion`
 *     común. Se pagina la lista ya ordenada (`paginaDePersonal`); un puesto partido repite su
 *     encabezado con «(cont.)». Buscar, «Ver solo» o cambiar el horario vuelven a la página 1; agregar
 *     o quitar no. «Completar», los chips y los contadores siguen mirando la lista entera.
 */

import { useEffect, useMemo, useRef, useState, type FC } from "react";

import type { AreaPersonal, GrupoPersonal } from "../../../interfaces/Formulario.ts";
import { nombreDePersona, type PersonaElegible } from "../../../interfaces/Personal.ts";
import { useAnchoMinimo } from "../../../hooks/useAnchoMinimo.ts";
import { useTramitesInspeccion } from "../../../hooks/useTramitesInspeccion.ts";
import {
  agruparPorPuesto,
  alternativasDeCarga,
  apellidoDe,
  cargoDeTarjeta,
  conUnDecimal,
  cuantosPorArea,
  cuotaDeArea,
  escalaDeIndice,
  estadoDePersona,
  estaDisponible,
  etiquetaDePuesto,
  FILAS_POR_PAGINA,
  nombreCortoDePersona,
  notaCargaAlta,
  paginaDePersonal,
  pideAvisoCargaAlta,
} from "../../../utils/listaPersonal.util.ts";
import {
  avisoCruceSeleccionado,
  cuantosCompletar,
  horarioCompleto,
  MAXIMO_COMPLETAR,
  ocupacionDe,
  type HorarioDelOperativo,
} from "../../../utils/personal.util.ts";
import Alert from "../../ui/Alert.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import EmptyState from "../../ui/EmptyState.tsx";
import Input from "../../ui/Input.tsx";
import Pagination from "../../ui/Pagination.tsx";
import Popover from "../../ui/Popover.tsx";
import Select from "../../ui/Select.tsx";
import Skeleton from "../../ui/Skeleton.tsx";
import { toast } from "../../../utils/mensaje.ts";
import {
  esExcepcionDeHorario,
  textoHorarioActualizado,
} from "../../../utils/registroConfigurable.util.ts";
import { rotuloTramite } from "../../../utils/tramiteInspeccion.util.ts";
import type { PersonaAgregada } from "../SelectorPersonal.tsx";
import DrawerRepartoCarga from "./DrawerRepartoCarga.tsx";
import BotonRepartoCarga from "../BotonRepartoCarga.tsx";
import LeyendaCarga from "../LeyendaCarga.tsx";
import PersonaConCarga from "../PersonaConCarga.tsx";
import { conteoPorNivel } from "../../../utils/cargaPersonal.util.ts";
import EncabezadoPaso from "./EncabezadoPaso.tsx";
import ModalCargaAlta from "./ModalCargaAlta.tsx";
import PopoverHorarioPersona from "./PopoverHorarioPersona.tsx";
import RepartoDelRegistro from "./RepartoDelRegistro.tsx";
import VerSoloPuesto from "./VerSoloPuesto.tsx";
import { fechaEnPalabras } from "../../../utils/texto.util.ts";
import { useTextoHora } from "../../../context/FormatoHoraContext.tsx";

const AREAS_INSPECTOR: readonly AreaPersonal[] = ["GENERAL", "TECNICO"];

export type PasoPersonalProps = {
  /** La jornada, para decir «disponible el miércoles 2 de diciembre» (2026-12-01). */
  fechaJornada?: string | null;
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
  /** Los horarios frecuentes de la matriz: atajos del popover de horario de cada chip. */
  atajosHorario?: readonly { inicio: string; fin: string }[];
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
  /**
   * «Agregar igual» a alguien con carga alta: la nota que deja en el operativo (plan
   * `PLAN-aviso-carga-alta.md`, D2 opción A). La página la suma a las observaciones de la captura.
   */
  onNotaCargaAlta?: (nota: string) => void;
  /** `id` del bloque: destino del «ir al paso» y del foco al primer error. */
  id: string;
  resaltado?: boolean;
};

const PasoPersonal: FC<PasoPersonalProps> = ({
  fechaJornada = null,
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
  atajosHorario = [],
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
  onNotaCargaAlta,
  id,
  resaltado = false,
}) => {
  // Horas en 24 h dentro de los formularios de operativo (2026-12-03, `FormatoHora`).
  const { rango } = useTextoHora();
  const [busqueda, setBusqueda] = useState("");
  const [verSolo, setVerSolo] = useState<AreaPersonal | null>(null);
  const [pendienteCarga, setPendienteCarga] = useState<PersonaElegible | null>(null);
  const [repartoAbierto, setRepartoAbierto] = useState(false);
  /** UN popover a la vez en los chips: el horario o el trámite de una persona. */
  const [abierto, setAbierto] = useState<{ tipo: "horario" | "tramite"; id: number } | null>(null);
  const alternar = (tipo: "horario" | "tramite", id: number) =>
    setAbierto((actual) => (actual?.tipo === tipo && actual.id === id ? null : { tipo, id }));
  const cerrarPopover = () => setAbierto(null);
  /** El botón de horario del chip abierto: ancla del popover y destino del foco al cerrar. */
  const botonHorarioAbierto = useRef<HTMLButtonElement | null>(null);
  /** El indicador del trámite del chip abierto: ancla de su popover. */
  const botonTramiteAbierto = useRef<HTMLButtonElement | null>(null);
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
  // La escala del aviso de carga alta (`ModalCargaAlta`, sin cambios).
  const escala = escalaDeIndice(delAlcance);
  const conteo = conteoPorNivel(delAlcance);
  const hayCarga = delAlcance.some((persona) => persona.indiceCarga !== undefined);
  const soloArea = gruposVisibles.length > 1 ? verSolo : null;
  // La cuota de la leyenda: la del puesto que se mira; con varios puestos a la vista, la de cada uno.
  const areasDelPersonal = [...new Set(delAlcance.map((persona) => persona.area))];
  const areaDeLaLeyenda =
    gruposVisibles.length === 1
      ? gruposVisibles[0].area
      : (soloArea ?? (areasDelPersonal.length === 1 ? areasDelPersonal[0] : null));
  const cuotaDeLaLeyenda = areaDeLaLeyenda ? cuotaDeArea(delAlcance, areaDeLaLeyenda) : undefined;
  const lista = agruparPorPuesto(delAlcance, gruposVisibles, {
    busqueda,
    soloArea,
    horario: horarioValido,
  });

  /* PAGINACIÓN (2026-11-26): la página vuelve a la 1 cuando cambia lo que filtra u ordena la lista
     (buscador, «Ver solo», horario). Agregar o quitar no la cambia. Cambiar de formulario remonta el
     paso. Fuera de rango, `paginaDePersonal` da la última válida. */
  const dosColumnas = useAnchoMinimo(900);
  const porPagina = FILAS_POR_PAGINA * (dosColumnas ? 2 : 1);
  const claveDeLista = `${busqueda}|${soloArea ?? ""}|${horarioValido?.horaInicio ?? ""}-${horarioValido?.horaFin ?? ""}`;
  const [paginaPedida, setPaginaPedida] = useState({ clave: claveDeLista, pagina: 0 });
  const paginaVista = paginaDePersonal(
    lista,
    paginaPedida.clave === claveDeLista ? paginaPedida.pagina : 0,
    porPagina,
  );
  const irAPagina = (pagina: number) => setPaginaPedida({ clave: claveDeLista, pagina });

  /* Las ELEGIDAS que se cruzan con otro operativo, cada una con SU horario. */
  const crucesElegidas = useMemo(() => {
    const porId = new Map(candidatos.map((persona) => [persona.id, persona]));
    const cruces = new Map<number, string>();
    for (const elegida of agregadas) {
      const candidato = porId.get(elegida.funcionarioId);
      const suyo = { horaInicio: elegida.horaInicio ?? "", horaFin: elegida.horaFin ?? "" };
      if (!candidato || !horarioCompleto(suyo)) continue;
      const texto = avisoCruceSeleccionado(ocupacionDe(candidato, suyo), rango);
      if (texto) cruces.set(elegida.funcionarioId, texto);
    }
    return cruces;
  }, [candidatos, agregadas, rango]);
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
    if (pideAvisoCargaAlta(persona)) setPendienteCarga(persona);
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

  /* AVISO DE CARGA ALTA (plan `PLAN-aviso-carga-alta.md`): alternativas del mismo puesto. */
  const alternativas = pendienteCarga
    ? alternativasDeCarga(pendienteCarga, candidatos, idsAgregados, horarioValido)
    : [];
  const agregarEnSuLugar = (original: PersonaElegible, alternativa: PersonaElegible) => {
    aplicar(alternativa);
    setPendienteCarga(null);
    toast.exito(
      `✓ ${apellidoDe(nombreDePersona(alternativa))} agregado en lugar de ${apellidoDe(nombreDePersona(original))}`,
    );
  };
  const agregarIgual = (persona: PersonaElegible, motivo: string) => {
    aplicar(persona);
    onNotaCargaAlta?.(notaCargaAlta(persona, motivo));
    setPendienteCarga(null);
    toast.advertencia(`⚠ ${apellidoDe(nombreDePersona(persona))} agregado con carga alta`);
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
      {/* Cada número con su punto y su texto en el color del nivel (2026-11-27). */}
      {hayCarga && (
        <BotonRepartoCarga
          semaforo="personal"
          className={bloqueado ? "ml-auto" : undefined}
          expandido={repartoAbierto}
          conteo={conteo}
          onClick={() => setRepartoAbierto(true)}
        />
      )}
    </EncabezadoPaso>
  );

  const tarjeta = (persona: PersonaElegible) => {
    const estado = estadoDePersona(persona, horarioValido, rango);
    const elegida = idsAgregados.has(persona.id);
    const nombre = nombreDePersona(persona);
    const apagada = estado.tipo !== "disponible";
    return (
      <li
        key={persona.id}
        data-persona={persona.id}
        className={`flex items-center gap-2.5 rounded-field border px-2.5 py-1.5 ${
          elegida ? "border-info-borde bg-info-fondo" : "border-base-200"
        } ${apagada ? "text-app-disabled" : ""}`}
      >
        {/*
          CARGA CIRCULAR (2026-11-27, plan `PLAN-carga-circular.md`): el anillo a la izquierda, el
          nombre y, debajo, cargo · nivel en color · «N op. esta semana». «Ocupado…» en gris; ocupada,
          «Agregar» sigue deshabilitado con su motivo.
        */}
        <PersonaConCarga
          persona={persona}
          cargo={cargoDeTarjeta(persona)}
          extras={
            estado.tipo !== "disponible" ? (
              <Badge variante="ghost">{estado.texto}</Badge>
            ) : sugeridos.has(persona.id) ? (
              <Badge variante="info">★ Sugerido</Badge>
            ) : null
          }
        />
        <Button
          tamano="sm"
          variante={elegida ? "primary" : "outline"}
          className="min-w-24 whitespace-nowrap"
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
        </Button>
      </li>
    );
  };

  const chipDe = (persona: PersonaAgregada) => {
    const horaTexto =
      persona.horaInicio && persona.horaFin ? rango(persona.horaInicio, persona.horaFin) : "sin horario";
    const cruce = crucesElegidas.get(persona.funcionarioId);
    const rechazo = idPersonaRechazada === persona.funcionarioId ? aviso : null;
    const suyos = tramites.porPersona.get(persona.funcionarioId);
    const conTramite =
      requiereTramite &&
      onCambiarTramite &&
      idsInspectores.includes(persona.funcionarioId) &&
      !(suyos && !suyos.esInspector);
    const excepcion = esExcepcionDeHorario(persona, horarioValido);
    const horarioAbierto = abierto?.tipo === "horario" && abierto.id === persona.funcionarioId;
    const tramiteAbierto = abierto?.tipo === "tramite" && abierto.id === persona.funcionarioId;
    return (
      <li key={persona.funcionarioId} className="flex flex-col gap-1" data-seleccionado={persona.funcionarioId}>
        <span
          data-excepcion-horario={excepcion || undefined}
          className={`inline-flex h-7 items-center gap-1.5 rounded-badge border pl-2.5 pr-1 text-xs font-semibold ${
            excepcion ? "border-aviso-borde bg-aviso-fondo" : "border-info-borde bg-base-100"
          }`}
        >
          <span title={persona.nombre}>
            {seleccionUnica ? persona.nombre : nombreCortoDePersona(persona.nombre)}
          </span>
          {/* HORARIO DE LA PERSONA (2026-11-25): botón que abre el popover; naranja si es excepción. */}
          <button
            type="button"
            ref={horarioAbierto ? botonHorarioAbierto : undefined}
            data-horario-persona={persona.funcionarioId}
            aria-haspopup="dialog"
            aria-expanded={horarioAbierto}
            title="Cambiar el horario de esta persona"
            aria-label={`Cambiar el horario de esta persona: ${persona.nombre}, ${horaTexto}`}
            disabled={deshabilitado || !onCambiarHorario || persona.editable === false}
            className={`inline-flex h-6 items-center gap-1 rounded-badge border px-2 text-xs font-semibold disabled:cursor-not-allowed ${
              excepcion
                ? "border-aviso-borde bg-base-100 text-aviso-texto hover:border-primary"
                : "border-neutro-borde bg-base-200 text-neutro-texto hover:border-primary hover:text-info-texto"
            }`}
            onClick={() => alternar("horario", persona.funcionarioId)}
          >
            <span aria-hidden="true">🕘</span>
            <span>{horaTexto}</span>
            <span aria-hidden="true">▾</span>
          </button>
          {conTramite && (
            /* TRÁMITE DENTRO DEL CHIP (ajustes F4): «Sin trámite ▾» o el código, que abre el popover. */
            <button
              type="button"
              ref={tramiteAbierto ? botonTramiteAbierto : undefined}
              data-tramite={persona.funcionarioId}
              aria-haspopup="dialog"
              aria-expanded={tramiteAbierto}
              title="Trámite de Inspección"
              className={`ml-0.5 inline-flex h-5 items-center gap-1 rounded-badge border px-1.5 text-xs font-semibold ${
                persona.tramiteCodigo
                  ? "border-exito-borde bg-exito-fondo text-exito-texto"
                  : "border-dashed border-aviso-borde bg-aviso-fondo text-aviso-texto"
              }`}
              onClick={() => alternar("tramite", persona.funcionarioId)}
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
        {horarioAbierto && onCambiarHorario && horarioValido && (
          <PopoverHorarioPersona
            nombre={persona.nombre}
            actual={{ horaInicio: persona.horaInicio ?? "", horaFin: persona.horaFin ?? "" }}
            base={horarioValido}
            excepcion={excepcion}
            ancla={botonHorarioAbierto}
            atajos={atajosHorario}
            operativosDelDia={
              candidatos.find((candidato) => candidato.id === persona.funcionarioId)?.operativosDelDia
            }
            onCerrar={cerrarPopover}
            onAplicar={(nuevo) => {
              onCambiarHorario(persona.funcionarioId, nuevo.horaInicio, nuevo.horaFin);
              setAbierto(null);
              toast.exito(textoHorarioActualizado(persona.nombre));
            }}
          />
        )}
        {conTramite && (
          <Popover
            abierto={tramiteAbierto}
            ancla={botonTramiteAbierto}
            onCerrar={cerrarPopover}
            titulo={`Trámite de Inspección de ${nombreCortoDePersona(persona.nombre)}`}
            tituloCompleto={persona.nombre}
            seguir
          >
            <Select
              compacto
              aria-label={`Trámite de ${persona.nombre}`}
              value={persona.tramiteCodigo ?? ""}
              disabled={
                deshabilitado || persona.editable === false || !tramites.disponible || tramites.cargando
              }
              onChange={(evento) => {
                onCambiarTramite(persona.funcionarioId, evento.target.value || null);
                setAbierto(null);
              }}
            >
              <option value="">Sin trámite de Inspección</option>
              {(suyos?.tramites ?? []).map((tramite) => (
                <option key={tramite.codigoTramite} value={tramite.codigoTramite}>
                  {rotuloTramite(tramite)}
                </option>
              ))}
            </Select>
            <p className="ds-field-ayuda">
              {!tramites.disponible
                ? "No disponible ahora: podrá completarlo después."
                : tramites.cargando
                  ? "Cargando trámites…"
                  : "Opcional."}
            </p>
          </Popover>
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
      <EmptyState icono="personal" titulo="Elija el tipo de personal (arriba, en Horario) para ver a quién puede asignar." />
    );
  } else if (horarioValido === null) {
    cuerpo = (
      <EmptyState
        icono="horario"
        titulo={
          fechaJornada
            ? `🕘 Ingrese el horario para ver quién está disponible el ${fechaEnPalabras(fechaJornada).toLowerCase().replace(/ de \d{4}$/, "")}.`
            : "🕘 Ingrese el horario para ver quién está disponible."
        }
      />
    );
  } else {
    cuerpo = (
      <>
        {/* UN SOLO AVISO si Inspección no responde (ajustes F4), no uno por persona. */}
        {requiereTramite && idsInspectores.length > 0 && !tramites.disponible && (
          <div className="mb-2.5" data-aviso-inspeccion>
            <Alert variante="warning">
              <b>Inspección no disponible:</b> el sistema no respondió. Puede registrar sin trámite y
              completarlo después.
            </Alert>
          </div>
        )}
        {agregadas.length > 0 && (
          <div
            className="mb-2.5 flex flex-wrap items-start gap-1.5 rounded-card border border-info-borde bg-info-fondo px-2.5 py-2"
            data-bloque-seleccionados
          >
            {onCambiarHorario && (
              <p className="basis-full text-xs" data-horario-base>
                <b>Horario del operativo: {rango(horarioValido.horaInicio, horarioValido.horaFin)}</b>{" "}
                <span className="text-ayuda">· se aplica a todos; las excepciones van en naranja</span>
              </p>
            )}
            <b className="self-center text-xs">
              {seleccionUnica ? "Persona elegida:" : `Seleccionados (${agregadas.length})`}
            </b>
            <ul className="contents">{agregadas.map(chipDe)}</ul>
            {!seleccionUnica && (
              <Button
                variante="ghost"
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
              </Button>
            )}
          </div>
        )}
        {aviso && idPersonaRechazada === null && (
          <div className="mb-2">
            <Alert variante="error">{aviso}</Alert>
          </div>
        )}
        {faltaComposicion.length > 0 && agregadas.length > 0 && (
          <p className="mb-2 text-xs text-aviso-texto">
            Falta: {faltaComposicion.join(", ")} · puede registrar igual
          </p>
        )}
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Input
            type="search"
            className="min-w-56 flex-1"
            aria-label="Buscar personal"
            placeholder={`Buscar por apellido o cargo${gruposVisibles.length > 1 ? " (en todos los grupos)" : ""}…`}
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
          {!seleccionUnica && (
            <Button
              deshabilitado={deshabilitado || nCompletar === 0}
              motivoDeshabilitado={nCompletar === 0 ? "No hay personas disponibles para completar" : null}
              onClick={completar}
            >
              Completar con {nCompletar || MAXIMO_COMPLETAR} de menor carga
            </Button>
          )}
        </div>
        {gruposVisibles.length > 1 && (
          <div className="mb-2">
            <VerSoloPuesto
              grupos={gruposVisibles}
              activo={verSolo}
              onCambiar={setVerSolo}
              cuantos={(area) => cuantosPorArea(delAlcance, area)}
            />
          </div>
        )}
        {cargando ? (
          <Skeleton filas={3} columnas={2} etiqueta="Cargando personal…" />
        ) : lista.length === 0 ? (
          <EmptyState titulo="Sin resultados." />
        ) : (
          <>
            {/* D2 = A: alto mínimo de 3 filas y un encabezado, sin scroll; `content-start` evita que
                las filas se estiren cuando la última página trae menos personas. */}
            <div
              className="grid min-h-48 grid-cols-1 content-start gap-1.5 p-0.5 min-[900px]:grid-cols-2"
              data-lista-personal
            >
              {paginaVista.grupos.map((grupo) => (
                <section key={grupo.area} className="contents" aria-label={grupo.etiqueta}>
                  {(gruposVisibles.length > 1 || seleccionUnica) && (
                    <h4
                      className="ds-card-titulo col-span-full flex items-center gap-2 border-b border-base-200 bg-base-100 px-1 pb-1 pt-1.5"
                      data-grupo={grupo.area}
                      data-continuacion={grupo.continuacion || undefined}
                    >
                      {etiquetaDePuesto(grupo.area, gruposVisibles)}
                      {grupo.continuacion && " (cont.)"}
                      <span className="font-semibold normal-case text-ayuda">
                        · {grupo.personas.length} · {grupo.disponibles} disponibles
                        {cuotaDeArea(delAlcance, grupo.area) !== undefined &&
                          ` · cuota justa ${conUnDecimal(cuotaDeArea(delAlcance, grupo.area) ?? 0)}`}
                      </span>
                    </h4>
                  )}
                  <ul className="contents">{grupo.visibles.map(tarjeta)}</ul>
                </section>
              ))}
            </div>
            <Pagination
              pagina={paginaVista.pagina}
              tamano={porPagina}
              total={paginaVista.total}
              onPagina={irAPagina}
              sinTamano
              etiqueta=""
            />
            {hayCarga && <LeyendaCarga cuota={cuotaDeLaLeyenda} />}
          </>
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
      <DrawerRepartoCarga
        abierto={repartoAbierto}
        onCerrar={() => setRepartoAbierto(false)}
        subtitulo={subtituloReparto}
        estado={`${
          agregadas.length > 0
            ? `${agregadas.length} ${seleccionUnica ? "persona elegida" : "agregados al formulario"}`
            : "Aún no agrega personal"
        } · lo que agregue aquí pasa al formulario`}
      >
        <RepartoDelRegistro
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
      </DrawerRepartoCarga>
      {pendienteCarga && (
        <ModalCargaAlta
          persona={pendienteCarga}
          puesto={etiquetaDePuesto(pendienteCarga.area, grupos)}
          alternativas={alternativas}
          escala={escala}
          horarioTexto={
            horarioValido
              ? rango(horarioValido.horaInicio, horarioValido.horaFin)
              : "el horario del operativo"
          }
          onAgregarEnSuLugar={(alternativa) => agregarEnSuLugar(pendienteCarga, alternativa)}
          onAgregarIgual={(motivo) => agregarIgual(pendienteCarga, motivo)}
          onVerReparto={() => {
            setPendienteCarga(null);
            setRepartoAbierto(true);
          }}
          onCancelar={() => setPendienteCarga(null)}
        />
      )}
    </section>
  );
};

export default PasoPersonal;
