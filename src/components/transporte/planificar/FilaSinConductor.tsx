/**
 * App: Cuadro de Colores
 * Módulo: Transporte
 * Feature: Planificar el día (flujo guiado en 4 pasos)
 * Archivo: FilaSinConductor.tsx
 * Responsabilidad: Una fila compacta de «Sin conductor»: el operativo, la sugerencia con desde dónde
 *                  llega y en cuánto, «Asignar» y «Elegir otro ▾».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A LA TARJETA GRANDE (plan `transporte-backend/docs/PLAN-planificar-dia-pasos-1-2.md` §8).
 *   · Línea 1: identificador y formulario · horario · transporte · zonal y punto · personas, con
 *     MACRO y «Transporte liberado» como insignias.
 *   · Línea 2: «Sugerido: <conductor> · <placa>», «Desde <base> llega en N min» con «estimado (DMQ)»
 *     y el motivo real (B4). La sugerencia es la propuesta del optimizador de siempre (D4).
 *   · Lo que decía la tarjeta (registro agrupado, «También atiende», compartir unidad, avisos) sigue,
 *     en letra pequeña: no se pierde nada.
 *   · «Asignar» confirma solo esa asignación de la propuesta; «Elegir otro ▾» lista los conductores
 *     con turno (`GET /transporte/candidatos/:id`), los ocupados apagados con su motivo, y «Más
 *     opciones…» abre el cajón de candidatos de siempre (compartir, cambiar vehículo, libres).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useRef, useState, type FC } from "react";
import { createPortal } from "react-dom";

import Boton from "../../common/Boton.tsx";
import Insignia from "../../common/Insignia.tsx";
import { usePanelFlotante } from "../../../hooks/usePanelFlotante.ts";
import type { Candidato, OperativoJornada } from "../../../interfaces/JornadaDaf.ts";
import { JornadaDafService } from "../../../services/jornadaDaf.service.ts";
import { presentarError } from "../../../utils/errorApi.util.ts";
import {
  conductoresParaElegir,
  franja,
  lugarDelOperativo,
  textoLlegada,
  TEXTO_MOTIVO_SUGERENCIA,
  type AsignacionPropuesta,
} from "../../../utils/planificarDia.util.ts";
import {
  avisosDelRegistro,
  identificadorParaDaf,
  personasDelRegistro,
  tambienAtiende,
} from "../../../utils/registroDaf.util.ts";
import { estadoMismaUnidad, intencionParaLaDaf } from "../../../utils/compartirUnidad.util.ts";
import {
  DESCRIPCION_MACROOPERATIVO,
  nombreTipoTransporte,
  TEXTO_PRIORITARIO,
} from "../../../utils/tipoTransporte.util.ts";

type FilaSinConductorProps = {
  fecha: string;
  operativo: OperativoJornada;
  /** La asignación que propone el optimizador para este operativo, si la hay. */
  sugerencia: AsignacionPropuesta | undefined;
  /** Motivo de la ventana cerrada: apaga las acciones con su tooltip. */
  bloqueo: string | undefined;
  procesando: boolean;
  onAsignarSugerencia: (sugerencia: AsignacionPropuesta) => void;
  onElegir: (candidato: Candidato) => void;
  onMasOpciones: () => void;
};

const FilaSinConductor: FC<FilaSinConductorProps> = ({
  fecha,
  operativo,
  sugerencia,
  bloqueo,
  procesando,
  onAsignarSugerencia,
  onElegir,
  onMasOpciones,
}) => {
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [candidatos, setCandidatos] = useState<Candidato[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  const estilo = usePanelFlotante(abierto, boton, panel, cerrar, { medida: candidatos });

  // Los candidatos se piden al abrir la lista, una vez por apertura.
  useEffect(() => {
    if (!abierto) return undefined;
    let vigente = true;
    JornadaDafService.candidatos(fecha, operativo.id)
      .then((respuesta) => {
        if (vigente) setCandidatos(conductoresParaElegir(respuesta.candidatos));
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(presentarError(fallo).mensaje);
      });
    return () => {
      vigente = false;
    };
  }, [abierto, fecha, operativo.id]);

  const llegada = sugerencia?.llegada;
  const personas = personasDelRegistro(operativo.registro);
  const extras = [
    tambienAtiende(operativo.registro),
    intencionParaLaDaf(operativo),
    estadoMismaUnidad(operativo) ?? (operativo.parcial ? "Algún tramo ya tiene conductor." : null),
    ...avisosDelRegistro(operativo.registro).map((aviso) => `Aviso: ${aviso}`),
  ].filter((texto): texto is string => Boolean(texto));

  return (
    <li
      className="grid grid-cols-1 items-center gap-2 border-b border-base-200 px-3 py-2 last:border-b-0 md:grid-cols-[minmax(0,1fr)_auto]"
      data-testid={`sin-conductor-${operativo.id}`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <b className="font-mono text-13 text-app-strong">{identificadorParaDaf(operativo)}</b>
          <span className="text-app-strong">{operativo.formulario}</span>
          <span className="text-ayuda">· {franja(operativo.horaInicio, operativo.horaFin)}</span>
          <span className="text-ayuda">· {nombreTipoTransporte(operativo.tipoTransporte)}</span>
          <span className="text-ayuda">· {lugarDelOperativo(operativo)}</span>
          {operativo.personas > 0 && (
            <span className="text-ayuda">
              · {operativo.personas} {operativo.personas === 1 ? "persona" : "personas"}
            </span>
          )}
          {operativo.esMacrooperativo && (
            <span className="badge badge-sm badge-accent" title={`${TEXTO_PRIORITARIO}. ${DESCRIPCION_MACROOPERATIVO}`}>
              MACRO
            </span>
          )}
          {operativo.transporteLiberado && <Insignia variante="aviso">Transporte liberado</Insignia>}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs" data-sugerencia>
          {sugerencia ? (
            <>
              <span className="text-app-strong">
                Sugerido: <b>{sugerencia.conductor}</b>
                {sugerencia.placa ? ` · ${sugerencia.placa}` : " · sin vehículo"}
              </span>
              {textoLlegada(llegada) && <span className="text-ayuda">· {textoLlegada(llegada)}</span>}
              {llegada?.estimadoDmq && (
                <Insignia variante="avisoSuave" title="El tiempo con DMQ es el mayor desde la otra zonal (Traslados).">
                  estimado (DMQ)
                </Insignia>
              )}
              {llegada && <span className="text-ayuda">· {TEXTO_MOTIVO_SUGERENCIA[llegada.motivo]}</span>}
            </>
          ) : (
            <span className="text-ayuda">
              {bloqueo ? "La sugerencia aparece cuando abra la ventana." : "Sin sugerencia: elija un conductor."}
            </span>
          )}
        </div>
        {personas && <p className="mt-0.5 text-11 text-ayuda">{personas}</p>}
        {extras.map((texto) => (
          <p
            key={texto}
            className="mt-0.5 text-11 text-app-strong"
            data-testid={
              texto === intencionParaLaDaf(operativo)
                ? `intencion-${operativo.id}`
                : texto === estadoMismaUnidad(operativo)
                  ? `misma-unidad-${operativo.id}`
                  : undefined
            }
          >
            {texto}
          </p>
        ))}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Boton
          variante="primario"
          tamano="sm"
          cargando={procesando}
          motivoDeshabilitado={bloqueo ?? (sugerencia ? null : "No hay sugerencia para este operativo.")}
          aria-label={`Asignar la sugerencia a ${identificadorParaDaf(operativo)}`}
          onClick={() => sugerencia && onAsignarSugerencia(sugerencia)}
        >
          Asignar
        </Boton>
        <button
          ref={boton}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={abierto}
          aria-disabled={bloqueo ? true : undefined}
          title={bloqueo}
          aria-label={`Elegir otro conductor para ${identificadorParaDaf(operativo)}`}
          // eslint-disable-next-line no-restricted-syntax -- disparador de una lista, no acción
          className={`btn btn-sm app-accion-secundaria ${bloqueo ? "cursor-not-allowed opacity-60" : ""}`}
          onClick={() => {
            if (bloqueo) return;
            if (!abierto) {
              setCandidatos(null);
              setError(null);
            }
            setAbierto(!abierto);
          }}
        >
          Elegir otro ▾
        </button>
      </div>
      {abierto &&
        createPortal(
          <div
            ref={panel}
            style={estilo}
            role="listbox"
            aria-label={`Conductores para ${identificadorParaDaf(operativo)}`}
            className="w-80 rounded-card border border-base-300 bg-base-100 p-1 shadow-lg"
            data-elegir-otro
          >
            {error && <p className="p-2 text-xs text-error-texto">{error}</p>}
            {!error && candidatos === null && <p className="p-2 text-xs text-ayuda">Cargando conductores…</p>}
            {candidatos?.length === 0 && (
              <p className="p-2 text-xs text-ayuda">Ningún conductor con turno para este horario.</p>
            )}
            {candidatos?.map((candidato) => (
              <button
                key={candidato.conductorId}
                type="button"
                role="option"
                aria-selected={false}
                aria-disabled={!candidato.asignable || undefined}
                title={candidato.asignable ? undefined : candidato.motivo}
                className={`flex w-full flex-col items-start rounded-control px-2 py-1.5 text-left text-xs ${
                  candidato.asignable ? "hover:bg-base-200" : "cursor-not-allowed text-app-disabled"
                }`}
                onClick={() => {
                  if (!candidato.asignable) return;
                  setAbierto(false);
                  onElegir(candidato);
                }}
              >
                <span className="font-semibold">
                  {candidato.nombre}
                  {candidato.placa ? ` · ${candidato.placa}` : ""}
                </span>
                <span className="text-11 text-ayuda">{candidato.motivo}</span>
              </button>
            ))}
            <button
              type="button"
              className="mt-1 w-full border-t border-base-200 px-2 py-1.5 text-left text-xs font-semibold text-primary"
              onClick={() => {
                setAbierto(false);
                onMasOpciones();
              }}
            >
              Más opciones…
            </button>
          </div>,
          document.body,
        )}
    </li>
  );
};

export default FilaSinConductor;
