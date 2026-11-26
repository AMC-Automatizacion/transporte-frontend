/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Matriz mensual de turnos (Instrucción y conductores)
 * Archivo: DrawerAsignarTurnos.tsx
 * Responsabilidad: El cajón único «Asignar turnos»: a quién, qué horario y desde cuándo, con vista previa.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-24
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A «APLICAR PATRÓN» Y A «CONTINUAR ROTACIÓN» (2026-10-24, cobertura simplificada). Tres
 * preguntas en palabras —¿A quién? ¿Qué horario? ¿Desde cuándo?— y una vista previa de cómo
 * quedará la primera persona. Lo que se escribe sale de las mismas piezas de antes:
 *
 * · los horarios tipo y el personalizado se despliegan con `planificarPatron` y SIEMPRE escriben
 *   el horario desde la fecha elegida (no hay «solo celdas vacías»): lo que ya tenía otro turno se
 *   reemplaza, y se dice cuánto;
 * · «Seguir el ciclo» es la propuesta del servidor (`proponerRotacion`, que no escribe), filtrada
 *   a celdas vacías: el ciclo nunca toca lo planificado;
 * · las ausencias no se tocan NUNCA, con ninguna opción.
 *
 * Abierto desde la fila de una persona, el alcance es solo ella: una tarjeta fija en lugar de la
 * lista, y los pasos se numeran 1 · ¿Qué horario? y 2 · ¿Desde cuándo?.
 *
 * El cajón no escribe: entrega los cambios y la matriz los envía en UN lote, con su «Deshacer».
 * Estados, letras y horarios salen de la configuración, así que en la DAF son los suyos.
 *
 * CONDUCTORES (2026-11-24, `config.modoConductores`; Instrucción no cambia): «Escalonar descansos»
 * (activo por omisión: el ciclo de cada conductor se desfasa para que no libren el mismo día),
 * rango Del/Al (mes completo), vista previa por conductor con la fila de cobertura del rango y su
 * aviso, «Generar propuesta del mes…» en el paso del horario y el pie «N días de N conductores ·
 * del X al Y · reemplaza N días ya cargados».
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useEffect, useMemo, useState, type FC } from "react";

import DrawerLateral, { type EstadoPie } from "../../common/DrawerLateral.tsx";
import Boton from "../../common/Boton.tsx";
import SeccionDrawer from "../../common/SeccionDrawer.tsx";
import type { CambioCelda, PersonaCobertura } from "../../../interfaces/Cobertura.ts";
import {
  cambiosDelCiclo,
  DIAS_VISTA_PREVIA,
  LARGO_MAXIMO_CICLO,
  LARGO_MINIMO_CICLO,
  letrasDelEditor,
  patronLunesAViernes,
  personasSinNingunTurno,
  resumenAsignacion,
  siguienteEnEditor,
  vistaPrevia,
} from "../../../utils/asignarTurnos.util.ts";
import {
  desplazarMes,
  nombreDiaSemana,
  nombreMes,
  planificarPatron,
} from "../../../utils/cobertura.util.ts";
import { expandirPatronCon } from "../../../utils/matrizTurnos.util.ts";
import { fechaEnPalabras } from "../../../utils/texto.util.ts";
import {
  desfaseDeArranque,
  desfaseEscalonado,
  diasSeguidosAntes,
  rotarCiclo,
} from "../../../utils/turnosConductores.util.ts";
import type { ConfigMatriz } from "./configMatriz.ts";

type DrawerAsignarTurnosProps = {
  mes: string;
  dias: string[];
  /** Todas las personas de la matriz: la lista de «¿A quién?». */
  personas: PersonaCobertura[];
  /** Quiénes llegan marcados, según desde dónde se abrió (todos o los que faltan). */
  marcadasIniciales: number[];
  /**
   * Abierto desde el icono de una fila: el alcance es SOLO esa persona (`marcadasIniciales[0]`).
   * En lugar de «¿A quién?» va una tarjeta fija, y los pasos se numeran 1 y 2.
   */
  unaPersona?: boolean;
  config: ConfigMatriz;
  /** Los cambios y el aviso que se dirá tras escribirlos («Turnos asignados a …»). */
  onAplicar: (cambios: CambioCelda[], aviso: string) => void;
  onCerrar: () => void;
  /** Conductores: solicitudes de transporte por día, para la cobertura de la vista previa. */
  requeridos?: Record<string, number>;
  /** Conductores: «Generar propuesta del mes…» (cierra el cajón y abre la propuesta). */
  onGenerarPropuesta?: () => void;
  /**
   * Conductores (2026-11-26): el primer día que se puede asignar (hoy). Los anteriores van apagados en
   * «Desde» y nunca se escriben. Por omisión, el día 1.
   */
  primerDiaEditable?: number;
  /** Conductores: el máximo de días seguidos sin libre (la regla del día libre al arrancar). */
  maximoSinLibre?: number | null;
  /** «Corregir descansos»: abre con este patrón rápido y «Escalonar» ya elegidos. */
  patronInicial?: number;
};

/** La opción de horario elegida: una tarjeta. */
type Opcion =
  | { tipo: "semana" }
  | { tipo: "patron"; indice: number }
  | { tipo: "ciclo" }
  | { tipo: "personalizado" };

const mismaOpcion = (a: Opcion, b: Opcion): boolean =>
  a.tipo === b.tipo &&
  (a.tipo !== "patron" || (b.tipo === "patron" && a.indice === b.indice));

/** «Domingo 1 de noviembre»: la fecha completa sin el año (el mes ya lo dice el cajón). */
const fechaSinAnio = (fecha: string): string =>
  fechaEnPalabras(fecha).replace(/ de \d{4}$/, "");

/** «AG» de «AYALA GALÁRRAGA CAMILA»: las dos primeras palabras. */
const iniciales = (nombre: string): string =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0))
    .join("");

/** El día del mes sin el día de la semana: «30 de noviembre». */
const diaYMes = (fecha: string): string =>
  fechaSinAnio(fecha).replace(/^\S+ /, "");

const DrawerAsignarTurnos: FC<DrawerAsignarTurnosProps> = ({
  mes,
  dias,
  personas,
  marcadasIniciales,
  unaPersona = false,
  config,
  onAplicar,
  onCerrar,
  requeridos = {},
  onGenerarPropuesta,
  primerDiaEditable = 0,
  maximoSinLibre = null,
  patronInicial,
}) => {
  const { estados } = config;
  const dc = config.modoConductores ?? null;
  // Sin «¿A quién?» (una persona) los pasos empiezan en 1; con la lista, en 2.
  const paso = (numero: number): number => (unaPersona ? numero : numero + 1);
  const porValor = useMemo(
    () => new Map(estados.map((estado) => [estado.valor, estado])),
    [estados],
  );

  const [marcadas, setMarcadas] = useState<Set<number>>(
    () => new Set(marcadasIniciales),
  );
  const opcionInicial: Opcion =
    patronInicial !== undefined && config.patronesRapidos[patronInicial]
      ? { tipo: "patron", indice: patronInicial }
      : { tipo: "semana" };
  const [opcion, setOpcion] = useState<Opcion>(opcionInicial);
  const [personalizado, setPersonalizado] = useState<string[]>(
    () =>
      expandirPatronCon(config.patronesRapidos[0]?.patron ?? "", estados) ??
      estados.slice(0, 2).map((estado) => estado.valor),
  );
  // Conductores: los días pasados no se asignan (D1, solo en la pantalla).
  const desdeInicial = dc ? Math.min(primerDiaEditable, Math.max(dias.length - 1, 0)) : 0;
  const [desde, setDesde] = useState(desdeInicial);
  // Conductores: hasta qué día (el mes completo) y si se escalonan los descansos.
  const [hasta, setHasta] = useState(Math.max(dias.length - 1, 0));
  const [escalonar, setEscalonar] = useState(true);
  const hastaEfectivo = dc ? Math.max(hasta, desde) : dias.length - 1;

  // «Seguir el ciclo»: una sola consulta al abrir, para todas; luego se filtra por las marcadas.
  const [ciclo, setCiclo] = useState<{
    propuestas: CambioCelda[];
    estado: "cargando" | "listo" | "error";
  }>({ propuestas: [], estado: "cargando" });
  const { servicio } = config;
  const claveIds = personas.map((persona) => persona.funcionarioId).join(",");
  useEffect(() => {
    let vigente = true;
    const ids = claveIds ? claveIds.split(",").map(Number) : [];
    servicio
      .proponerRotacion(mes, ids)
      .then((respuesta) => {
        if (vigente) setCiclo({ propuestas: respuesta.propuestas, estado: "listo" });
      })
      .catch(() => {
        if (vigente) setCiclo({ propuestas: [], estado: "error" });
      });
    return () => {
      vigente = false;
    };
  }, [servicio, mes, claveIds]);

  const mesAnterior = nombreMes(desplazarMes(mes, -1)).replace(/ de \d{4}$/, "");
  const sinCiclo = ciclo.estado === "listo" && ciclo.propuestas.length === 0;
  const motivoCiclo =
    ciclo.estado === "cargando"
      ? "Buscando el ciclo…"
      : ciclo.estado === "error"
        ? "No se pudo leer el ciclo del mes anterior."
        : sinCiclo
          ? `${mesAnterior.charAt(0).toUpperCase()}${mesAnterior.slice(1)} no tiene turnos cargados`
          : null;

  const conTurnoDc = useMemo(() => new Set(dc?.conTurno ?? []), [dc]);
  const listaMarcadas = useMemo(
    () => personas.filter((persona) => marcadas.has(persona.funcionarioId)),
    [personas, marcadas],
  );
  const desdeFecha = dias[desde] ?? dias[0] ?? "";
  const esCiclo = opcion.tipo === "ciclo";

  /** El ciclo que se despliega (todas las opciones salvo «Seguir el ciclo»). */
  const patron = useMemo((): string[] | null => {
    if (opcion.tipo === "semana") {
      return patronLunesAViernes(desdeFecha, config.estadoDia, config.estadoDescanso);
    }
    if (opcion.tipo === "patron") {
      return expandirPatronCon(config.patronesRapidos[opcion.indice]?.patron ?? "", estados);
    }
    if (opcion.tipo === "personalizado") {
      // Las casillas se leen como el patrón libre de siempre: misma validación.
      return expandirPatronCon(letrasDelEditor(personalizado, estados), estados);
    }
    return null;
  }, [opcion, desdeFecha, config, estados, personalizado]);

  /*
    ASIGNAR SIEMPRE ESCRIBE EL HORARIO DESDE LA FECHA ELEGIDA (2026-10-24): no hay «solo celdas
    vacías», así que se despliega con `soloVacias: false` y solo viaja lo que de verdad cambia (un día
    que ya tiene ese turno no se reescribe). Las ausencias las omite siempre `planificarPatron`. El
    ciclo del servidor, en cambio, solo propone días vacíos.
  */
  const cambios = useMemo((): CambioCelda[] => {
    const hastaFecha = dias[hastaEfectivo] ?? "";
    if (esCiclo) {
      return cambiosDelCiclo(ciclo.propuestas, listaMarcadas, desdeFecha).filter(
        (cambio) => !dc || cambio.fecha <= hastaFecha,
      );
    }
    if (!patron) return [];
    const actual = new Map(
      listaMarcadas.flatMap((persona) =>
        persona.celdas.map((celda) => [`${persona.funcionarioId}|${celda.fecha}`, celda.estado]),
      ),
    );
    const indicesDias = dias.map((_, i) => i).filter((i) => i <= hastaEfectivo);
    // Escalonar (conductores): cada uno arranca su ciclo desfasado. «Lunes a viernes» va alineado
    // al calendario, así que no se desfasa. Quien ya llegó al máximo de días seguidos antes de «Desde»
    // arranca en su día libre (2026-11-26, D4), con o sin escalonar.
    const porPersona = !!dc && opcion.tipo !== "semana";
    let ordenAfectado = 0;
    const desplegados = porPersona
      ? listaMarcadas.flatMap((persona, indice) => {
          const arranque = desfaseDeArranque({
            previos: diasSeguidosAntes(persona.celdas, desde, conTurnoDc),
            maximo: maximoSinLibre,
            ciclo: patron,
            descanso: config.estadoDescanso,
            ordenEntreAfectados: ordenAfectado,
            escalonar,
          });
          if (arranque !== null) ordenAfectado += 1;
          const desfase =
            arranque ?? (escalonar ? desfaseEscalonado(indice, listaMarcadas.length, patron.length) : 0);
          return planificarPatron({
            personas: [persona],
            indicesDias,
            desdeIndice: desde,
            patron: rotarCiclo(patron, desfase),
            soloVacias: false,
          }).cambios;
        })
      : planificarPatron({
          personas: listaMarcadas,
          indicesDias,
          desdeIndice: desde,
          patron,
          soloVacias: false,
        }).cambios;
    return desplegados.filter(
      (cambio) => actual.get(`${cambio.funcionarioId}|${cambio.fecha}`) !== cambio.estado,
    );
  }, [esCiclo, ciclo.propuestas, listaMarcadas, desdeFecha, patron, dias, desde, hastaEfectivo, dc, escalonar, opcion.tipo, conTurnoDc, maximoSinLibre, config.estadoDescanso]);

  const resumen = resumenAsignacion(cambios, listaMarcadas, desde);
  const primera = listaMarcadas[0] ?? null;
  const previa = primera ? vistaPrevia(primera, desde, cambios) : [];

  const sinPersonas = marcadas.size === 0;
  const sinCambios = cambios.length === 0;
  const textoListo = `Se asignarán ${resumen.dias} ${resumen.dias === 1 ? "día" : "días"} de ${resumen.personas} ${
    resumen.personas === 1 ? config.sujeto.singular : config.sujeto.plural
  }`;
  const textoAusencias =
    resumen.ausencias === 0
      ? "Vacaciones, reposo y permisos nunca se tocan."
      : resumen.ausencias === 1
        ? "El día de vacaciones o permiso no se toca."
        : `Los ${resumen.ausencias} días de vacaciones o permisos no se tocan.`;
  const textoReemplazos =
    resumen.reemplazos === 0
      ? ""
      : resumen.reemplazos === 1
        ? "1 día que ya tenía otro turno se reemplaza."
        : `${resumen.reemplazos} días que ya tenían otro turno se reemplazan.`;
  // Conductores (2026-11-26): «Cambia N días (del X al Y) · N pasan a libre · N conductores», con
  // solo las celdas que de verdad cambian.
  const aLibre = cambios.filter((cambio) => cambio.estado === config.estadoDescanso).length;
  const textoListoConductores = `Cambia ${cambios.length} ${cambios.length === 1 ? "día" : "días"} (del ${Number(
    desdeFecha.slice(8, 10),
  )} al ${Number((dias[hastaEfectivo] ?? "").slice(8, 10))}) · ${aLibre} ${aLibre === 1 ? "pasa" : "pasan"} a libre · ${
    listaMarcadas.length
  } ${listaMarcadas.length === 1 ? config.sujeto.singular : config.sujeto.plural}`;
  const TEXTO_SIN_CAMBIOS_DC = "Sin cambios: el patrón ya coincide con lo cargado";
  const estadoPie: EstadoPie = sinPersonas
    ? {
        tono: "pendiente",
        texto: dc ? "Elija al menos un conductor" : `Elija al menos una ${config.sujeto.singular}`,
      }
    : sinCambios
      ? { tono: "pendiente", texto: dc ? TEXTO_SIN_CAMBIOS_DC : "Ya tiene ese horario" }
      : { tono: "listo", texto: dc ? textoListoConductores : textoListo };

  /*
    VISTA PREVIA DE CONDUCTORES: cada marcado con su resultado en el rango y, abajo, la cobertura
    de cada día (todos los conductores, con lo que se asignaría) frente a los requeridos.
  */
  const indicesRango = dias.map((_, i) => i).filter((i) => i >= desde && i <= hastaEfectivo);
  const nuevoEstado = new Map(cambios.map((cambio) => [`${cambio.funcionarioId}|${cambio.fecha}`, cambio.estado]));
  const estadoTras = (persona: PersonaCobertura, i: number): { estado: string | null; esAusencia: boolean } => {
    const celda = persona.celdas[i];
    if (!celda) return { estado: null, esAusencia: false };
    const clave = `${persona.funcionarioId}|${celda.fecha}`;
    return { estado: nuevoEstado.has(clave) ? (nuevoEstado.get(clave) ?? null) : celda.estado, esAusencia: celda.esAusencia };
  };
  const conTurno = new Set(dc?.conTurno ?? []);
  const coberturaRango = indicesRango.map((i) => {
    const con = personas.filter((persona) => {
      const tras = estadoTras(persona, i);
      return !tras.esAusencia && tras.estado !== null && conTurno.has(tras.estado);
    }).length;
    return { fecha: dias[i], con, requeridos: requeridos[dias[i]] ?? 0 };
  });
  const diasBajos = coberturaRango.filter((dia) => dia.con < dia.requeridos).length;
  // El aviso tras asignar: con el nombre si fue una sola persona.
  const unicaAfectada =
    resumen.personas === 1
      ? listaMarcadas.find((persona) => persona.funcionarioId === cambios[0]?.funcionarioId)
      : undefined;
  const aviso = unicaAfectada
    ? `Turnos asignados a ${unicaAfectada.nombre}`
    : `Turnos asignados a ${resumen.personas} ${config.sujeto.plural}`;

  const sucio =
    !mismaOpcion(opcion, opcionInicial) ||
    desde !== desdeInicial ||
    (!!dc && (hasta !== dias.length - 1 || !escalonar)) ||
    marcadas.size !== marcadasIniciales.length ||
    marcadasIniciales.some((id) => !marcadas.has(id));

  const alternar = (id: number) =>
    setMarcadas((actual) => {
      const siguiente = new Set(actual);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  /** Catorce cuadros con la letra y el color de cada estado (regla 6: la letra es la información). */
  const cuadros = (valores: (string | null)[], clave: string) => (
    <span className="flex flex-wrap gap-0.5" aria-hidden="true">
      {valores.map((valor, i) => {
        const estado = valor ? porValor.get(valor) : undefined;
        return (
          <span
            key={`${clave}-${i}`}
            className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-xs font-semibold ${
              estado?.clase ?? "border border-dashed border-base-300"
            }`}
          >
            {estado?.letra ?? ""}
          </span>
        );
      })}
    </span>
  );

  const repetir = (ciclo14: string[]) =>
    Array.from({ length: DIAS_VISTA_PREVIA }, (_, i) => ciclo14[i % ciclo14.length]);

  const tarjeta = (
    clave: Opcion,
    nombre: string,
    descripcion: string,
    valores: string[] | null,
    motivo: string | null = null,
  ) => {
    const elegida = mismaOpcion(opcion, clave);
    const apagada = motivo !== null;
    return (
      <button
        key={nombre}
        type="button"
        role="radio"
        aria-checked={elegida}
        aria-disabled={apagada}
        title={motivo ?? undefined}
        onClick={() => {
          if (!apagada) setOpcion(clave);
        }}
        className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left ${
          elegida ? "border-primary bg-primary/10" : "border-base-300"
        } ${apagada ? "cursor-not-allowed text-app-disabled" : "cursor-pointer hover:bg-base-200"}`}
      >
        <span className={`text-sm font-semibold ${apagada ? "" : "text-app-strong"}`}>{nombre}</span>
        <span className="text-xs text-app-muted">{motivo ?? descripcion}</span>
        {valores && !apagada && cuadros(repetir(valores), nombre)}
      </button>
    );
  };

  const nombreDescanso = porValor.get(config.estadoDescanso)?.nombre.toLowerCase() ?? "";
  // La vista de «lunes a viernes» en la tarjeta arranca en lunes, para leerse como semana.
  const semanaDesdeLunes = patronLunesAViernes(
    "2026-10-05",
    config.estadoDia,
    config.estadoDescanso,
  );

  return (
    <DrawerLateral
      abierto
      ancho="md"
      titulo="Asignar turnos"
      subtitulo={`${config.contexto} · ${nombreMes(mes).charAt(0).toUpperCase()}${nombreMes(mes).slice(1)}`}
      onCerrar={onCerrar}
      sucio={sucio}
      textoGuardar="Asignar turnos"
      onGuardar={() => onAplicar(cambios, aviso)}
      estadoPie={estadoPie}
      motivoGuardar={
        sinPersonas
          ? dc
            ? "Elija al menos un conductor."
            : `Elija al menos una ${config.sujeto.singular}.`
          : sinCambios
            ? dc
              ? `${TEXTO_SIN_CAMBIOS_DC}.`
              : "Ya tiene ese horario."
            : null
      }
    >
      {/* Abierto desde la fila de una persona: sin lista, una tarjeta fija con ella. */}
      {unaPersona && primera ? (
        <div
          className="flex items-center gap-3 rounded-xl border border-base-300 p-3"
          aria-label={`Se asignan turnos a ${primera.nombre}`}
        >
          <span
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary"
            aria-hidden="true"
          >
            {iniciales(primera.nombre)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-app-strong">{primera.nombre}</span>
            <span className="text-xs text-app-muted">{primera.zona ?? config.grupo.sinGrupo}</span>
          </span>
        </div>
      ) : (
        <SeccionDrawer titulo="1 · ¿A quién?" rejilla={false}>
          <div className="flex flex-wrap gap-3 text-sm">
            <Boton
              variante="enlace"
              tamano="sm"
              onClick={() => setMarcadas(new Set(personas.map((p) => p.funcionarioId)))}
            >
              Todos
            </Boton>
            <Boton variante="enlace" tamano="sm" onClick={() => setMarcadas(new Set())}>
              Ninguno
            </Boton>
            <Boton
              variante="enlace"
              tamano="sm"
              onClick={() =>
                setMarcadas(new Set(personasSinNingunTurno(personas).map((p) => p.funcionarioId)))
              }
            >
              Solo quienes no tienen turno
            </Boton>
          </div>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2" aria-label={`${config.sujeto.plural} a las que se asignan turnos`}>
            {personas.map((persona) => (
              <li key={persona.funcionarioId}>
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-base-300 p-2">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm mt-0.5"
                    checked={marcadas.has(persona.funcionarioId)}
                    onChange={() => alternar(persona.funcionarioId)}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-app-strong" title={persona.nombre}>
                      {persona.nombre}
                    </span>
                    <span className="text-xs text-app-muted">
                      {persona.zona ?? config.grupo.sinGrupo}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </SeccionDrawer>
      )}

      <SeccionDrawer titulo={`${paso(1)} · ¿Qué horario?`} rejilla={false}>
        <div role="radiogroup" aria-label="Horario" className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {tarjeta(
            { tipo: "semana" },
            "Lunes a viernes de día",
            `${nombreDescanso.charAt(0).toUpperCase()}${nombreDescanso.slice(1)} sábado y domingo`,
            semanaDesdeLunes,
          )}
          {config.patronesRapidos.map((rapido, indice) =>
            tarjeta(
              { tipo: "patron", indice },
              rapido.nombre,
              rapido.descripcion,
              expandirPatronCon(rapido.patron, estados),
            ),
          )}
          {tarjeta(
            { tipo: "ciclo" },
            `Seguir el ciclo de ${mesAnterior}`,
            `Continúa el ciclo de cada ${config.sujeto.singular} en los días vacíos`,
            null,
            motivoCiclo,
          )}
          {tarjeta(
            { tipo: "personalizado" },
            "Personalizado",
            "Arme su propio ciclo tocando los días",
            personalizado,
          )}
        </div>
        {dc && (
          <label className="flex cursor-pointer items-start gap-2 text-13">
            <input
              type="checkbox"
              className="checkbox checkbox-sm mt-0.5"
              checked={escalonar}
              onChange={(evento) => setEscalonar(evento.target.checked)}
            />
            <span>
              <strong>Escalonar descansos</strong> · desfasa el ciclo de cada conductor para que no
              libren el mismo día
            </span>
          </label>
        )}
        {dc && maximoSinLibre ? (
          <span className="text-12 text-ayuda" data-nota-arranque>
            Si un conductor ya supera {maximoSinLibre} días seguidos, el ciclo empieza con su día libre.
          </span>
        ) : null}
        {/* 2026-11-26 (D3): la propuesta del mes es una opción más de «¿Qué horario?», no un enlace. */}
        {dc && onGenerarPropuesta && (
          <button
            type="button"
            onClick={onGenerarPropuesta}
            className="flex cursor-pointer flex-col items-start gap-1 rounded-card border border-dashed border-base-300 p-3 text-left hover:bg-base-200"
            data-propuesta-mes
          >
            <span className="text-sm font-semibold text-app-strong">Propuesta del mes</span>
            <span className="text-xs text-app-muted">
              El sistema arma el mes completo según la cobertura; la revisa antes de aplicarla.
            </span>
          </button>
        )}

        {opcion.tipo === "personalizado" && (
          <div className="flex flex-col gap-2 rounded-lg border border-base-300 p-3">
            <span className="text-xs text-app-muted">
              Toque cada día para cambiarlo: {estados.map((e) => e.nombre).join(" → ")}.
            </span>
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Días del ciclo">
              {personalizado.map((valor, i) => {
                const estado = porValor.get(valor);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Día ${i + 1} del ciclo: ${estado?.nombre ?? ""}`}
                    onClick={() =>
                      setPersonalizado((actual) =>
                        actual.map((v, j) => (j === i ? siguienteEnEditor(v, estados) : v)),
                      )
                    }
                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-xs font-semibold ${
                      estado?.clase ?? ""
                    }`}
                  >
                    {estado?.letra}
                  </button>
                );
              })}
              <Boton
                tamano="sm"
                aria-label="Quitar un día del ciclo"
                motivoDeshabilitado={
                  personalizado.length <= LARGO_MINIMO_CICLO
                    ? `El ciclo tiene al menos ${LARGO_MINIMO_CICLO} días.`
                    : null
                }
                onClick={() => setPersonalizado((actual) => actual.slice(0, -1))}
              >
                −
              </Boton>
              <Boton
                tamano="sm"
                aria-label="Agregar un día al ciclo"
                motivoDeshabilitado={
                  personalizado.length >= LARGO_MAXIMO_CICLO
                    ? `El ciclo tiene como mucho ${LARGO_MAXIMO_CICLO} días.`
                    : null
                }
                onClick={() =>
                  setPersonalizado((actual) => [...actual, estados[0]?.valor ?? ""])
                }
              >
                +
              </Boton>
              <span className="text-xs text-app-muted">
                Ciclo de {personalizado.length} días
              </span>
            </div>
          </div>
        )}
      </SeccionDrawer>

      <SeccionDrawer titulo={`${paso(2)} · ¿Desde cuándo?`} rejilla={false}>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select
            className="select select-bordered select-sm"
            aria-label="Desde el día"
            value={desde}
            onChange={(evento) => setDesde(Number(evento.target.value))}
          >
            {dias.map((fecha, indice) => (
              <option key={fecha} value={indice} disabled={!!dc && indice < primerDiaEditable}>
                {fechaSinAnio(fecha)}
              </option>
            ))}
          </select>
          {dias.length > 0 && !dc && (
            <span className="text-app-muted">hasta el {diaYMes(dias[dias.length - 1])}</span>
          )}
          {dc && dias.length > 0 && (
            <>
              <span className="text-app-muted">al</span>
              <select
                className="select select-bordered select-sm"
                aria-label="Hasta el día"
                value={hastaEfectivo}
                onChange={(evento) => setHasta(Number(evento.target.value))}
              >
                {dias.map((fecha, indice) =>
                  indice < desde ? null : (
                    <option key={fecha} value={indice}>
                      {fechaSinAnio(fecha)}
                    </option>
                  ),
                )}
              </select>
              <span className="text-xs text-app-muted" data-nota-desde>
                {primerDiaEditable > 0 && primerDiaEditable < dias.length
                  ? `· desde hoy (${Number(dias[primerDiaEditable].slice(8, 10))}); los días pasados no se modifican · las ausencias se respetan`
                  : "· las ausencias se respetan"}
              </span>
            </>
          )}
        </div>

        {dc && listaMarcadas.length > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border border-base-300 p-3">
            <span className="text-sm font-semibold text-app-strong">Vista previa</span>
            <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
              {listaMarcadas.map((persona) => (
                <div key={persona.funcionarioId} className="contents">
                  <span className="truncate text-xs font-semibold text-app-strong" title={persona.nombre}>
                    {persona.nombre.split(/\s+/).slice(0, 2).join(" ")}
                  </span>
                  <span
                    className="flex flex-wrap gap-0.5"
                    aria-label={`Vista previa de ${persona.nombre}`}
                  >
                    {indicesRango.map((i) => {
                      const tras = estadoTras(persona, i);
                      const ausencia = tras.esAusencia
                        ? config.ausencias.find((x) => x.valor === tras.estado)
                        : undefined;
                      const estado = tras.estado ? porValor.get(tras.estado) : undefined;
                      return (
                        <span
                          key={i}
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-xs font-semibold ${
                            ausencia?.clase ?? estado?.clase ?? "border border-dashed border-base-300"
                          }`}
                          title={`${fechaSinAnio(dias[i])} · ${ausencia?.nombre ?? estado?.nombre ?? "sin turno"}`}
                        >
                          {ausencia?.letra ?? estado?.letra ?? "·"}
                        </span>
                      );
                    })}
                  </span>
                </div>
              ))}
              <span className="text-xs text-app-muted">Cobertura</span>
              <span className="flex flex-wrap gap-0.5" aria-label="Cobertura del rango">
                {coberturaRango.map((dia) => (
                  <span
                    key={dia.fecha}
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-xs font-semibold ${
                      dia.con >= dia.requeridos
                        ? "bg-exito-fondo text-exito-texto"
                        : "bg-error-fondo text-error-texto"
                    }`}
                    title={`${fechaSinAnio(dia.fecha)} · ${dia.con} con turno · ${dia.requeridos} requeridos`}
                  >
                    {dia.con}
                  </span>
                ))}
              </span>
            </div>
            <p
              className={`text-xs ${diasBajos > 0 ? "text-error-texto" : "text-exito-texto"}`}
              role="status"
            >
              {diasBajos > 0
                ? `⚠ ${diasBajos} ${diasBajos === 1 ? "día" : "días"} con menos conductores que operativos con transporte.`
                : "✓ Cobertura suficiente todos los días del rango."}
            </p>
          </div>
        )}

        {primera && !dc && (
          <div className="flex flex-col gap-2 rounded-lg border border-base-300 p-3">
            <span className="text-sm font-semibold text-app-strong">
              Así quedará {primera.nombre} (primeras dos semanas)
            </span>
            {/* Dos semanas, una por renglón de siete días. */}
            <div className="flex flex-col gap-1" aria-label={`Vista previa de ${primera.nombre}`}>
              {[previa.slice(0, 7), previa.slice(7)].map((semana, numero) => (
                <div key={numero} className="flex gap-1">
                  {semana.map((dia) => {
                    const estado = dia.estado ? porValor.get(dia.estado) : undefined;
                    const ausencia = dia.esAusencia
                      ? config.ausencias.find((a) => a.valor === dia.estado)
                      : undefined;
                    const nombre = ausencia?.nombre ?? estado?.nombre ?? "sin turno";
                    return (
                      <span
                        key={dia.fecha}
                        className="flex flex-1 flex-col items-center gap-0.5 text-xs text-app-muted"
                      >
                        <span>{nombreDiaSemana(dia.fecha).slice(0, 2)}</span>
                        <span
                          className={`inline-flex h-6 w-full items-center justify-center rounded-sm text-xs font-semibold ${
                            ausencia?.clase ?? estado?.clase ?? "border border-dashed border-base-300"
                          }`}
                          title={`${fechaSinAnio(dia.fecha)} · ${nombre}`}
                        >
                          {ausencia?.letra ?? estado?.letra ?? ""}
                        </span>
                        <span>{Number(dia.fecha.slice(8, 10))}</span>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="text-sm text-app-label" role="status">
              {[sinCambios ? "Ya tiene ese horario." : `${textoListo}.`, textoAusencias, textoReemplazos]
                .filter(Boolean)
                .join(" ")}
            </p>
          </div>
        )}
      </SeccionDrawer>
      {/* Que el pie fijo no tape la vista previa ni la Cobertura. */}
      <div aria-hidden="true" className="h-16 shrink-0" />
    </DrawerLateral>
  );
};

export default DrawerAsignarTurnos;
