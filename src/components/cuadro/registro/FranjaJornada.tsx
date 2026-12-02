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
 * Planes `transporte-backend/docs/PLAN-registro-franja-jornada.md` y `PLAN-ventana-por-jornada.md`.
 * Es solo la vista: la fecha la lleva la página (en la URL) y si el registro de ESA fecha está abierto
 * lo dice el servidor (`useVentanaJornada`), que llega en `abierta`.
 *
 * TRES TONOS (`estadoDeJornada`): mañana abierta verde, posterior abierta naranja, fecha CERRADA roja
 * (con «Mañana», «Hoy», «Ayer» o «Hace N días»). El color acompaña al distintivo y a la línea, que lo
 * dicen en palabras (regla 6). El botón lleva a mañana si está abierta; si ya cerró, a la próxima
 * fecha abierta.
 */

import { useRef, type FC, type ReactNode } from "react";

import Iconos from "../../common/Iconos.tsx";
import Alert from "../../ui/Alert.tsx";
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

/** La línea de hoy o de una fecha pasada si nada la bloquea (un departamento sin hora de cierre). */
const LINEA_PASADA_SIN_BLOQUEO = {
  hoy: "Es la jornada de hoy, ya en curso.",
  antes: "Esta jornada ya pasó.",
};

type FranjaJornadaProps = {
  fecha: string;
  /** Si el registro de esa fecha está abierto, según el servidor; `null` mientras no se sabe. */
  abierta?: boolean | null;
  /** Por qué no se puede registrar para esa fecha (jornada cerrada o cuadro); `null` si se puede. */
  motivoBloqueo: string | null;
  /** Si mañana sigue abierta; `null` mientras no se sabe (se supone que sí). */
  mananaAbierta?: boolean | null;
  /** La primera fecha abierta desde mañana: a dónde lleva el botón cuando mañana ya cerró. */
  proximaAbierta?: string | null;
  /** Aviso informativo dentro de la franja («El registro para mañana ya cerró…»). */
  aviso?: string | null;
  onCambiar: (fecha: string) => void;
  /** Hoy, `AAAA-MM-DD` (el del servidor; las pruebas lo fijan). */
  hoy?: string;
  /** La versalita sobre la fecha (2026-12-01): «JORNADA DEL» en la Jornada del Día. */
  rotulo?: string;
  /** La línea bajo la fecha en lugar de la de estado: «AMC-2026-12-02 · Semana 49». */
  subtitulo?: ReactNode;
  /** Lo que va a la derecha antes de ‹ › (chips de la Jornada del Día). */
  extra?: ReactNode;
  /** Sin «Volver a mañana» ni «Ir a la próxima fecha abierta». */
  sinDestino?: boolean;
};

const FranjaJornada: FC<FranjaJornadaProps> = ({
  fecha,
  abierta = null,
  motivoBloqueo,
  mananaAbierta = null,
  proximaAbierta = null,
  aviso = null,
  onCambiar,
  hoy = fechaDeHoy(),
  rotulo = "REGISTRANDO PARA LA JORNADA DEL",
  subtitulo,
  extra,
  sinDestino = false,
}) => {
  const calendario = useRef<HTMLInputElement>(null);
  const estado = estadoDeJornada(fecha, hoy, abierta);
  const manana = sumarDias(hoy, 1);
  const linea =
    motivoBloqueo ??
    (estado.dias === 1
      ? LINEA_DE_JORNADA.manana
      : estado.dias > 1
        ? LINEA_DE_JORNADA.posterior
        : estado.dias === 0
          ? LINEA_PASADA_SIN_BLOQUEO.hoy
          : LINEA_PASADA_SIN_BLOQUEO.antes);
  // Mañana si sigue abierta; si ya cerró, la próxima fecha abierta. Nunca la fecha en que ya se está.
  const destino = sinDestino
    ? null
    : mananaAbierta === false
      ? proximaAbierta && proximaAbierta !== fecha
        ? { fecha: proximaAbierta, texto: "Ir a la próxima fecha abierta" }
        : null
      : fecha !== manana
        ? { fecha: manana, texto: "Volver a mañana" }
        : null;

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
        <span className="ds-franja-jornada-rotulo">{rotulo}</span>
        <span className="flex flex-wrap items-center gap-2">
          <b className="ds-franja-jornada-fecha" data-fecha-jornada>
            {fechaEnPalabras(fecha)}
          </b>
          <Badge variante={VARIANTE_DISTINTIVO[estado.tono]} data-distintivo-jornada>
            {estado.distintivo}
          </Badge>
        </span>
        {subtitulo !== undefined ? (
          <span className="ds-franja-jornada-linea" data-subtitulo-jornada>
            {subtitulo}
          </span>
        ) : (
          <span className="ds-franja-jornada-linea" role="status">
            {linea}
          </span>
        )}
        {aviso && (
          <div data-aviso-jornada>
            <Alert variante="info" compacto>
              {aviso}
            </Alert>
          </div>
        )}
      </div>
      <div className="ds-franja-jornada-acciones">
        {extra}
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
        {destino && (
          <Button variante="primary" tamano="sm" onClick={() => onCambiar(destino.fecha)}>
            {destino.texto}
          </Button>
        )}
      </div>
    </div>
  );
};

export default FranjaJornada;
