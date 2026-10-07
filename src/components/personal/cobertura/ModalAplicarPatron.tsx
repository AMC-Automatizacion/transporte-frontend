/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Cobertura por turnos (Instrucción)
 * Archivo: ModalAplicarPatron.tsx
 * Responsabilidad: Escribir un patrón de turnos (5D+2—, libre…) sobre un rango de la matriz.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-05
 *
 * EL ALCANCE LO DECIDE QUIEN LO ABRE: la selección de la grilla si la hay, o las personas visibles
 * según los filtros. Este modal solo despliega el patrón (`planificarPatron`) y enseña, ANTES de
 * escribir, cuántas celdas tocará: «Se escribirán N celdas (M ya tenían turno) · K omitidas por
 * ausencias». Las ausencias no se tocan nunca; con «Solo celdas vacías», tampoco lo planificado.
 */

import { useMemo, useState, type FC } from "react";

import MarcoModal from "../../common/MarcoModal.tsx";
import type {
  CambioCelda,
  PersonaCobertura,
} from "../../../interfaces/Cobertura.ts";
import {
  PATRONES_RAPIDOS,
  planificarPatron,
} from "../../../utils/cobertura.util.ts";
import { expandirPatronCon } from "../../../utils/matrizTurnos.util.ts";
import { CONFIG_INSTRUCCION, type EstadoConEstilo } from "./configMatriz.ts";

type ModalAplicarPatronProps = {
  abierto: boolean;
  dias: string[];
  /** Personas del alcance (la selección o las visibles). */
  personas: PersonaCobertura[];
  /** Índices de día del alcance. */
  indicesDias: number[];
  /** «la selección (12 celdas)» / «las 8 personas visibles»: se lee en el modal. */
  descripcionAlcance: string;
  /** Estados del instrumento (2026-10-06); por omisión, los de Instrucción. */
  estados?: EstadoConEstilo[];
  patronesRapidos?: { nombre: string; patron: string }[];
  ayudaPatron?: string;
  antetitulo?: string;
  onAplicar: (cambios: CambioCelda[]) => void;
  onCerrar: () => void;
};

const ModalAplicarPatron: FC<ModalAplicarPatronProps> = ({
  abierto,
  dias,
  personas,
  indicesDias,
  descripcionAlcance,
  estados = CONFIG_INSTRUCCION.estados,
  patronesRapidos = PATRONES_RAPIDOS,
  ayudaPatron = CONFIG_INSTRUCCION.ayudaPatron,
  antetitulo = CONFIG_INSTRUCCION.antetitulo,
  onAplicar,
  onCerrar,
}) => {
  const [texto, setTexto] = useState(patronesRapidos[0]?.patron ?? "");
  const [desde, setDesde] = useState<number>(indicesDias[0] ?? 0);
  const [soloVacias, setSoloVacias] = useState(true);

  const patron = useMemo(
    () => expandirPatronCon(texto, estados),
    [texto, estados],
  );
  const plan = useMemo(
    () =>
      patron
        ? planificarPatron({
            personas,
            indicesDias,
            desdeIndice: desde,
            patron,
            soloVacias,
          })
        : null,
    [patron, personas, indicesDias, desde, soloVacias],
  );

  const pie = (
    <div className="flex justify-end gap-2">
      <button type="button" className="btn btn-ghost btn-sm" onClick={onCerrar}>
        Cancelar
      </button>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={!plan || plan.cambios.length === 0}
        onClick={() => plan && onAplicar(plan.cambios)}
      >
        Aplicar patrón
      </button>
    </div>
  );

  return (
    <MarcoModal
      abierto={abierto}
      etiqueta="Aplicar patrón de turnos"
      antetitulo={antetitulo}
      titulo="Aplicar patrón"
      onCerrar={onCerrar}
      pie={pie}
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-xs text-base-content/70">
          Alcance: {descripcionAlcance}.
        </p>

        <fieldset className="flex flex-col gap-1">
          <legend className="text-xs font-medium">Patrones rápidos</legend>
          <div className="flex flex-wrap gap-2">
            {patronesRapidos.map((rapido) => (
              <button
                key={rapido.patron}
                type="button"
                className={`btn btn-sm ${
                  texto === rapido.patron ? "btn-primary" : "btn-outline"
                }`}
                aria-pressed={texto === rapido.patron}
                onClick={() => setTexto(rapido.patron)}
              >
                {rapido.nombre}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium">{ayudaPatron}</span>
          <input
            type="text"
            className="input input-bordered input-sm font-mono"
            value={texto}
            maxLength={14}
            onChange={(evento) => setTexto(evento.target.value)}
            aria-invalid={patron === null}
          />
          {patron === null && (
            <span className="text-xs text-error" role="alert">
              Use solo {estados.map((e) => e.teclas[0]).join(", ")}, entre 2
              y 14 letras.
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium">Desde el día</span>
          <select
            className="select select-bordered select-sm"
            value={desde}
            onChange={(evento) => setDesde(Number(evento.target.value))}
          >
            {indicesDias.map((indice) => (
              <option key={indice} value={indice}>
                {dias[indice]?.slice(8, 10)}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              className="radio radio-sm"
              name="modo-patron"
              checked={soloVacias}
              onChange={() => setSoloVacias(true)}
            />
            Solo celdas vacías
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              className="radio radio-sm"
              name="modo-patron"
              checked={!soloVacias}
              onChange={() => setSoloVacias(false)}
            />
            Sobrescribir
          </label>
        </div>

        {plan && (
          <p className="alert alert-info text-xs" role="status">
            Se escribirán {plan.cambios.length} celdas ({plan.yaTenianTurno} ya
            tenían turno) · {plan.omitidasAusencia} omitidas por ausencias
          </p>
        )}
      </div>
    </MarcoModal>
  );
};

export default ModalAplicarPatron;
