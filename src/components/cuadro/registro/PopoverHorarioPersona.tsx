/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: PopoverHorarioPersona.tsx
 * Responsabilidad: El popover «HORARIO DE <NOMBRE>» del chip de un seleccionado: inicio y fin, los
 *   atajos del formulario, «Usar horario del operativo», Cancelar y Aplicar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-25
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Plan `transporte-backend/docs/PLAN-registro-horario-por-persona.md`. Reemplaza la edición en línea
 * del chip. Los atajos LLENAN los campos, no aplican. Enter aplica, Escape cancela y un clic afuera
 * cierra sin guardar. La validación (`motivoHorarioDePersona`) es solo de experiencia: el servidor
 * revalida al registrar.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): es el `Popover` del DS (330 px que nunca pasan del ancho
 * de la ventana, portal fijo junto al chip, Escape y clic afuera). Las horas son `TimePicker` con
 * minutos cada 30 (2026-12-02); los atajos también se leen en 12 h. Enter normaliza lo escrito
 * («830p») y aplica: por eso lo escrito se lee de `escrito`, al día antes del siguiente render. El pie lleva [Cancelar]
 * [Aplicar] como botones de capa; «Usar horario del operativo» va SOLO con excepción, en su fila.
 * Escape, Cancelar y Aplicar devuelven el foco al botón del chip.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useRef, useState, type FC, type RefObject } from "react";

import Button from "../../ui/Button.tsx";
import { BotonCapa } from "../../ui/Modal.tsx";
import Popover from "../../ui/Popover.tsx";
import TimePicker from "../../ui/TimePicker.tsx";
import { nombreCortoDePersona } from "../../../utils/listaPersonal.util.ts";
import type { HorarioDelOperativo } from "../../../utils/personal.util.ts";
import { motivoHorarioDePersona } from "../../../utils/registroConfigurable.util.ts";
import { useTextoHora } from "../../../context/FormatoHoraContext.tsx";

type PopoverHorarioPersonaProps = {
  nombre: string;
  /** El horario que tiene ahora la persona. */
  actual: HorarioDelOperativo;
  /** El horario del operativo (paso 1). */
  base: HorarioDelOperativo;
  /** ¿La persona lleva un horario distinto del operativo? Solo entonces se ofrece volver a él. */
  excepcion: boolean;
  atajos: readonly { inicio: string; fin: string }[];
  /** Los otros operativos de ese día de la persona: con ellos se juzga el cruce. */
  operativosDelDia?: readonly { horaInicio: string; horaFin: string }[];
  /** El botón de horario del chip: ancla del panel y destino del foco al cerrar. */
  ancla: RefObject<HTMLElement | null>;
  onAplicar: (horario: HorarioDelOperativo) => void;
  onCerrar: () => void;
};

const PopoverHorarioPersona: FC<PopoverHorarioPersonaProps> = ({
  nombre,
  actual,
  base,
  excepcion,
  atajos,
  operativosDelDia = [],
  ancla,
  onAplicar,
  onCerrar,
}) => {
  // Horas en 24 h dentro de los formularios de operativo (2026-12-03, `FormatoHora`).
  const { hora, rango } = useTextoHora();
  const [horaInicio, setHoraInicio] = useState(actual.horaInicio);
  const [horaFin, setHoraFin] = useState(actual.horaFin);
  const [error, setError] = useState<string | null>(null);
  /** Lo último escrito: Enter aplica en el mismo evento en que el selector normaliza la hora. */
  const escrito = useRef<HorarioDelOperativo>({ horaInicio: actual.horaInicio, horaFin: actual.horaFin });

  /** Cancelar y Aplicar: el foco vuelve al botón del chip. */
  const cerrarConFoco = () => {
    onCerrar();
    ancla.current?.focus();
  };

  const aplicar = (horario: HorarioDelOperativo) => {
    const motivo = motivoHorarioDePersona(horario, operativosDelDia, hora);
    if (motivo) {
      setError(motivo);
      return;
    }
    onAplicar(horario);
    ancla.current?.focus();
  };
  const aplicarEscrito = () =>
    aplicar({ horaInicio: escrito.current.horaInicio.trim(), horaFin: escrito.current.horaFin.trim() });
  const escribir = (horario: HorarioDelOperativo) => {
    escrito.current = horario;
    setHoraInicio(horario.horaInicio);
    setHoraFin(horario.horaFin);
    setError(null);
  };

  return (
    <Popover
      abierto
      ancla={ancla}
      onCerrar={onCerrar}
      titulo={`Horario de ${nombreCortoDePersona(nombre)}`}
      tituloCompleto={nombre}
      seguir
      conAspa={false}
      pie={
        <>
          <BotonCapa accion="cancelar" onClick={cerrarConFoco}>
            Cancelar
          </BotonCapa>
          <BotonCapa accion="guardar" onClick={aplicarEscrito}>
            Aplicar
          </BotonCapa>
        </>
      }
    >
      {/* Enter en cualquiera de las dos horas aplica lo escrito. */}
      <div
        className="flex flex-col gap-2"
        onKeyDown={(evento) => {
          if (evento.key === "Enter" && (evento.target as HTMLElement).tagName === "INPUT") {
            evento.preventDefault();
            aplicarEscrito();
          }
        }}
      >
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-1.5">
          <TimePicker
            aria-label={`Inicio de ${nombre}`}
            placeholder="Inicio"
            pasoMinutos={30}
            error={Boolean(error)}
            valor={horaInicio}
            onCambio={(valor) => escribir({ horaInicio: valor, horaFin: escrito.current.horaFin })}
          />
          <span className="pt-2.5 text-xs text-ayuda">a</span>
          <TimePicker
            aria-label={`Fin de ${nombre}`}
            placeholder="Fin"
            pasoMinutos={30}
            error={Boolean(error)}
            valor={horaFin}
            horaInicio={horaInicio}
            onCambio={(valor) => escribir({ horaInicio: escrito.current.horaInicio, horaFin: valor })}
          />
        </div>
        {atajos.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Horarios frecuentes">
            {atajos.map((atajo) => {
              const elegido = horaInicio === atajo.inicio && horaFin === atajo.fin;
              return (
                <Button
                  key={`${atajo.inicio}-${atajo.fin}`}
                  tamano="sm"
                  variante={elegido ? "soft" : "outline"}
                  aria-pressed={elegido}
                  onClick={() => escribir({ horaInicio: atajo.inicio, horaFin: atajo.fin })}
                >
                  {rango(atajo.inicio, atajo.fin)}
                </Button>
              );
            })}
          </div>
        )}
        {error && (
          <p role="alert" className="ds-field-error">
            ⚠ {error}
          </p>
        )}
        {excepcion && (
          <div className="flex" data-fila-usar-base>
            <Button variante="ghost" tamano="sm" onClick={() => aplicar(base)}>
              Usar horario del operativo
            </Button>
          </div>
        )}
      </div>
    </Popover>
  );
};

export default PopoverHorarioPersona;
