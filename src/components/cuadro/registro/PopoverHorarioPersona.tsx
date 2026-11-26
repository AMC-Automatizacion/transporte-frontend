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
 * cierra sin guardar. Campos de texto con la lista de :00/:30, como el paso 1 (D2). La validación
 * (`motivoHorarioDePersona`) es solo de experiencia: el servidor revalida al registrar.
 *
 * SIN DESBORDE (2026-11-25, plan `PLAN-popover-horario-desborde.md`). Aplicar se salía por la
 * derecha: el pie iba en una fila (enlace + dos botones > 306 px) y el panel colgaba del borde
 * izquierdo del chip. Ahora:
 *   · 340 px (máx. 100vw − 32 px), padding incluido, `overflow-hidden`;
 *   · pie en dos filas: «Usar horario del operativo» SOLO con excepción; debajo, filete y
 *     [Cancelar] [Aplicar] a la derecha;
 *   · título «HORARIO DE <APELLIDO NOMBRE>» en una línea, el nombre completo en el `title`;
 *   · posición con `usePanelFlotante` (D2): portal fijo, desplazado para quedar en la ventana,
 *     recolocado al desplazar o hacer zoom; el clic afuera lo cierra el mismo gancho;
 *   · Escape, Cancelar y Aplicar devuelven el foco al botón del chip.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useId, useRef, useState, type FC, type RefObject } from "react";
import { createPortal } from "react-dom";

import Boton from "../../common/Boton.tsx";
import { usePanelFlotante } from "../../../hooks/usePanelFlotante.ts";
import { comoHoraInstitucional } from "../../../utils/horario.util.ts";
import { nombreCortoDePersona } from "../../../utils/listaPersonal.util.ts";
import type { HorarioDelOperativo } from "../../../utils/personal.util.ts";
import { motivoHorarioDePersona } from "../../../utils/registroConfigurable.util.ts";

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
  /** `id` del `<datalist>` de horas que ya pinta el paso. */
  idHoras: string;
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
  idHoras,
  ancla,
  onAplicar,
  onCerrar,
}) => {
  const idTitulo = useId();
  const panel = useRef<HTMLDivElement>(null);
  const inicio = useRef<HTMLInputElement>(null);
  const [horaInicio, setHoraInicio] = useState(actual.horaInicio);
  const [horaFin, setHoraFin] = useState(actual.horaFin);
  const [error, setError] = useState<string | null>(null);

  // `onCerrar` llega nuevo en cada render: se lee de una referencia para no reenganchar oyentes.
  const cerrarRef = useRef(onCerrar);
  useEffect(() => {
    cerrarRef.current = onCerrar;
  }, [onCerrar]);
  /** El clic afuera (o el chip que deja de verse): cierra sin mover el foco. */
  const cerrar = useCallback(() => cerrarRef.current(), []);
  /** Escape, Cancelar y Aplicar: el foco vuelve al botón del chip. */
  const cerrarConFoco = () => {
    cerrarRef.current();
    ancla.current?.focus();
  };

  const estilo = usePanelFlotante(true, ancla, panel, cerrar, { seguir: true, medida: error });

  useEffect(() => {
    inicio.current?.focus();
  }, []);

  const aplicar = (horario: HorarioDelOperativo) => {
    const motivo = motivoHorarioDePersona(horario, operativosDelDia);
    if (motivo) {
      setError(motivo);
      return;
    }
    onAplicar(horario);
    ancla.current?.focus();
  };
  const aplicarEscrito = () => aplicar({ horaInicio: horaInicio.trim(), horaFin: horaFin.trim() });
  const claseCampo = `input input-bordered input-sm w-full min-w-0 ${error ? "input-error" : ""}`;

  return createPortal(
    <div ref={panel} style={estilo} data-popover-horario>
      <div
        role="dialog"
        aria-labelledby={idTitulo}
        className="box-border w-[340px] max-w-[calc(100vw-32px)] overflow-hidden rounded-card border border-base-300 bg-base-100 p-3 shadow-lg"
        onKeyDown={(evento) => {
          if (evento.key === "Escape") {
            // Antes que el oyente del gancho: este cierre devuelve el foco al chip.
            evento.stopPropagation();
            cerrarConFoco();
          } else if (evento.key === "Enter" && (evento.target as HTMLElement).tagName === "INPUT") {
            evento.preventDefault();
            aplicarEscrito();
          }
        }}
      >
        <p
          id={idTitulo}
          className="mb-2 truncate text-11 font-bold uppercase tracking-wider text-ayuda"
          title={nombre}
        >
          Horario de {nombreCortoDePersona(nombre)}
        </p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
          <input
            ref={inicio}
            className={claseCampo}
            aria-label={`Inicio de ${nombre}`}
            aria-invalid={Boolean(error) || undefined}
            placeholder="Inicio"
            list={idHoras}
            inputMode="numeric"
            autoComplete="off"
            value={horaInicio}
            onChange={(evento) => {
              setHoraInicio(evento.target.value);
              setError(null);
            }}
          />
          <span className="text-xs text-ayuda">a</span>
          <input
            className={claseCampo}
            aria-label={`Fin de ${nombre}`}
            aria-invalid={Boolean(error) || undefined}
            placeholder="Fin"
            list={idHoras}
            inputMode="numeric"
            autoComplete="off"
            value={horaFin}
            onChange={(evento) => {
              setHoraFin(evento.target.value);
              setError(null);
            }}
          />
        </div>
        {atajos.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Horarios frecuentes">
            {atajos.map((atajo) => {
              const elegido = horaInicio === atajo.inicio && horaFin === atajo.fin;
              return (
                <button
                  key={`${atajo.inicio}-${atajo.fin}`}
                  type="button"
                  aria-pressed={elegido}
                  className={`h-6 rounded-badge border px-2 text-11 font-semibold ${
                    elegido
                      ? "border-primary bg-info-fondo text-info-texto"
                      : "border-neutro-borde bg-base-100 text-neutro-texto hover:border-primary"
                  }`}
                  onClick={() => {
                    setHoraInicio(atajo.inicio);
                    setHoraFin(atajo.fin);
                    setError(null);
                  }}
                >
                  {comoHoraInstitucional(atajo.inicio)}–{comoHoraInstitucional(atajo.fin)}
                </button>
              );
            })}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs text-error-texto">
            ⚠ {error}
          </p>
        )}
        {/* PIE EN DOS FILAS: el enlace (solo con excepción) y, bajo el filete, los botones. */}
        {excepcion && (
          <div className="mt-2.5 flex" data-fila-usar-base>
            <button
              type="button"
              className="text-12 font-semibold text-primary no-underline hover:no-underline"
              onClick={() => aplicar(base)}
            >
              Usar horario del operativo
            </button>
          </div>
        )}
        <div className="mt-2.5 flex justify-end gap-2 border-t border-base-200 pt-2.5" data-fila-botones>
          <Boton variante="secundario" tamano="sm" onClick={cerrarConFoco}>
            Cancelar
          </Boton>
          <Boton variante="primario" tamano="sm" onClick={aplicarEscrito}>
            Aplicar
          </Boton>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default PopoverHorarioPersona;
