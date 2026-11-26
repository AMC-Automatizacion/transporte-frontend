/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: ModalCargaAlta.tsx
 * Responsabilidad: El aviso al agregar a alguien con «Carga alta»: su tarjeta, hasta tres personas
 *   del mismo puesto con menos carga para agregar en su lugar, y «Agregar igual» con su motivo.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Plan `transporte-backend/docs/PLAN-aviso-carga-alta.md` (D1-D5). Sobre `MarcoModalAprobacion`
 * (cabecera en degradado, 600 px, cuerpo con desplazamiento): reemplaza al `MensajeModal` centrado
 * con ⚠. Lo abre el paso Personal y también su cajón «Reparto de carga» (mismo `elegir`).
 *
 *   · Tarjeta naranja: nombre, cargo, barra de índice con la marca de la cuota (MISMA escala que la
 *     lista), «N operativos esta semana», «1,5× la cuota justa» y «Carga alta».
 *   · Alternativas (`alternativasDeCarga`): mismo puesto, disponibles en el horario, no elegidas y
 *     con menos índice; la primera «Sugerido» en verde con botón primario. Más de tres: enlace
 *     «Ver reparto de carga».
 *   · «Agregar igual» con motivo opcional; la página lo deja como nota del operativo (D2, A).
 *   · Escape, el velo y ✕ son Cancelar: no se agrega a nadie.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useId, useState, type FC } from "react";

import { nombreDePersona, type PersonaElegible } from "../../../interfaces/Personal.ts";
import {
  apellidoDe,
  cargoDeTarjeta,
  conUnDecimal,
  MAXIMO_ALTERNATIVAS,
  TEXTO_CLASE,
  vecesLaCuota,
} from "../../../utils/listaPersonal.util.ts";
import { operativosDeLaSemana } from "../../../utils/personal.util.ts";
import Boton from "../../common/Boton.tsx";
import MarcoModalAprobacion from "../../common/MarcoModalAprobacion.tsx";

type ModalCargaAltaProps = {
  persona: PersonaElegible;
  /** «Inspector General», el puesto de la persona. */
  puesto: string;
  /** Todas las alternativas, ya ordenadas: el modal muestra las tres primeras. */
  alternativas: readonly PersonaElegible[];
  /** La escala de las barras de la lista, para que se lean igual. */
  escala: number;
  /** «08H00–16H00»: el horario en que están disponibles. */
  horarioTexto: string;
  onAgregarEnSuLugar: (alternativa: PersonaElegible) => void;
  onAgregarIgual: (motivo: string) => void;
  onVerReparto: () => void;
  onCancelar: () => void;
};

/** La barra de índice con la marca de la cuota justa, como en la lista del paso. */
const BarraIndice: FC<{ persona: PersonaElegible; escala: number; alta?: boolean }> = ({
  persona,
  escala,
  alta = false,
}) => {
  const ancho = persona.indiceCarga === undefined ? 0 : Math.min(100, (persona.indiceCarga / escala) * 100);
  return (
    <span className="relative block h-1.5 w-full rounded-full bg-base-200" aria-hidden="true">
      <i
        className={`absolute inset-y-0 left-0 rounded-full ${alta ? "bg-warning" : "bg-[var(--app-exito-relleno)]"}`}
        style={{ width: `${ancho}%` }}
      />
      {persona.cuotaJusta !== undefined && (
        <u
          className="absolute -inset-y-[3px] w-0.5 bg-neutro-texto"
          style={{ left: `${Math.min(100, (persona.cuotaJusta / escala) * 100)}%` }}
        />
      )}
    </span>
  );
};

const indiceTexto = (persona: PersonaElegible) =>
  persona.indiceCarga === undefined ? "—" : conUnDecimal(persona.indiceCarga);

const ModalCargaAlta: FC<ModalCargaAltaProps> = ({
  persona,
  puesto,
  alternativas,
  escala,
  horarioTexto,
  onAgregarEnSuLugar,
  onAgregarIgual,
  onVerReparto,
  onCancelar,
}) => {
  const idMotivo = useId();
  const [motivo, setMotivo] = useState("");
  const nombre = nombreDePersona(persona);
  const visibles = alternativas.slice(0, MAXIMO_ALTERNATIVAS);
  const semana = operativosDeLaSemana(persona.operativosAsignados, false);
  const veces = vecesLaCuota(persona);

  return (
    <MarcoModalAprobacion
      abierto
      icono="⚖"
      antetitulo={`CARGA ALTA · ${puesto.toLocaleUpperCase("es")}`}
      titulo={`${nombre} tiene carga alta`}
      onCerrar={onCancelar}
      acciones={
        <>
          <Boton
            variante="enlace"
            tamano="sm"
            className="mr-auto no-underline hover:no-underline"
            onClick={onCancelar}
          >
            Cancelar
          </Boton>
          <Boton variante="advertencia" onClick={() => onAgregarIgual(motivo)}>
            Agregar a {apellidoDe(nombre)} igual
          </Boton>
        </>
      }
    >
      {/* LA PERSONA, en naranja tenue. */}
      <section
        className="rounded-card border border-aviso-borde bg-aviso-fondo p-3"
        aria-label={`Carga de ${nombre}`}
        data-tarjeta-carga
      >
        <b className="block text-sm text-app-strong">{nombre}</b>
        <span className="text-xs text-ayuda">{cargoDeTarjeta(persona)}</span>
        <div className="mt-2">
          <BarraIndice persona={persona} escala={escala} alta />
          <p className="mt-1 text-xs text-app-strong">
            Índice <b>{indiceTexto(persona)}</b> · cuota justa del puesto{" "}
            <b>{persona.cuotaJusta === undefined ? "—" : conUnDecimal(persona.cuotaJusta)}</b>
          </p>
        </div>
        <ul className="mt-2 flex flex-wrap gap-1.5 text-xs" aria-label="Datos de carga">
          {semana && (
            <li className="rounded-badge border border-aviso-borde bg-base-100 px-2 py-0.5">{semana}</li>
          )}
          {veces && (
            <li className="rounded-badge border border-aviso-borde bg-base-100 px-2 py-0.5">{veces}</li>
          )}
          <li className="rounded-badge border border-aviso-borde bg-base-100 px-2 py-0.5 font-semibold text-aviso-texto">
            {TEXTO_CLASE.sobre}
          </li>
        </ul>
      </section>

      {/* LAS ALTERNATIVAS. */}
      <section aria-labelledby={`${idMotivo}-alternativas`} data-alternativas-carga>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <h3
            id={`${idMotivo}-alternativas`}
            className="text-11 font-bold uppercase tracking-wider text-ayuda"
          >
            Con menos carga y disponibles en {horarioTexto}
          </h3>
          <span className="shrink-0 text-11 text-ayuda">mismo puesto</span>
        </div>
        {visibles.length === 0 ? (
          <p className="rounded-card border border-dashed border-base-300 p-3 text-center text-xs text-ayuda">
            No hay otras personas disponibles del mismo puesto en ese horario
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {visibles.map((alternativa, indice) => {
              const sugerida = indice === 0;
              const nombreAlternativa = nombreDePersona(alternativa);
              const suSemana = operativosDeLaSemana(alternativa.operativosAsignados, false);
              return (
                <li
                  key={alternativa.id}
                  data-alternativa={alternativa.id}
                  className={`grid grid-cols-[minmax(0,1fr)_140px_auto] items-center gap-3 rounded-card border px-3 py-2 ${
                    sugerida ? "border-exito-borde bg-exito-fondo" : "border-base-200"
                  }`}
                >
                  <div className="min-w-0">
                    <b className="block break-words text-xs font-semibold text-app-strong">
                      {nombreAlternativa}
                      {sugerida && (
                        <span className="ml-1.5 rounded-badge border border-exito-borde bg-base-100 px-1.5 text-11 font-semibold text-exito-texto">
                          Sugerido
                        </span>
                      )}
                    </b>
                    <span className="text-11 text-ayuda">{cargoDeTarjeta(alternativa)}</span>
                  </div>
                  <div className="min-w-0">
                    <BarraIndice persona={alternativa} escala={escala} />
                    <span className="mt-0.5 block text-11 text-ayuda">
                      Índice {indiceTexto(alternativa)}
                      {suSemana ? ` · ${suSemana}` : ""}
                    </span>
                  </div>
                  <Boton
                    tamano="sm"
                    variante={sugerida ? "primario" : "secundario"}
                    className="whitespace-nowrap"
                    aria-label={`Agregar a ${nombreAlternativa} en lugar de ${nombre}`}
                    onClick={() => onAgregarEnSuLugar(alternativa)}
                  >
                    Agregar en su lugar
                  </Boton>
                </li>
              );
            })}
          </ul>
        )}
        {alternativas.length > MAXIMO_ALTERNATIVAS && (
          <Boton
            variante="enlace"
            tamano="sm"
            className="mt-1 no-underline hover:no-underline"
            onClick={onVerReparto}
          >
            Ver reparto de carga ({alternativas.length - MAXIMO_ALTERNATIVAS} más)
          </Boton>
        )}
      </section>

      {/* AGREGAR IGUAL: el motivo queda como nota del operativo. */}
      <label htmlFor={idMotivo} className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-app-label">
          Si lo agrega igual, motivo <span className="font-medium text-ayuda">(opcional, queda en el historial)</span>
        </span>
        <textarea
          id={idMotivo}
          className="textarea textarea-bordered min-h-16 w-full text-13"
          placeholder="Ej.: conoce el sector, pedido del jefe de zona"
          value={motivo}
          onChange={(evento) => setMotivo(evento.target.value)}
        />
      </label>
    </MarcoModalAprobacion>
  );
};

export default ModalCargaAlta;
