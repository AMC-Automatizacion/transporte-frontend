/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: CampoHorario.tsx
 * Responsabilidad: El paso 1 · Horario: inicio y fin del operativo, con los atajos de horarios
 *   frecuentes debajo. Es el horario que hereda cada persona que se agrega.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Las horas se escriben o se eligen de la lista de :00 y :30 (`horasSeleccionables`), como el horario
 * por persona de siempre: el servidor revalida el formato (RN-07). Los atajos salen del parámetro
 * `HORARIOS_FRECUENTES`, que llega con la matriz del formulario.
 */

import { useId, type FC } from "react";

import { comoHoraInstitucional, horasSeleccionables } from "../../../utils/horario.util.ts";
import type { HorarioDelOperativo } from "../../../utils/personal.util.ts";

type CampoHorarioProps = {
  horario: HorarioDelOperativo;
  onCambiar: (horario: HorarioDelOperativo) => void;
  atajos: readonly { inicio: string; fin: string }[];
  deshabilitado?: boolean;
};

const HORAS = horasSeleccionables();

const CampoHorario: FC<CampoHorarioProps> = ({ horario, onCambiar, atajos, deshabilitado = false }) => {
  const idLista = useId();
  return (
    <div className="form-control min-w-0" role="group" aria-labelledby="horario-operativo-rotulo">
      <span id="horario-operativo-rotulo" className="label">
        <span className="label-text">
          Horario<span className="text-error ml-1">*</span>
        </span>
      </span>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
        <input
          id="horario-inicio"
          className="input input-bordered w-full min-w-0"
          aria-label="Hora de inicio"
          placeholder="Inicio"
          list={idLista}
          inputMode="numeric"
          autoComplete="off"
          value={horario.horaInicio}
          disabled={deshabilitado}
          onChange={(evento) => onCambiar({ ...horario, horaInicio: evento.target.value.trim() })}
        />
        <span className="text-xs text-ayuda">a</span>
        <input
          id="horario-fin"
          className="input input-bordered w-full min-w-0"
          aria-label="Hora de fin"
          placeholder="Fin"
          list={idLista}
          inputMode="numeric"
          autoComplete="off"
          value={horario.horaFin}
          disabled={deshabilitado}
          onChange={(evento) => onCambiar({ ...horario, horaFin: evento.target.value.trim() })}
        />
      </div>
      <datalist id={idLista}>
        {HORAS.map((hora) => (
          <option key={hora} value={hora} />
        ))}
      </datalist>
      {atajos.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Horarios frecuentes">
          {atajos.map((atajo) => {
            const activo = horario.horaInicio === atajo.inicio && horario.horaFin === atajo.fin;
            const texto = `${comoHoraInstitucional(atajo.inicio)}–${comoHoraInstitucional(atajo.fin)}`;
            return (
              <button
                key={`${atajo.inicio}-${atajo.fin}`}
                type="button"
                className={`h-[26px] rounded-badge border px-2 text-xs font-semibold ${
                  activo
                    ? "border-info-borde bg-info-fondo text-info-texto"
                    : "border-neutro-borde bg-base-100 text-neutro-texto"
                }`}
                aria-pressed={activo}
                disabled={deshabilitado}
                onClick={() => onCambiar({ horaInicio: atajo.inicio, horaFin: atajo.fin })}
              >
                {texto}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CampoHorario;
