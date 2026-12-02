/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: TimePicker.tsx
 * Responsabilidad: El campo de hora del sistema: se lee y se escribe en 12 h, se elige en un popover
 *   (accesos rápidos, hora · minutos · AM/PM) y se guarda en «HH:mm».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-02
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * REEMPLAZA A `TimeField` (2026-12-02). El `<datalist>` de 48 horas abría en Chrome la lista nativa
 * en 24 h, larga, sin el estilo del DS y tapando el formulario. Ahora:
 *
 * · El campo muestra la hora en 12 h («8:00 AM», `formatHora12`) con un reloj a la derecha. Hacia
 *   afuera la hora sigue en «HH:mm» (24 h): ni el servidor ni las reglas de horario cambian.
 * · Clic, flecha abajo o Enter con el campo vacío abren el popover (280 px, `ds-popover-hora`):
 *   accesos rápidos (`atajos`), tres columnas (Hora 1–12, Minutos cada `pasoMinutos`, AM/PM) con la
 *   opción elegida en primary y a la vista, y el pie «Limpiar» / «Listo».
 * · Escritura libre: «8», «8:30», «830», «8.30», «8p», «8:30 pm», «20:30» (`interpretarHora`). Al
 *   salir del campo se reescribe en 12 h. Lo que no es una hora marca el borde y dice «Hora no válida
 *   (ej. 8:30 AM)»; a la pantalla llega tal cual, para que su validación siga impidiendo guardar.
 *   Una hora completa en 24 h («08:00») llega a la pantalla al teclearla, sin esperar a salir.
 * · `horaInicio` (solo en el campo Fin): debajo, la duración («8 h 30 min») y, si Fin es menor que
 *   Inicio, el distintivo «+1 día» (turno nocturno).
 * · Teclado: en las columnas, arriba/abajo cambian la opción, izquierda/derecha pasan de columna,
 *   Enter y Esc cierran y devuelven el foco al campo. Con el ratón el foco se queda en el campo.
 *
 * El popover va en un portal (`usePanelFlotante`) y se marca `data-panel-hijo`: si el campo está
 * dentro de otro popover (el horario por persona), elegir una hora no cierra el de afuera.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FC,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";

import Iconos from "../common/Iconos.tsx";
import { usePanelFlotante } from "../../hooks/usePanelFlotante.ts";
import {
  esHoraDeReloj,
  formatHora12,
  interpretarHora,
  minutosDelHorario,
} from "../../utils/horario.util.ts";
import { textoDuracion } from "../../utils/registroConfigurable.util.ts";
import Badge from "./Badge.tsx";
import Button from "./Button.tsx";
import Field from "./Field.tsx";

/** Los accesos rápidos por omisión: los inicios y fines de turno más usados. */
const ATAJOS_DE_HORA: readonly string[] = ["06:00", "08:00", "16:00", "16:30", "20:00", "00:30"];

const MENSAJE_HORA_NO_VALIDA = "Hora no válida (ej. 8:30 AM)";

const HORAS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MERIDIANOS = ["AM", "PM"] as const;

type Meridiano = (typeof MERIDIANOS)[number];
type Partes = { hora: number; minuto: number; meridiano: Meridiano };

const dosCifras = (numero: number) => String(numero).padStart(2, "0");

/** La hora en sus tres columnas. Sin hora, se parte de las 8:00 AM. */
const partesDe = (valor: string): Partes => {
  const hora = esHoraDeReloj(valor) ? valor : "08:00";
  const horas = Number(hora.slice(0, 2));
  return { hora: horas % 12 || 12, minuto: Number(hora.slice(3)), meridiano: horas < 12 ? "AM" : "PM" };
};

const comoValor = ({ hora, minuto, meridiano }: Partes): string =>
  `${dosCifras((hora % 12) + (meridiano === "PM" ? 12 : 0))}:${dosCifras(minuto)}`;

/** Lo tecleado que ya es una hora completa en 24 h: se entrega sin esperar a salir del campo. */
const PATRON_COMPLETA = /^\s*\d{1,2}:\d{2}\s*$/;

export type TimePickerProps = {
  /** La hora en «HH:mm»; vacía sin hora (o el texto no válido que se escribió). */
  valor: string;
  onCambio: (valor: string) => void;
  etiqueta?: string;
  /** Nombre accesible cuando no hay etiqueta visible. */
  "aria-label"?: string;
  /** Un texto de ayuda propio que describe el control, cuando no hay error ni `ayuda`. */
  "aria-describedby"?: string;
  id?: string;
  obligatorio?: boolean;
  ayuda?: string;
  /** Mensaje de error, o `true` para solo marcar el borde. */
  error?: string | boolean | null;
  deshabilitado?: boolean;
  placeholder?: string;
  /** Al salir del componente (campo y popover). */
  onBlur?: () => void;
  /** Solo para el acomodo del control. */
  className?: string;
  /** Compacto (2rem): filas de personas. */
  compacto?: boolean;
  /** Los accesos rápidos del popover, en «HH:mm». */
  atajos?: readonly string[];
  /** Cada cuántos minutos ofrece la columna de minutos (15: 00/15/30/45). */
  pasoMinutos?: number;
  /** La hora de inicio del horario: en el campo Fin, muestra la duración y «+1 día». */
  horaInicio?: string;
};

type ColumnaProps = {
  etiqueta: string;
  titulo: string;
  opciones: readonly { clave: string; texto: string }[];
  elegida: string | null;
  onElegir: (clave: string) => void;
  /** Pasar a la columna de la izquierda (-1) o de la derecha (1). */
  onCambiarColumna: (direccion: -1 | 1) => void;
};

/** Una columna del selector: un `listbox` con foco itinerante (solo la elegida entra con Tab). */
const Columna: FC<ColumnaProps> = ({ etiqueta, titulo, opciones, elegida, onElegir, onCambiarColumna }) => {
  const indiceElegido = opciones.findIndex((opcion) => opcion.clave === elegida);
  const enfocable = indiceElegido >= 0 ? indiceElegido : 0;

  const alPulsar = (evento: KeyboardEvent<HTMLDivElement>) => {
    const botones = [...evento.currentTarget.querySelectorAll<HTMLButtonElement>("[role=option]")];
    const actual = botones.indexOf(document.activeElement as HTMLButtonElement);
    const ir = (indice: number) => {
      const destino = Math.max(0, Math.min(opciones.length - 1, indice));
      onElegir(opciones[destino].clave);
      botones[destino]?.focus();
    };
    switch (evento.key) {
      case "ArrowDown":
        evento.preventDefault();
        ir(actual + 1);
        break;
      case "ArrowUp":
        evento.preventDefault();
        ir(actual - 1);
        break;
      case "Home":
        evento.preventDefault();
        ir(0);
        break;
      case "End":
        evento.preventDefault();
        ir(opciones.length - 1);
        break;
      case "ArrowLeft":
        evento.preventDefault();
        onCambiarColumna(-1);
        break;
      case "ArrowRight":
        evento.preventDefault();
        onCambiarColumna(1);
        break;
      default:
    }
  };

  return (
    <div className="ds-hora-columna">
      <span className="ds-hora-columna-titulo" aria-hidden="true">
        {titulo}
      </span>
      <div role="listbox" aria-label={etiqueta} className="ds-hora-opciones" onKeyDown={alPulsar}>
        {opciones.map((opcion, indice) => (
          <button
            key={opcion.clave}
            type="button"
            role="option"
            aria-selected={opcion.clave === elegida}
            tabIndex={indice === enfocable ? 0 : -1}
            className="ds-hora-opcion"
            onClick={() => onElegir(opcion.clave)}
          >
            {opcion.texto}
          </button>
        ))}
      </div>
    </div>
  );
};

const TimePicker: FC<TimePickerProps> = ({
  valor,
  onCambio,
  etiqueta,
  "aria-label": etiquetaAccesible,
  "aria-describedby": describePropio,
  id,
  obligatorio = false,
  ayuda,
  error,
  deshabilitado = false,
  placeholder = "ej. 8:00 AM",
  onBlur,
  className,
  compacto = false,
  atajos = ATAJOS_DE_HORA,
  pasoMinutos = 15,
  horaInicio,
}) => {
  const generado = useId();
  const idControl = id ?? generado;
  const idPanel = `${idControl}-selector`;
  const idDuracion = `${idControl}-duracion`;
  const campo = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  /** Lo que se está tecleando, hasta salir del campo; `null` mientras se muestra la hora guardada. */
  const [borrador, setBorrador] = useState<string | null>(null);

  const cerrar = useCallback(() => setAbierto(false), []);
  const estilo = usePanelFlotante(abierto, campo, panel, cerrar, { seguir: true });

  const valida = esHoraDeReloj(valor);
  const noValida = borrador === null && valor.trim() !== "" && !valida;
  const mensaje = noValida ? MENSAJE_HORA_NO_VALIDA : typeof error === "string" && error ? error : null;
  const hayError = noValida || Boolean(error);
  const partes = partesDe(valor);

  // Al abrir, la opción elegida de cada columna queda a la vista (sin mover la página).
  useLayoutEffect(() => {
    if (!abierto || !panel.current) return;
    panel.current.querySelectorAll<HTMLElement>(".ds-hora-opciones").forEach((columna) => {
      const elegida = columna.querySelector<HTMLElement>("[aria-selected=true]");
      if (elegida) {
        columna.scrollTop = elegida.offsetTop - columna.clientHeight / 2 + elegida.offsetHeight / 2;
      }
    });
  }, [abierto]);

  /** Entrega una hora; solo si cambia. */
  const entregar = (nueva: string) => {
    if (nueva !== valor) onCambio(nueva);
  };

  /** Lleva lo tecleado a «HH:mm» (o lo entrega tal cual si no es una hora). */
  const confirmarBorrador = () => {
    if (borrador === null) return;
    const hora = interpretarHora(borrador);
    setBorrador(null);
    entregar(hora ?? borrador.trim());
  };

  const elegir = (nueva: string) => {
    setBorrador(null);
    entregar(nueva);
  };

  const cerrarConFoco = () => {
    setAbierto(false);
    entrada.current?.focus();
  };

  const abrir = () => {
    if (!deshabilitado) setAbierto(true);
  };

  /** Desde el campo o desde otra columna: el foco a la opción elegida de una columna. */
  const enfocarColumna = (indice: number) => {
    const columnas = panel.current?.querySelectorAll<HTMLElement>(".ds-hora-opciones");
    const columna = columnas?.[Math.max(0, Math.min(columnas.length - 1, indice))];
    columna?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  };

  const alPulsarCampo = (evento: KeyboardEvent<HTMLInputElement>) => {
    switch (evento.key) {
      case "ArrowDown":
        evento.preventDefault();
        if (abierto) {
          confirmarBorrador();
          enfocarColumna(0);
        } else {
          abrir();
        }
        break;
      case "Enter":
        if (abierto) {
          // Cierra el popover. Con algo tecleado, la tecla sigue (confirma, como con él cerrado).
          evento.preventDefault();
          if (borrador === null) evento.stopPropagation();
          confirmarBorrador();
          setAbierto(false);
        } else if (borrador !== null) {
          // Normaliza lo escrito y deja pasar la tecla (el horario por persona aplica con Enter).
          evento.preventDefault();
          confirmarBorrador();
        } else if (valor.trim() === "") {
          evento.preventDefault();
          evento.stopPropagation();
          abrir();
        }
        break;
      case "Escape":
        if (abierto) {
          evento.preventDefault();
          evento.stopPropagation();
          setAbierto(false);
        }
        break;
      case "Tab":
        if (abierto) setAbierto(false);
        break;
      default:
    }
  };

  const alPulsarPanel = (evento: KeyboardEvent<HTMLDivElement>) => {
    if (evento.key === "Escape") {
      evento.preventDefault();
      evento.stopPropagation();
      cerrarConFoco();
    } else if (evento.key === "Enter" && (evento.target as HTMLElement).getAttribute("role") === "option") {
      evento.preventDefault();
      evento.stopPropagation();
      cerrarConFoco();
    } else if (evento.key === "Tab") {
      evento.preventDefault();
      cerrarConFoco();
    }
  };

  /** ¿El foco se va fuera del campo y del popover? */
  const seVa = (evento: FocusEvent) => {
    const destino = evento.relatedTarget as Node | null;
    return !(destino && (panel.current?.contains(destino) || campo.current?.contains(destino)));
  };

  const alSalirCampo = (evento: FocusEvent<HTMLInputElement>) => {
    confirmarBorrador();
    if (seVa(evento)) {
      setAbierto(false);
      onBlur?.();
    }
  };

  const alSalirPanel = (evento: FocusEvent<HTMLDivElement>) => {
    if (evento.relatedTarget && seVa(evento)) {
      setAbierto(false);
      onBlur?.();
    }
  };

  const conPartes = (cambio: Partial<Partes>) => elegir(comoValor({ ...partes, ...cambio }));

  const minutos = Array.from({ length: Math.ceil(60 / pasoMinutos) }, (_, i) => i * pasoMinutos);
  // Un minuto fuera del paso (un cierre a las 13:49) se ofrece también, ya elegido.
  if (valida && !minutos.includes(partes.minuto)) {
    minutos.push(partes.minuto);
    minutos.sort((a, b) => a - b);
  }

  const duracion = horaInicio !== undefined ? minutosDelHorario(horaInicio, valor) : null;
  const nocturno = duracion !== null && valor < (horaInicio ?? "");

  const describe =
    [mensaje ? `${idControl}-error` : ayuda && etiqueta ? `${idControl}-ayuda` : describePropio, duracion !== null ? idDuracion : null]
      .filter(Boolean)
      .join(" ") || undefined;

  const control = (
    <div className="flex min-w-0 flex-col gap-1">
      <div
        ref={campo}
        className={[
          "input ds-campo-hora w-full",
          compacto ? "input-sm" : "",
          hayError ? "input-error" : "",
          className ?? "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <input
          ref={entrada}
          id={idControl}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={etiqueta ? undefined : etiquetaAccesible}
          aria-required={obligatorio || undefined}
          aria-invalid={hayError || undefined}
          aria-describedby={describe}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          aria-controls={abierto ? idPanel : undefined}
          disabled={deshabilitado}
          value={borrador ?? (valida ? formatHora12(valor) : valor)}
          onChange={(evento) => {
            const texto = evento.target.value;
            setBorrador(texto);
            if (texto.trim() === "") entregar("");
            else if (PATRON_COMPLETA.test(texto)) {
              const hora = interpretarHora(texto);
              if (hora) entregar(hora);
            }
          }}
          onClick={abrir}
          onKeyDown={alPulsarCampo}
          onBlur={alSalirCampo}
        />
        <button
          type="button"
          tabIndex={-1}
          className="ds-campo-hora-reloj"
          aria-label="Abrir el selector de hora"
          disabled={deshabilitado}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() => {
            entrada.current?.focus();
            setAbierto((antes) => !antes && !deshabilitado);
          }}
        >
          <Iconos nombre="horario" />
        </button>
      </div>
      {!etiqueta && mensaje && (
        <span id={`${idControl}-error`} className="ds-field-error">
          {mensaje}
        </span>
      )}
      {duracion !== null && (
        <span id={idDuracion} className="ds-hora-duracion">
          <span>
            Duración: <b>{textoDuracion(duracion)}</b>
          </span>
          {nocturno && <Badge variante="info">+1 día</Badge>}
        </span>
      )}
      {abierto &&
        createPortal(
          <div
            ref={panel}
            id={idPanel}
            role="dialog"
            aria-label={`Elegir ${etiqueta ?? etiquetaAccesible ?? "la hora"}`}
            data-panel-hijo
            style={estilo}
            className="ds-popover ds-popover-hora"
            onMouseDown={(evento) => evento.preventDefault()}
            onKeyDown={alPulsarPanel}
            onBlur={alSalirPanel}
          >
            {atajos.length > 0 && (
              <div className="ds-hora-atajos" role="group" aria-label="Accesos rápidos">
                {atajos.map((atajo) => (
                  <button
                    key={atajo}
                    type="button"
                    className="ds-hora-atajo"
                    aria-pressed={valor === atajo}
                    onClick={() => {
                      elegir(atajo);
                      cerrarConFoco();
                    }}
                  >
                    {formatHora12(atajo)}
                  </button>
                ))}
              </div>
            )}
            <div className="ds-hora-columnas">
              <Columna
                etiqueta="Hora"
                titulo="Hora"
                opciones={HORAS_12.map((hora) => ({ clave: String(hora), texto: String(hora) }))}
                elegida={valida ? String(partes.hora) : null}
                onElegir={(clave) => conPartes({ hora: Number(clave) })}
                onCambiarColumna={(direccion) => enfocarColumna(0 + direccion)}
              />
              <Columna
                etiqueta="Minutos"
                titulo="Min"
                opciones={minutos.map((minuto) => ({ clave: String(minuto), texto: dosCifras(minuto) }))}
                elegida={valida ? String(partes.minuto) : null}
                onElegir={(clave) => conPartes({ minuto: Number(clave) })}
                onCambiarColumna={(direccion) => enfocarColumna(1 + direccion)}
              />
              <Columna
                etiqueta="AM o PM"
                titulo="AM/PM"
                opciones={MERIDIANOS.map((meridiano) => ({ clave: meridiano, texto: meridiano }))}
                elegida={valida ? partes.meridiano : null}
                onElegir={(clave) => conPartes({ meridiano: clave as Meridiano })}
                onCambiarColumna={(direccion) => enfocarColumna(2 + direccion)}
              />
            </div>
            <div className="ds-hora-pie">
              <Button variante="ghost" tamano="sm" onClick={() => elegir("")}>
                Limpiar
              </Button>
              <Button variante="primary" tamano="sm" onClick={cerrarConFoco}>
                Listo
              </Button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );

  if (!etiqueta) return control;
  return (
    <Field
      etiqueta={etiqueta}
      htmlFor={idControl}
      obligatorio={obligatorio}
      ayuda={ayuda}
      error={mensaje}
      vincular={false}
    >
      {control}
    </Field>
  );
};

export default TimePicker;
