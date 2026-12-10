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
 * Las horas son el `TimePicker` del DS en 24 h con «H» (2026-12-04): se escriben («0800», «08H00») o se
 * eligen en su popover con minutos cada 30, y se guardan en «HH:mm»: el servidor revalida el formato
 * (RN-07). Bajo Fin va la duración, que cuenta el cruce de medianoche (sin «+1 día»). Los atajos salen
 * del parámetro `HORARIOS_FRECUENTES`, que llega con la matriz del formulario: «08H00 a 16H00».
 */

import type { FC } from "react";

import Button from "../../ui/Button.tsx";
import TimePicker from "../../ui/TimePicker.tsx";
import { useTextoHora } from "../../../context/FormatoHoraContext.tsx";
import type { HorarioDelOperativo } from "../../../utils/personal.util.ts";

type CampoHorarioProps = {
  horario: HorarioDelOperativo;
  onCambiar: (horario: HorarioDelOperativo) => void;
  atajos: readonly { inicio: string; fin: string }[];
  deshabilitado?: boolean;
};

const CampoHorario: FC<CampoHorarioProps> = ({ horario, onCambiar, atajos, deshabilitado = false }) => {
  // Los atajos en 24 h dentro de los formularios de operativo (2026-12-03, `FormatoHora`).
  const { rango } = useTextoHora();
  return (
    <div className="flex min-w-0 flex-col gap-1.5" role="group" aria-labelledby="horario-operativo-rotulo">
      <span id="horario-operativo-rotulo" className="ds-field-label">
        Horario
        <span className="ds-field-obligatorio" aria-hidden="true">
          {" "}
          *
        </span>
      </span>
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-1.5">
        <TimePicker
          id="horario-inicio"
          aria-label="Hora de inicio"
          placeholder="Inicio · ej. 08H00"
          pasoMinutos={30}
          valor={horario.horaInicio}
          deshabilitado={deshabilitado}
          onCambio={(valor) => onCambiar({ ...horario, horaInicio: valor.trim() })}
        />
        <span className="pt-2.5 text-xs text-ayuda">a</span>
        <TimePicker
          id="horario-fin"
          aria-label="Hora de fin"
          placeholder="Fin · ej. 16H00"
          pasoMinutos={30}
          horaInicio={horario.horaInicio}
          valor={horario.horaFin}
          deshabilitado={deshabilitado}
          onCambio={(valor) => onCambiar({ ...horario, horaFin: valor.trim() })}
        />
      </div>
      {atajos.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Horarios frecuentes">
          {atajos.map((atajo) => {
            const activo = horario.horaInicio === atajo.inicio && horario.horaFin === atajo.fin;
            return (
              <Button
                key={`${atajo.inicio}-${atajo.fin}`}
                tamano="sm"
                variante={activo ? "soft" : "outline"}
                aria-pressed={activo}
                deshabilitado={deshabilitado}
                onClick={() => onCambiar({ horaInicio: atajo.inicio, horaFin: atajo.fin })}
              >
                {rango(atajo.inicio, atajo.fin)}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CampoHorario;
