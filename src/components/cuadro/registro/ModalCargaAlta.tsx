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
 * Plan `transporte-backend/docs/PLAN-aviso-carga-alta.md` (D1-D5). Sobre el `Modal` del DS (36rem,
 * cabecera blanca, cuerpo en tarjetas y pie con botones de capa): reemplaza al `MensajeModal`
 * centrado con ⚠. Lo abre el paso Personal y también su cajón «Reparto de carga» (mismo `elegir`).
 *
 *   · Tarjeta de la persona: nombre, cargo, barra de índice con la marca de la cuota (MISMA escala
 *     que la lista, `BarraIndice`), «N operativos esta semana», «1,5× la cuota justa» y «Carga alta».
 *   · Alternativas (`alternativasDeCarga`): mismo puesto, disponibles en el horario, no elegidas y
 *     con menos índice; la primera «Sugerido» con botón primario. Más de tres: «Ver reparto de carga».
 *   · «Agregar igual» (naranja, el botón de capa `advertencia`) con motivo opcional; la página lo
 *     deja como nota del operativo (D2, A).
 *   · Escape, el velo, ✕ y Cancelar (rojo, a la izquierda) no agregan a nadie.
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
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import Card from "../../ui/Card.tsx";
import Field from "../../ui/Field.tsx";
import Modal, { BotonCapa } from "../../ui/Modal.tsx";
import Textarea from "../../ui/Textarea.tsx";
import BarraIndice from "./BarraIndice.tsx";

type ModalCargaAltaProps = {
  persona: PersonaElegible;
  /** «Inspector General», el puesto de la persona. */
  puesto: string;
  /** Todas las alternativas, ya ordenadas: el modal muestra las tres primeras. */
  alternativas: readonly PersonaElegible[];
  /** La escala de las barras de la lista, para que se lean igual. */
  escala: number;
  /** «8:00 AM – 4:00 PM»: el horario en que están disponibles. */
  horarioTexto: string;
  onAgregarEnSuLugar: (alternativa: PersonaElegible) => void;
  onAgregarIgual: (motivo: string) => void;
  onVerReparto: () => void;
  onCancelar: () => void;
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
    <Modal
      abierto
      icono="⚖"
      kicker={`CARGA ALTA · ${puesto.toLocaleUpperCase("es")}`}
      titulo={`${nombre} tiene carga alta`}
      onCerrar={onCancelar}
      pie={
        <>
          <BotonCapa accion="cancelar" className="mr-auto" onClick={onCancelar}>
            Cancelar
          </BotonCapa>
          <BotonCapa accion="advertencia" onClick={() => onAgregarIgual(motivo)}>
            Agregar a {apellidoDe(nombre)} igual
          </BotonCapa>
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
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Datos de carga">
          {semana && (
            <li>
              <Badge variante="outline">{semana}</Badge>
            </li>
          )}
          {veces && (
            <li>
              <Badge variante="outline">{veces}</Badge>
            </li>
          )}
          <li>
            <Badge variante="warning">{TEXTO_CLASE.sobre}</Badge>
          </li>
        </ul>
      </section>

      {/* LAS ALTERNATIVAS. */}
      <Card
        titulo={`Con menos carga y disponibles en ${horarioTexto}`}
        accion={<span className="shrink-0 text-xs text-ayuda">mismo puesto</span>}
      >
        <div data-alternativas-carga className="flex flex-col gap-1.5">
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
                    className={`grid grid-cols-[minmax(0,1fr)_8.75rem_auto] items-center gap-3 rounded-card border px-3 py-2 ${
                      sugerida ? "border-exito-borde bg-exito-fondo" : "border-base-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <b className="block break-words text-xs font-semibold text-app-strong">
                        {nombreAlternativa}
                        {sugerida && (
                          <Badge variante="success" className="ml-1.5">
                            Sugerido
                          </Badge>
                        )}
                      </b>
                      <span className="text-xs text-ayuda">{cargoDeTarjeta(alternativa)}</span>
                    </div>
                    <div className="min-w-0">
                      <BarraIndice persona={alternativa} escala={escala} />
                      <span className="mt-0.5 block text-xs text-ayuda">
                        Índice {indiceTexto(alternativa)}
                        {suSemana ? ` · ${suSemana}` : ""}
                      </span>
                    </div>
                    <Button
                      tamano="sm"
                      variante={sugerida ? "primary" : "outline"}
                      className="whitespace-nowrap"
                      aria-label={`Agregar a ${nombreAlternativa} en lugar de ${nombre}`}
                      onClick={() => onAgregarEnSuLugar(alternativa)}
                    >
                      Agregar en su lugar
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {alternativas.length > MAXIMO_ALTERNATIVAS && (
            <Button variante="ghost" tamano="sm" className="self-start" onClick={onVerReparto}>
              Ver reparto de carga ({alternativas.length - MAXIMO_ALTERNATIVAS} más)
            </Button>
          )}
        </div>
      </Card>

      {/* AGREGAR IGUAL: el motivo queda como nota del operativo. */}
      <Field
        htmlFor={idMotivo}
        etiqueta={
          <>
            Si lo agrega igual, motivo{" "}
            <span className="font-medium normal-case text-ayuda">(opcional, queda en el historial)</span>
          </>
        }
      >
        <Textarea
          className="min-h-16"
          placeholder="Ej.: conoce el sector, pedido del jefe de zona"
          value={motivo}
          onChange={(evento) => setMotivo(evento.target.value)}
        />
      </Field>
    </Modal>
  );
};

export default ModalCargaAlta;
