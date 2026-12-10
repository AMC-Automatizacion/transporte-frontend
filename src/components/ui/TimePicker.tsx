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
 * · Clic, flecha abajo o Enter con el campo vacío abren el popover (220 px, `ds-popover-hora`):
 *   SOLO tres columnas (Hora 1–12, Minutos cada `pasoMinutos`, AM/PM) con la opción elegida en
 *   primary y a la vista. Sin accesos rápidos ni pie (2026-12-02, segunda versión del prototipo):
 *   se cierra al elegir AM/PM, con el clic afuera, con Esc o con Enter; elegir hora o minutos no.
 * · Con hora, una «✕» dentro del campo (a la izquierda del reloj) la borra sin abrir el popover.
 * · Escritura libre: «8», «8:30», «830», «8.30», «8p», «8:30 pm», «20:30» (`interpretarHora`). Al
 *   salir del campo se reescribe en 12 h. Lo que no es una hora marca el borde y dice «Hora no válida
 *   (ej. 8:30 AM)»; a la pantalla llega tal cual, para que su validación siga impidiendo guardar.
 *   Una hora completa en 24 h («08:00») llega a la pantalla al teclearla, sin esperar a salir.
 * · `horaInicio` (solo en el campo Fin): debajo, la duración («8 h 30 min»), que cuenta el cruce de
 *   la medianoche (20:00 a 04:00 son 8 h). Sin «+1 día» desde el 2026-12-04.
 * · Teclado: en las columnas, arriba/abajo cambian la opción, izquierda/derecha pasan de columna,
 *   Enter y Esc cierran y devuelven el foco al campo. Con el ratón el foco se queda en el campo.
 *
 * EN 24 H (2026-12-03, `formato="24h"` o el contexto `FormatoHora` de los formularios de operativo):
 * el campo muestra «08:00» / «18:30» (placeholder «ej. 08:00»), el popover (170 px) tiene DOS columnas
 * —Hora 00–23 y Min cada `pasoMinutos` (30 por omisión)— y se cierra al elegir los minutos. Se teclea
 * sin AM/PM (`interpretarHora24`): «8», «830», «1830», «18:30», «18.30»; lo demás dice «Hora no válida
 * (ej. 18:30)». Las opciones van con `tabIndex={-1}`: Tab pasa de Inicio a Fin y guarda lo escrito.
 * Sin `formato` ni contexto, todo lo anterior en 12 h sigue igual.
 *
 * CON «H» (2026-12-04, `horarioOperativo.util.ts`): en 24 h el campo y las sugerencias se leen
 * «08H00» (placeholder «ej. 08H00», error «Hora no válida (ej. 18H30)»); se acepta escribir «0800»,
 * «08:00», «08.00», «08h00» y «08H00». Las columnas no cambian.
 *
 * BUSCADOR EN 24 H (2026-12-04): con el campo vacío, las columnas; al escribir, el popover pasa a una
 * lista filtrada de medias horas (`horasQueCoinciden`): «N coincidencias», cada opción con su franja
 * (madrugada, mañana, tarde, noche) y los dígitos que coinciden resaltados; una hora válida fuera de
 * la lista («2015») va primera. Las flechas mueven la activa; Enter la elige; Tab y salir del campo
 * la confirman (la primera por omisión); Esc cierra. Sin opciones: «Hora no válida · usa 00:00 a
 * 23:59» y el campo en rojo. Al borrar el texto vuelven las columnas.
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
import { useFormatoHora, type FormatoDeHora } from "../../context/FormatoHoraContext.tsx";
import { usePanelFlotante } from "../../hooks/usePanelFlotante.ts";
import {
  esHoraDeReloj,
  formatHora12,
  interpretarHora,
  interpretarHora24,
  horasQueCoinciden,
  minutosDelHorario,
} from "../../utils/horario.util.ts";
import { partesPorPosiciones } from "../../utils/busqueda.util.ts";
import { formatHoraOperativo } from "../../utils/horarioOperativo.util.ts";
import TextoResaltado from "./TextoResaltado.tsx";
import { textoDuracion } from "../../utils/registroConfigurable.util.ts";
import Field from "./Field.tsx";

const MENSAJE_HORA_NO_VALIDA = "Hora no válida (ej. 8:30 AM)";
const MENSAJE_HORA_NO_VALIDA_24 = "Hora no válida (ej. 18H30)";
/** Lo que dice la lista del buscador cuando nada coincide. */
const SIN_COINCIDENCIAS_24 = "Hora no válida · usa 00H00 a 23H59";

const HORAS_24 = Array.from({ length: 24 }, (_, hora) => hora);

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
const PATRON_COMPLETA = /^\s*\d{1,2}[:Hh]\d{2}\s*$/;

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
  /** Cada cuántos minutos ofrece la columna de minutos (15: 00/15/30/45). */
  pasoMinutos?: number;
  /** La hora de inicio del horario: en el campo Fin, muestra la duración y «+1 día». */
  horaInicio?: string;
  /** «12h» (por omisión) o «24h»; sin prop, el del contexto `FormatoHora` (2026-12-03). */
  formato?: FormatoDeHora;
};

type ColumnaProps = {
  etiqueta: string;
  titulo: string;
  opciones: readonly { clave: string; texto: string }[];
  elegida: string | null;
  onElegir: (clave: string) => void;
  /** Pasar a la columna de la izquierda (-1) o de la derecha (1). */
  onCambiarColumna: (direccion: -1 | 1) => void;
  /** Tras elegir con clic, Enter o Espacio (no con las flechas): AM/PM cierra el popover. */
  onConfirmar?: () => void;
  /** Ninguna opción entra con Tab (24 h): Tab pasa al campo siguiente. */
  sinTab?: boolean;
};

/** Una columna del selector: un `listbox` con foco itinerante (solo la elegida entra con Tab). */
const Columna: FC<ColumnaProps> = ({
  etiqueta,
  titulo,
  opciones,
  elegida,
  onElegir,
  onCambiarColumna,
  onConfirmar,
  sinTab = false,
}) => {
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
            tabIndex={!sinTab && indice === enfocable ? 0 : -1}
            className="ds-hora-opcion"
            onClick={() => {
              onElegir(opcion.clave);
              onConfirmar?.();
            }}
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
  placeholder,
  onBlur,
  className,
  compacto = false,
  pasoMinutos,
  horaInicio,
  formato,
}) => {
  const delContexto = useFormatoHora();
  const en24 = (formato ?? delContexto) === "24h";
  const interpretar = en24 ? interpretarHora24 : interpretarHora;
  const paso = pasoMinutos ?? (en24 ? 30 : 15);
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
  /** La opción activa del buscador en 24 h (la primera al escribir). */
  const [activa, setActiva] = useState(0);

  const cerrar = useCallback(() => setAbierto(false), []);
  const estilo = usePanelFlotante(abierto, campo, panel, cerrar, { seguir: true });

  // BUSCADOR EN 24 H: con algo escrito, la lista filtrada en lugar de las columnas.
  const buscando = en24 && borrador !== null && borrador.trim() !== "";
  const busqueda = buscando ? horasQueCoinciden(borrador ?? "") : null;
  const opcionesBuscadas = busqueda?.opciones ?? [];
  const indiceActivo = Math.min(activa, Math.max(0, opcionesBuscadas.length - 1));
  const sinCoincidencias = Boolean(busqueda?.noValida);
  const valida = esHoraDeReloj(valor);
  const noValida = borrador === null && valor.trim() !== "" && !valida;
  const mensaje =
    noValida || sinCoincidencias
      ? en24
        ? MENSAJE_HORA_NO_VALIDA_24
        : MENSAJE_HORA_NO_VALIDA
      : typeof error === "string" && error
        ? error
        : null;
  const hayError = noValida || sinCoincidencias || Boolean(error);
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
    // En 24 h vale la opción activa del buscador (la primera por omisión): «83» → 08:30.
    const hora = en24
      ? (horasQueCoinciden(borrador).opciones[indiceActivo]?.valor ?? (borrador.trim() === "" ? "" : null))
      : interpretar(borrador);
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
    // La elegida o, sin ella, la primera (en 24 h ninguna tiene `tabindex="0"`).
    (columna?.querySelector<HTMLElement>("[aria-selected=true]") ?? columna?.querySelector<HTMLElement>("[role=option]"))?.focus();
  };

  const alPulsarCampo = (evento: KeyboardEvent<HTMLInputElement>) => {
    // Buscador en 24 h: las flechas mueven la opción activa y Enter la elige.
    if (buscando) {
      if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
        evento.preventDefault();
        setAbierto(true);
        const paso = evento.key === "ArrowDown" ? 1 : -1;
        setActiva(Math.max(0, Math.min(opcionesBuscadas.length - 1, indiceActivo + paso)));
        return;
      }
      if (evento.key === "Enter") {
        // Elige la activa y deja pasar la tecla, como con lo escrito: el horario por persona aplica con Enter.
        evento.preventDefault();
        const elegida = opcionesBuscadas[indiceActivo];
        if (elegida) {
          setBorrador(null);
          elegir(elegida.valor);
          setAbierto(false);
        } else confirmarBorrador();
        return;
      }
    }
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
      // Enter elige la opción enfocada y cierra (en AM/PM, igual que el clic).
      evento.preventDefault();
      evento.stopPropagation();
      (evento.target as HTMLButtonElement).click();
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

  const minutos = Array.from({ length: Math.ceil(60 / paso) }, (_, i) => i * paso);
  const hora24 = valida ? Number(valor.slice(0, 2)) : 8;
  const minuto24 = valida ? Number(valor.slice(3)) : 0;
  const con24 = (hora: number, minuto: number) => elegir(`${dosCifras(hora)}:${dosCifras(minuto)}`);
  // Un minuto fuera del paso (un cierre a las 13:49) se ofrece también, ya elegido.
  if (valida && !minutos.includes(partes.minuto)) {
    minutos.push(partes.minuto);
    minutos.sort((a, b) => a - b);
  }

  const duracion = horaInicio !== undefined ? minutosDelHorario(horaInicio, valor) : null;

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
          placeholder={placeholder ?? (en24 ? "ej. 08H00" : "ej. 8:00 AM")}
          aria-label={etiqueta ? undefined : etiquetaAccesible}
          aria-required={obligatorio || undefined}
          aria-invalid={hayError || undefined}
          aria-describedby={describe}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          aria-controls={abierto ? idPanel : undefined}
          disabled={deshabilitado}
          value={borrador ?? (valida ? (en24 ? formatHoraOperativo(valor) : formatHora12(valor)) : valor)}
          aria-activedescendant={
            buscando && abierto && opcionesBuscadas[indiceActivo] ? `${idPanel}-${indiceActivo}` : undefined
          }
          onChange={(evento) => {
            const texto = evento.target.value;
            setBorrador(texto);
            setActiva(0);
            // En 24 h, escribir abre la lista filtrada.
            if (en24 && texto.trim() !== "" && !deshabilitado) setAbierto(true);
            if (texto.trim() === "") entregar("");
            else if (PATRON_COMPLETA.test(texto)) {
              const hora = interpretar(texto);
              if (hora) entregar(hora);
            }
          }}
          onClick={abrir}
          onKeyDown={alPulsarCampo}
          onBlur={alSalirCampo}
        />
        {(borrador ?? valor) !== "" && !deshabilitado && (
          <button
            type="button"
            tabIndex={-1}
            className="ds-campo-hora-limpiar"
            aria-label="Borrar la hora"
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => {
              setAbierto(false);
              elegir("");
            }}
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}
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
            className={en24 ? "ds-popover ds-popover-hora ds-popover-hora-24" : "ds-popover ds-popover-hora"}
            onMouseDown={(evento) => evento.preventDefault()}
            onKeyDown={alPulsarPanel}
            onBlur={alSalirPanel}
          >
            {buscando ? (
              <div className="ds-hora-busqueda">
                <p className="ds-hora-busqueda-titulo" aria-live="polite">
                  {sinCoincidencias
                    ? SIN_COINCIDENCIAS_24
                    : `${opcionesBuscadas.length} ${opcionesBuscadas.length === 1 ? "coincidencia" : "coincidencias"}`}
                </p>
                {!sinCoincidencias && (
                  <ul role="listbox" aria-label="Horas que coinciden" className="ds-hora-busqueda-lista">
                    {opcionesBuscadas.map((opcion, indice) => (
                      <li key={opcion.valor}>
                        <button
                          type="button"
                          id={`${idPanel}-${indice}`}
                          role="option"
                          tabIndex={-1}
                          aria-selected={indice === indiceActivo}
                          className="ds-hora-busqueda-opcion"
                          ref={(boton) => {
                            if (indice === indiceActivo) boton?.scrollIntoView?.({ block: "nearest" });
                          }}
                          onMouseEnter={() => setActiva(indice)}
                          onClick={() => {
                            elegir(opcion.valor);
                            cerrarConFoco();
                          }}
                        >
                          <span className="ds-hora-busqueda-valor">
                            <TextoResaltado partes={partesPorPosiciones(formatHoraOperativo(opcion.valor), opcion.posiciones)} />
                          </span>
                          <span className="ds-hora-busqueda-franja">{opcion.franja}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : en24 ? (
              <div className="ds-hora-columnas">
                <Columna
                  etiqueta="Hora"
                  titulo="Hora"
                  opciones={HORAS_24.map((hora) => ({ clave: String(hora), texto: dosCifras(hora) }))}
                  elegida={valida ? String(hora24) : null}
                  onElegir={(clave) => con24(Number(clave), minuto24)}
                  onCambiarColumna={(direccion) => enfocarColumna(0 + direccion)}
                  sinTab
                />
                <Columna
                  etiqueta="Minutos"
                  titulo="Min"
                  opciones={minutos.map((minuto) => ({ clave: String(minuto), texto: dosCifras(minuto) }))}
                  elegida={valida ? String(minuto24) : null}
                  onElegir={(clave) => con24(hora24, Number(clave))}
                  onCambiarColumna={(direccion) => enfocarColumna(1 + direccion)}
                  onConfirmar={cerrarConFoco}
                  sinTab
                />
              </div>
            ) : (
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
                onConfirmar={cerrarConFoco}
              />
            </div>
            )}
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
