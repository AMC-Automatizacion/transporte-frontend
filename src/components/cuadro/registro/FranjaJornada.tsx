/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: FranjaJornada.tsx
 * Responsabilidad: La franja «Registrando para la jornada del…» bajo la barra azul del formulario:
 *   la fecha en palabras, su distintivo (Mañana · En N días · Hoy · Ayer · Hace N días), la línea de
 *   estado y los controles para cambiarla.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-01
 *
 * Plan `transporte-backend/docs/PLAN-registro-franja-jornada.md` (D1 = A, D2 = A), referencia
 * `Prototipo_Registro_Franja_Jornada.html`. Es solo la vista: la fecha la lleva la página (en la URL)
 * y si se puede registrar lo decide el bloqueo de siempre, que llega ya redactado en `motivoBloqueo`.
 *
 * TRES TONOS (`estadoDeJornada`): mañana verde, posterior naranja, hoy o antes rojo. El color
 * acompaña al distintivo y a la línea, que lo dicen en palabras (regla 6).
 */

import { useRef, type FC } from "react";

import Iconos from "../../common/Iconos.tsx";
import Badge from "../../ui/Badge.tsx";
import Button from "../../ui/Button.tsx";
import {
  estadoDeJornada,
  fechaDeHoy,
  LINEA_DE_JORNADA,
  sumarDias,
  type TonoJornada,
} from "../../../utils/jornada.util.ts";
import { fechaEnPalabras } from "../../../utils/texto.util.ts";

const VARIANTE_DISTINTIVO: Record<TonoJornada, "success" | "warning" | "error"> = {
  manana: "success",
  posterior: "warning",
  pasada: "error",
};

/** La línea de la franja roja si nada la bloquea (el cuadro de hoy aún abierto). */
const LINEA_PASADA_SIN_BLOQUEO = {
  hoy: "Es la jornada de hoy, ya en curso.",
  antes: "Esta jornada ya pasó.",
};

type FranjaJornadaProps = {
  fecha: string;
  /** Por qué no se puede registrar para esa fecha (ventana o cuadro); `null` si se puede. */
  motivoBloqueo: string | null;
  onCambiar: (fecha: string) => void;
  /** Hoy, `AAAA-MM-DD` (las pruebas lo fijan). */
  hoy?: string;
};

const FranjaJornada: FC<FranjaJornadaProps> = ({ fecha, motivoBloqueo, onCambiar, hoy = fechaDeHoy() }) => {
  const calendario = useRef<HTMLInputElement>(null);
  const estado = estadoDeJornada(fecha, hoy);
  const manana = sumarDias(hoy, 1);
  const linea =
    estado.tono === "pasada"
      ? (motivoBloqueo ?? (estado.dias === 0 ? LINEA_PASADA_SIN_BLOQUEO.hoy : LINEA_PASADA_SIN_BLOQUEO.antes))
      : LINEA_DE_JORNADA[estado.tono];

  const abrirCalendario = () => {
    const campo = calendario.current;
    if (!campo) return;
    try {
      campo.showPicker();
    } catch {
      campo.click();
    }
  };

  return (
    <div className="ds-franja-jornada" data-tono={estado.tono} data-franja-jornada={estado.tono}>
      <span className="ds-franja-jornada-icono" aria-hidden="true">
        <Iconos nombre="fechaJornada" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="ds-franja-jornada-rotulo">REGISTRANDO PARA LA JORNADA DEL</span>
        <span className="flex flex-wrap items-center gap-2">
          <b className="ds-franja-jornada-fecha" data-fecha-jornada>
            {fechaEnPalabras(fecha)}
          </b>
          <Badge variante={VARIANTE_DISTINTIVO[estado.tono]} data-distintivo-jornada>
            {estado.distintivo}
          </Badge>
        </span>
        <span className="ds-franja-jornada-linea" role="status">
          {linea}
        </span>
      </div>
      <div className="ds-franja-jornada-acciones">
        <Button variante="outline" tamano="sm" onClick={() => onCambiar(sumarDias(fecha, -1))}>
          ‹ Día anterior
        </Button>
        <Button variante="outline" tamano="sm" onClick={() => onCambiar(sumarDias(fecha, 1))}>
          Día siguiente ›
        </Button>
        <Button variante="outline" tamano="sm" icono="fechaJornada" cuadrado etiqueta="Elegir otra fecha" onClick={abrirCalendario} />
        <input
          ref={calendario}
          type="date"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          value={fecha}
          onChange={(evento) => {
            if (evento.target.value) onCambiar(evento.target.value);
          }}
        />
        {fecha !== manana && (
          <Button variante="primary" tamano="sm" onClick={() => onCambiar(manana)}>
            Volver a mañana
          </Button>
        )}
      </div>
    </div>
  );
};

export default FranjaJornada;
