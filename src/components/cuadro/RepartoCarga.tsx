/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo / Mis operativos
 * Archivo: RepartoCarga.tsx
 * Responsabilidad: Mostrar —y dejar agregar/quitar— el reparto de carga del personal del formulario.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-01
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * SOLO EL CONTENIDO DEL REPARTO, NO EL CONTENEDOR. Lo envuelve un `DrawerLateral` (P-01 alta) o una
 * vista dentro del cajón de edición (P-01 propio / P-02). Reusa los `candidatos` que ya trajo
 * `GET /personal/elegible` con sus dos señales advisory —FATIGA (seguridad, absoluta) y EQUIDAD
 * (reparto, frente a la CUOTA JUSTA = media del grupo)— y NO recalcula nada ni pide al servidor.
 *
 * Reemplaza la tabla de columnas (Unidad/Índice/Fatiga/Reparto/Desviación) por una fila con BARRA:
 * el índice sobre una escala común, con la marca de la cuota, y el estado SIEMPRE en texto bajo la
 * barra (regla 6: nunca solo color).
 *
 * EL COLOR DE LA BARRA ES EL SEMÁFORO DE FATIGA (2026-10-01), los MISMOS tokens (`TONO_CARGA`) que el badge «Carga
 * X» de la lista: verde=baja, lavanda=media, naranja=alta (diccionario único desde el 2026-11-27). Así una persona se ve del mismo color aquí y
 * en la lista. La POSICIÓN frente a la cuota NO se comunica con color —se lee con la marca vertical
 * de la cuota y el texto bajo la barra—, y los CONTEOS de las tarjetas y el texto «bajo/en/sobre su
 * parte» salen de `clasificarReparto`. Solo el ANCHO de la barra va en `style` inline (dato).
 *
 * AGREGAR/QUITAR NO DECIDE AQUÍ el modo de guardado: llama a `onAgregar`/`onQuitar`, que la pantalla
 * conecta a su estado (borrador en el alta, diferido en la edición y en el aporte). El
 * `modo` solo cambia los textos (franja informativa, rótulo del botón y de los grupos).
 *
 * TAMBIÉN LOS CONDUCTORES DE LA DAF (2026-10-30). Las filas son `FilaReparto` (`personal.util.ts`),
 * no la persona del registro: el cajón de candidatos de «Planificar el día» arma las suyas con
 * `filaDeCandidato` (`planificarDia.util.ts`) y
 * usa el modo «consulta», sin «Agregar/Quitar», porque allí se asigna desde la fila del candidato
 * (con su placa). El personal las arma con `filaDePersona`; para él nada cambia.
 *
 * EL NIVEL ES `fila.nivel` (2026-10-30): en el personal, la carga por OPERATIVOS de la semana
 * (`nivelCarga`), la misma de la etiqueta de la lista; en la DAF, la fatiga del conductor. El ANCHO
 * de la barra sigue siendo el índice de horas.
 *
 * CARGA CIRCULAR DEL PERSONAL (2026-11-27, plan `PLAN-carga-circular.md`): con `semaforo="personal"`
 * (Editar operativo, adicional, patrulla y Jornada) cada fila lleva el anillo `ui/CargaRing` de 46 px,
 * el funcionario (nombre y cargo), «N op.» y la carga en el color de su nivel —el que decide la API
 * por operativos (`claseDeFila`, desde el 2026-11-30), el mismo de los conteos—, con «· +X,X» si
 * además pasa la cuota; las tarjetas de
 * resumen van con los tres colores y cada grupo de menor a mayor índice. La DAF (`fatiga`, por
 * omisión) sigue con su barra.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, type FC } from "react";

import {
  claseDeNivelCarga,
  clasificarReparto,
  NOMBRE_AREA,
  TONO_CARGA,
  type ClaseReparto,
  type FilaReparto,
} from "../../utils/personal.util.ts";
import type { NivelFatiga } from "../../interfaces/Personal.ts";
import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import CargaRing from "../ui/CargaRing.tsx";
import BadgeCarga from "./BadgeCarga.tsx";
import { CLASE_TEXTO_CARGA, nivelDeClase, TEXTO_NIVEL_CARGA } from "../../utils/cargaPersonal.util.ts";
import { conUnDecimal } from "../../utils/listaPersonal.util.ts";

/**
 * Cómo se guarda lo que se agrega/quita, SOLO para el texto (las acciones las resuelve la pantalla):
 *   · borrador  (P-01 alta): pasa al formulario y se registra con «Registrar operativo».
 *   · diferido  (edición P-01/P-02 y aporte): se aplica al «Guardar cambios». Desde el 2026-10-29
 *     el aporte ya no guarda al instante: el modo «inmediato» se retiró.
 *   · consulta  (DAF, 2026-10-30): solo se mira; se asigna desde la lista de conductores sugeridos.
 */
export type ModoReparto = "borrador" | "diferido" | "consulta";

type RepartoCargaProps = {
  /** Mismo listado que alimenta el selector; se leen sus señales ya calculadas. */
  personas: readonly FilaReparto[];
  /** Cuota justa del grupo (la misma para todos). */
  cuota: number | undefined;
  /** Ids ya agregados/asignados a este operativo. */
  idsAgregados: number[];
  /** Sin manejadores (modo «consulta») las filas no llevan botón. */
  onAgregar?: (id: number) => void;
  onQuitar?: (id: number) => void;
  modo: ModoReparto;
  /** `personal`: anillo de carga y semáforo contra la cuota; `fatiga` (DAF): la barra de siempre. */
  semaforo?: "personal" | "fatiga";
};

/** La franja informativa de arriba, según cómo se guarda lo que se hace aquí. */
const FRANJA_MODO: Record<ModoReparto, string> = {
  borrador:
    "Lo que agregue aquí pasa al formulario y se registra con «Registrar operativo».",
  diferido: "Los cambios se aplican al pulsar «Guardar cambios».",
  consulta:
    "Solo consulta: asigne al conductor desde la lista de conductores sugeridos.",
};

/** «+3.3» / «−6.4» / «0»: el signo hace ver de un lado quién sobra y quién falta de su parte. */
const conSigno = (valor: number): string =>
  valor > 0 ? `+${valor}` : String(valor);

/** El nivel en una palabra, para el tooltip: «carga alta». */
const PALABRA_FATIGA: Record<NivelFatiga, string> = {
  VERDE: "baja",
  AMBAR: "media",
  ROJO: "alta",
};

/** «1 operativo» / «N operativos»: el plural se escribe bien, no «1 operativos». */
const textoOperativos = (cantidad: number): string =>
  `${cantidad} ${cantidad === 1 ? "operativo" : "operativos"}`;

/** El estado de equidad en palabras, con el número de desviación cuando corresponde. */
const textoEquidad = (persona: FilaReparto, clase: ClaseReparto): string => {
  if (clase === "en") return "en su parte";
  const lado = clase === "bajo" ? "bajo su parte" : "sobre su parte";
  return persona.desviacionCarga !== undefined
    ? `${conSigno(persona.desviacionCarga)} ${lado}`
    : lado;
};

/**
 * Renglón de texto bajo la barra: «Índice 25 · +11.5 sobre su parte». La fatiga YA NO va aquí —vive
 * en el badge «Carga X» de la izquierda—; aquí solo el índice y la posición frente a la cuota.
 */
const detalleDeCarga = (persona: FilaReparto, clase: ClaseReparto): string => {
  const equidad = textoEquidad(persona, clase);
  return equidad
    ? `Índice ${persona.indiceCarga} · ${equidad}`
    : `Índice ${persona.indiceCarga}`;
};

/** Tooltip completo: «<nombre> · carga <x> · índice <n> · cuota <c> · <desviación>». */
const tooltipDeCarga = (
  persona: FilaReparto,
  clase: ClaseReparto,
  cuota: number | undefined,
): string => {
  const partes = [persona.nombre];
  if (persona.nivel)
    partes.push(`carga ${PALABRA_FATIGA[persona.nivel]}`);
  partes.push(`índice ${persona.indiceCarga}`);
  if (cuota !== undefined) partes.push(`cuota ${cuota}`);
  const equidad = textoEquidad(persona, clase);
  if (equidad) partes.push(equidad);
  return partes.join(" · ");
};

/**
 * La clase de la fila: en el personal, la carga que decide la API por operativos (`fila.nivel` =
 * `nivelCarga`, 2026-11-30); sin ella, y en la DAF, la equidad contra la cuota.
 */
const claseDeFila = (
  persona: FilaReparto,
  cuota: number | undefined,
  esPersonal: boolean,
): ClaseReparto =>
  (esPersonal ? claseDeNivelCarga(persona.nivel) : undefined) ??
  clasificarReparto(persona.indiceCarga, cuota, persona.nivelEquidad);

const RepartoCarga: FC<RepartoCargaProps> = ({
  personas,
  cuota,
  idsAgregados,
  onAgregar,
  onQuitar,
  modo,
  semaforo = "fatiga",
}) => {
  const esPersonal = semaforo === "personal";
  const esBorrador = modo === "borrador";
  const esConsulta = modo === "consulta";
  const rotuloAgregar = esBorrador ? "+ Agregar" : "+ Asignar";
  const rotuloChipAgregado = esBorrador ? "Agregado" : "Asignado aquí";

  const {
    disponibles,
    agregados,
    noDisponibles,
    escala,
    bajo,
    en,
    sobre,
    unidadUnica,
  } = useMemo(() => {
    const conCarga = personas.filter(
      (persona) => persona.indiceCarga !== undefined,
    );
    const agregadosSet = new Set(idsAgregados);
    // Si todas las personas son de la misma unidad, la unidad no se repite en cada fila.
    const unidadUnica =
      new Set(conCarga.map((persona) => persona.area)).size <= 1;

      const disponibles = conCarga
        .filter((persona) => persona.elegible && !agregadosSet.has(persona.id))
        // Menor carga arriba: los mejores candidatos para repartir (como el selector).
        .slice()
        .sort((a, b) => (a.indiceCarga ?? 0) - (b.indiceCarga ?? 0));
      // De menor a mayor índice también los agregados y los no disponibles.
      const porIndice = (a: FilaReparto, b: FilaReparto) => (a.indiceCarga ?? 0) - (b.indiceCarga ?? 0);
      const agregados = conCarga.filter((persona) =>
        agregadosSet.has(persona.id),
      ).sort(porIndice);
      const noDisponibles = conCarga.filter(
        (persona) => !persona.elegible && !agregadosSet.has(persona.id),
      ).sort(porIndice);

      // Escala común para todas las barras: el máximo entre índices y cuota, con 10 % de aire.
      const maximo = Math.max(
        cuota ?? 0,
        ...conCarga.map((persona) => persona.indiceCarga ?? 0),
      );
      const escala = maximo > 0 ? maximo * 1.1 : 1;

      // Conteos con la MISMA clasificación que colorea la barra: los tres suman el total.
      let bajo = 0;
      let en = 0;
      let sobre = 0;
      for (const persona of conCarga) {
        const clase = claseDeFila(persona, cuota, esPersonal);
        if (clase === "bajo") bajo += 1;
        else if (clase === "sobre") sobre += 1;
        else en += 1;
      }

      return {
        disponibles,
        agregados,
        noDisponibles,
        escala,
        bajo,
        en,
        sobre,
        unidadUnica,
      };
    }, [personas, idsAgregados, cuota, esPersonal]);

  const hayCarga =
    disponibles.length + agregados.length + noDisponibles.length > 0;

  const cuotaPct =
    cuota !== undefined ? Math.min(100, (cuota / escala) * 100) : null;

  /** Agregar o quitar a la derecha (los no disponibles y la consulta, sin botón). */
  const accionDeFila = (persona: FilaReparto, variante: "disponible" | "agregado" | "noDisponible") =>
    !esConsulta && (
      <div className="flex w-full justify-end sm:w-24 sm:shrink-0">
        {variante === "disponible" && onAgregar && (
          <Button variante="soft" tamano="sm" onClick={() => onAgregar(persona.id)}>
            {rotuloAgregar}
          </Button>
        )}
        {variante === "agregado" && onQuitar && (
          <Button variante="softError" tamano="sm" onClick={() => onQuitar(persona.id)}>
            Quitar
          </Button>
        )}
      </div>
    );

  /**
   * La fila del PERSONAL (2026-11-27): anillo · funcionario (nombre y cargo) · «N op.» · carga en su
   * color (en alta, «· +X,X» sobre la cuota) · acción.
   */
  const filaPersonal = (
    persona: FilaReparto,
    variante: "disponible" | "agregado" | "noDisponible",
    clase: ClaseReparto,
  ) => {
    const nivel = nivelDeClase(clase);
    const sobre =
      nivel === "alta" && persona.indiceCarga !== undefined && cuota !== undefined
        ? (persona.desviacionCarga ?? persona.indiceCarga - cuota)
        : null;
    return (
      <li key={persona.id} className="flex flex-wrap items-center gap-3 px-1 py-2 sm:flex-nowrap" data-reparto-persona={persona.id}>
        {persona.indiceCarga !== undefined && (
          <CargaRing indice={persona.indiceCarga} nivel={nivel} cuota={cuota} tamano="lg" />
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words font-medium">{persona.nombre}</p>
          <p className="text-xs text-app-muted">
            {[persona.cargo, !unidadUnica && persona.area ? NOMBRE_AREA[persona.area] : null]
              .filter(Boolean)
              .join(" · ") || "Sin cargo"}
          </p>
          {(persona.sugerido || variante === "agregado") && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {persona.sugerido && <Badge variante="primary">Sugerido</Badge>}
              {variante === "agregado" && <Badge variante="ghost">{rotuloChipAgregado}</Badge>}
            </div>
          )}
          {variante === "noDisponible" && persona.motivo && (
            <p className="mt-0.5 text-xs text-app-muted">No disponible: {persona.motivo}</p>
          )}
        </div>
        <span className="w-14 shrink-0 text-xs text-app-muted" data-operativos-semana="">
          {persona.operativosAsignados ?? 0} op.
        </span>
        <b className={`w-36 shrink-0 text-xs ${CLASE_TEXTO_CARGA[nivel]}`} data-nivel-carga={nivel}>
          {TEXTO_NIVEL_CARGA[nivel]}
          {sobre !== null && sobre > 0 && ` · +${conUnDecimal(sobre)}`}
        </b>
        {accionDeFila(persona, variante)}
      </li>
    );
  };

  /** Una fila de persona: nombre + chips a la izquierda, barra al centro, acción a la derecha. */
  const Fila = (
    persona: FilaReparto,
    variante: "disponible" | "agregado" | "noDisponible",
  ) => {
    const indice = persona.indiceCarga ?? 0;
    const anchoPct = Math.min(100, (indice / escala) * 100);
    const clase = claseDeFila(persona, cuota, esPersonal);
    if (esPersonal) return filaPersonal(persona, variante, clase);
    return (
      <li
        key={persona.id}
        className="flex flex-wrap items-center gap-3 px-1 py-2 sm:flex-nowrap"
      >
        {/* IZQUIERDA (~210px): nombre (hasta 2 líneas, sin ellipsis), operativos y chips. */}
        <div className="w-full min-w-0 sm:w-52 sm:shrink-0">
          <p className="break-words font-medium">{persona.nombre}</p>
          <p className="text-xs text-app-muted">
            {textoOperativos(persona.operativosAsignados ?? 0)}
            {!unidadUnica && persona.area
              ? ` · ${NOMBRE_AREA[persona.area]}`
              : ""}
          </p>
          <div className="mt-0.5 flex flex-wrap gap-1">
            {/* Badge de carga = el MISMO de la lista; da el color de la barra en palabras. */}
            {persona.nivel && (
              <BadgeCarga nivel={persona.nivel} />
            )}
            {persona.sugerido && (
              <Badge variante="primary">Sugerido</Badge>
            )}
            {variante === "agregado" && (
              <Badge variante="ghost">{rotuloChipAgregado}</Badge>
            )}
          </div>
        </div>

        {/* CENTRO: barra con la marca de la cuota + el estado en texto debajo. */}
        <div className="min-w-0 flex-1">
          <div
            className="relative h-2.5 w-full rounded-full bg-base-200"
            title={tooltipDeCarga(persona, clase, cuota)}
          >
            <div
              className={`absolute left-0 top-0 h-full rounded-full ${
                persona.nivel
                  ? TONO_CARGA[persona.nivel]
                  : "bg-base-content/40"
              }`}
              style={{ width: `${anchoPct}%` }}
            />
            {cuotaPct !== null && (
              <div
                className="absolute top-0 h-full w-0.5 bg-base-content/60"
                style={{ left: `${cuotaPct}%` }}
                aria-hidden="true"
              />
            )}
          </div>
          <p className="mt-1 text-xs text-app-muted">
            {detalleDeCarga(persona, clase)}
          </p>
          {variante === "noDisponible" && persona.motivo && (
            <p className="mt-0.5 text-xs text-app-muted">
              No disponible: {persona.motivo}
            </p>
          )}
        </div>

        {/* DERECHA: agregar/quitar (outline); los no disponibles —y la consulta— no tienen botón. */}
        {!esConsulta && (
          <div className="flex w-full justify-end sm:w-24 sm:shrink-0">
            {variante === "disponible" && onAgregar && (
              <Button variante="soft" tamano="sm" onClick={() => onAgregar(persona.id)}>
                {rotuloAgregar}
              </Button>
            )}
            {variante === "agregado" && onQuitar && (
              <Button variante="softError" tamano="sm" onClick={() => onQuitar(persona.id)}>
                Quitar
              </Button>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* FRANJA INFORMATIVA SEGÚN EL MODO: alerta info, sin alertas grises (2026-11-27). */}
      <Alert variante="info">{FRANJA_MODO[modo]}</Alert>

      {/* 4 TARJETAS DE RESUMEN: los tres conteos suman el total de personas con carga. */}
      {esPersonal ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-box border border-base-300 p-3">
            <p className="text-lg font-semibold">{cuota === undefined ? "—" : conUnDecimal(cuota)}</p>
            <p className="text-xs text-app-muted">Cuota justa del puesto</p>
          </div>
          <div className="rounded-box border border-exito-borde bg-exito-fondo p-3" data-resumen-carga="baja">
            <p className="text-lg font-semibold text-carga-baja-texto">{bajo}</p>
            <p className="text-xs text-carga-baja-texto">Carga baja · pueden recibir más</p>
          </div>
          <div className="rounded-box border border-aviso-borde bg-aviso-fondo p-3" data-resumen-carga="media">
            <p className="text-lg font-semibold text-carga-media-texto">{en}</p>
            <p className="text-xs text-carga-media-texto">Carga media</p>
          </div>
          <div className="rounded-box border border-error-borde bg-error-fondo p-3" data-resumen-carga="alta">
            <p className="text-lg font-semibold text-carga-alta-texto">{sobre}</p>
            <p className="text-xs text-carga-alta-texto">Carga alta · ya con carga de más</p>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-box border border-base-300 p-3">
          <p className="text-xs text-app-muted">Cuota justa</p>
          <p className="text-lg font-semibold">{cuota ?? "—"}</p>
        </div>
        <div className="rounded-box border border-base-300 p-3">
          <p className="text-xs text-app-muted">Bajo su parte</p>
          <p className="text-lg font-semibold">{bajo}</p>
          <p className="text-xs text-app-muted">pueden recibir más</p>
        </div>
        <div className="rounded-box border border-base-300 p-3">
          <p className="text-xs text-app-muted">En su parte</p>
          <p className="text-lg font-semibold">{en}</p>
        </div>
        <div className="rounded-box border border-base-300 p-3">
          <p className="text-xs text-app-muted">Sobre su parte</p>
          <p className="text-lg font-semibold">{sobre}</p>
          <p className="text-xs text-app-muted">ya con carga de más</p>
        </div>
      </div>
      )}

      {/* LEYENDA: el COLOR es el nivel de carga (muestras en barra); la cuota, la marca vertical. Regla 6. */}
      {!esPersonal && (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-app-muted">
        <span className="font-medium text-base-content">Color = carga:</span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-5 rounded-full bg-success" />
          baja
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-5 rounded-full bg-info" />
          media
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-5 rounded-full bg-warning" />
          alta
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-0.5 bg-base-content/60" />
          cuota justa{cuota !== undefined ? ` (${cuota})` : ""}
        </span>
      </div>
      )}

      {!hayCarga ? (
        <p className="px-1 py-2 text-sm text-app-muted">
          Todavía no hay carga calculada para este personal.
        </p>
      ) : (
        <>
          {/* DISPONIBLES, de menor a mayor carga (un grupo vacío no se muestra). */}
          {disponibles.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-base-content">
                  Disponibles ({disponibles.length})
                </p>
                <span className="text-xs text-app-muted">
                  Ordenados de menor a mayor carga
                </span>
              </div>
              <ul className="divide-y divide-base-200 rounded-box border border-base-300">
                {disponibles.map((persona) => Fila(persona, "disponible"))}
              </ul>
            </>
          )}

          {/* AGREGADOS (P-01) o ASIGNADOS/NO DISPONIBLES (edición). */}
          {esBorrador
            ? agregados.length + noDisponibles.length > 0 && (
                <>
                  {agregados.length > 0 && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-base-content">
                          Agregados a este operativo ({agregados.length})
                        </p>
                        <span className="text-xs text-app-muted">
                          Sin registrar todavía
                        </span>
                      </div>
                      <ul className="divide-y divide-base-200 rounded-box border border-base-300">
                        {agregados.map((persona) => Fila(persona, "agregado"))}
                      </ul>
                    </>
                  )}
                  {noDisponibles.length > 0 && (
                    <>
                      <p className="text-sm font-semibold text-base-content">
                        No disponibles ({noDisponibles.length})
                      </p>
                      <ul className="divide-y divide-base-200 rounded-box border border-base-300">
                        {noDisponibles.map((persona) =>
                          Fila(persona, "noDisponible"),
                        )}
                      </ul>
                    </>
                  )}
                </>
              )
            : agregados.length + noDisponibles.length > 0 && (
                <>
                  <p className="text-sm font-semibold text-base-content">
                    Asignados aquí o no disponibles (
                    {agregados.length + noDisponibles.length})
                  </p>
                  <ul className="divide-y divide-base-200 rounded-box border border-base-300">
                    {agregados.map((persona) => Fila(persona, "agregado"))}
                    {noDisponibles.map((persona) =>
                      Fila(persona, "noDisponible"),
                    )}
                  </ul>
                </>
              )}
        </>
      )}

      {/* NOTA AL PIE. */}
      <p className="text-xs text-app-muted">
        Índice = carga acumulada de la semana. La cuota justa es la parte que le
        toca a cada persona del grupo.
      </p>
    </div>
  );
};

export default RepartoCarga;
