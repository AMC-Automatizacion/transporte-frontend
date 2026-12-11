/**
 * App: Cuadro de Colores
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: SelectUnicoBuscable.tsx
 * Responsabilidad: Elegir UNA opción de un catálogo escribiendo para buscarla: chip con ✕ y lista. Es
 *   la implementación de `SearchSelect modo="single"`: las pantallas no la importan directamente.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-04
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * EL BUSCADOR DE `MultiSelect` (Zonales, Instituciones) CON SELECCIÓN ÚNICA. Nació para el punto de
 * encuentro del operativo, que era un `<select>` nativo:
 *
 *   · Sin elegir: el `input` del DS con su marcador; al escribir o enfocar se abre la lista en un
 *     portal (`usePanelFlotante`, el ancho del campo). La búsqueda es por texto parcial sobre el
 *     texto, sin mayúsculas ni tildes, con lo que coincide resaltado.
 *   · SOLO EL NOMBRE (2026-12-04, «punto por zonal»): la fila no repite su grupo (la zonal). Con más
 *     de un grupo en la lista, un encabezado por grupo (versalitas, `ds-lista-grupo`) los separa; un
 *     grupo que la búsqueda deja vacío no muestra su encabezado.
 *   · Elegida: un chip (`ds-chip ds-chip-unico`) con el texto (y su nota, si la tiene) y ✕; el
 *     buscador se oculta.
 *     Al quitarlo, vuelve el buscador con el foco.
 *   · Sin coincidencias: «Sin resultados para «texto»» y, si hay \`accionSinResultados\`, su botón
 *     («+ Agregar punto de encuentro «TEXTO»»). No se guarda texto libre: solo una opción.
 *   · Teclado: ↓ ↑ mueven la activa, Enter la elige, Esc cierra.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import { usePanelFlotante } from "../../hooks/usePanelFlotante.ts";
import { coincideCon, partesResaltadas } from "../../utils/busqueda.util.ts";
import TextoResaltado from "./TextoResaltado.tsx";

/** Una opción: su clave (el valor), el texto, su grupo (la zonal) y una nota solo para el chip. */
export type OpcionBuscable = {
  clave: string;
  texto: string;
  /** El encabezado bajo el que va (la zonal); las opciones de un grupo llegan seguidas. */
  grupo?: string;
  /** Solo en el chip («Nuevo · se registra al guardar»). */
  nota?: string;
  /** Solo se muestra elegida (el punto nuevo pendiente): no aparece en la lista. */
  soloElegida?: boolean;
  /** Va siempre al final, sin filtrar (la captura libre «ADICIONALES…» de un catálogo que la prevé). */
  fija?: boolean;
};

export type SelectUnicoBuscableProps = {
  /** El `id` del buscador: lo cita la etiqueta (`htmlFor`). */
  id: string;
  opciones: readonly OpcionBuscable[];
  /** La clave elegida; «» sin elegir. */
  valor: string;
  onCambio: (clave: string) => void;
  marcador: string;
  deshabilitado?: boolean;
  /** Apagado con un texto propio en el marcador («Elija primero una zonal»). */
  marcadorDeshabilitado?: string;
  invalido?: boolean;
  /** El `id` del mensaje de error, para `aria-describedby`. */
  describe?: string;
  obligatorio?: boolean;
  /** El nombre de la lista y del chip para el lector de pantalla. */
  etiqueta: string;
  /** Lo que se ofrece sin coincidencias: el texto del botón y qué hace con lo escrito. */
  accionSinResultados?: { texto: (escrito: string) => string; onElegir: (escrito: string) => void };
  /** Sin opciones ni texto escrito: lo que dice la lista. */
  textoVacio?: string;
};

const ALTO_LISTA = 260;
const ANCHO_MINIMO_LISTA = 340;

const SelectUnicoBuscable = ({
  id,
  opciones,
  valor,
  onCambio,
  marcador,
  deshabilitado = false,
  marcadorDeshabilitado,
  invalido = false,
  describe,
  obligatorio = false,
  etiqueta,
  accionSinResultados,
  textoVacio = "No hay opciones.",
}: SelectUnicoBuscableProps) => {
  const [busqueda, setBusqueda] = useState("");
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(0);
  const entrada = useRef<HTMLInputElement>(null);
  const ancla = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const idLista = `${useId()}-lista`;
  /** Tras quitar el chip, el foco vuelve al buscador cuando aparece. */
  const enfocarAlVolver = useRef(false);

  const elegida = opciones.find((opcion) => opcion.clave === valor) ?? null;

  const filtradas = opciones.filter(
    (opcion) => !opcion.soloElegida && !opcion.fija && coincideCon(busqueda, opcion.texto),
  );
  const fijas = opciones.filter((opcion) => opcion.fija);
  const escrito = busqueda.trim();
  const accion = escrito !== "" && filtradas.length === 0 && accionSinResultados ? accionSinResultados : null;
  /** Lo que se recorre con las flechas: las opciones, las fijas y, si la hay, la acción. */
  const recorrido: (OpcionBuscable | "accion")[] = [...filtradas, ...fijas, ...(accion ? ["accion" as const] : [])];
  const indiceActivo = Math.min(activa, Math.max(0, recorrido.length - 1));

  const visible = abierta && !deshabilitado && !elegida;
  /** ¿La lista tiene más de un grupo (varias zonales)? Con uno solo, sin encabezados. */
  const hayVariosGrupos =
    new Set(opciones.filter((o) => !o.soloElegida && !o.fija).map((o) => o.grupo ?? "")).size > 1;
  const cerrar = useCallback(() => setAbierta(false), []);
  const estilo = usePanelFlotante(visible, ancla, lista, cerrar, {
    anchoDelDisparador: true,
    // En una columna angosta los nombres se partían: la lista tiene al menos 340 px.
    anchoMinimo: ANCHO_MINIMO_LISTA,
    altoMaximo: ALTO_LISTA,
    seguir: true,
    medida: recorrido.length,
  });

  useEffect(() => {
    if (!elegida && enfocarAlVolver.current) {
      enfocarAlVolver.current = false;
      entrada.current?.focus();
    }
  }, [elegida]);

  const elegir = (opcion: OpcionBuscable) => {
    onCambio(opcion.clave);
    setBusqueda("");
    setActiva(0);
    setAbierta(false);
  };

  const usarAccion = () => {
    if (!accion) return;
    accion.onElegir(escrito);
    setBusqueda("");
    setAbierta(false);
  };

  const elegirActiva = () => {
    const destino = recorrido[indiceActivo];
    if (destino === "accion") usarAccion();
    else if (destino) elegir(destino);
  };

  const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
    switch (evento.key) {
      case "ArrowDown":
        evento.preventDefault();
        setAbierta(true);
        setActiva(Math.min(recorrido.length - 1, indiceActivo + 1));
        break;
      case "ArrowUp":
        evento.preventDefault();
        setAbierta(true);
        setActiva(Math.max(0, indiceActivo - 1));
        break;
      case "Enter":
        if (visible && recorrido.length > 0) {
          evento.preventDefault();
          elegirActiva();
        }
        break;
      case "Escape":
        if (visible) {
          evento.preventDefault();
          evento.stopPropagation();
          setAbierta(false);
        }
        break;
      default:
    }
  };

  if (elegida) {
    const completo = elegida.nota ? `${elegida.texto} · ${elegida.nota}` : elegida.texto;
    return (
      <div className="flex min-h-(--app-h-md) items-center">
        <span className="ds-chip ds-chip-unico" title={completo} data-elegida={elegida.clave}>
          <span>
            {elegida.texto}
            {elegida.nota && <span className="font-normal"> · {elegida.nota}</span>}
          </span>
          <button
            type="button"
            aria-label={`Quitar ${completo}`}
            disabled={deshabilitado}
            onClick={() => {
              enfocarAlVolver.current = true;
              onCambio("");
            }}
            className="ds-chip-quitar"
          >
            ✕
          </button>
        </span>
      </div>
    );
  }

  const idOpcion = (indice: number) => `${idLista}-${indice}`;

  /** Una opción de la lista; `indice` es su lugar en el recorrido de las flechas. */
  const filaDeOpcion = (opcion: OpcionBuscable, indice: number) => (
    <li key={opcion.clave} role="none">
      <button
        type="button"
        id={idOpcion(indice)}
        role="option"
        tabIndex={-1}
        // El nombre entero: el resaltado parte el texto en trozos.
        aria-label={opcion.texto}
        aria-selected={indice === indiceActivo}
        className={indice === indiceActivo ? "active" : undefined}
        onMouseDown={(evento) => {
          evento.preventDefault();
          elegir(opcion);
        }}
        onMouseEnter={() => setActiva(indice)}
      >
        <TextoResaltado partes={partesResaltadas(opcion.texto, opcion.fija ? "" : busqueda)} />
      </button>
    </li>
  );

  // Los grupos de lo que se ve, en orden; con más de uno en la lista, cada uno lleva su encabezado.
  const tramos = filtradas.reduce<{ grupo: string; inicio: number; opciones: OpcionBuscable[] }[]>(
    (lista, opcion, indice) => {
      const grupo = opcion.grupo ?? "";
      const ultimo = lista[lista.length - 1];
      if (ultimo && ultimo.grupo === grupo) ultimo.opciones.push(opcion);
      else lista.push({ grupo, inicio: indice, opciones: [opcion] });
      return lista;
    },
    [],
  );
  const conGrupos = hayVariosGrupos && tramos.length > 0;

  const listaFlotante = visible && (
    <ul
      id={idLista}
      ref={lista}
      role="listbox"
      aria-label={etiqueta}
      style={estilo}
      onMouseDown={(evento) => evento.preventDefault()}
      className="app-dropdown-surface menu flex-nowrap rounded-card border border-base-300 bg-base-100 p-2 text-sm text-base-content shadow-pop"
    >
      {filtradas.length === 0 && (
        <li className="p-2 text-center text-sm italic text-app-muted" data-sin-resultados>
          {escrito !== "" ? `Sin resultados para «${escrito}»` : textoVacio}
        </li>
      )}
      {conGrupos
        ? tramos.map((tramo) => (
            <li key={tramo.grupo} role="group" aria-labelledby={`${idLista}-g-${tramo.inicio}`}>
              <span id={`${idLista}-g-${tramo.inicio}`} className="ds-lista-grupo">
                {tramo.grupo}
              </span>
              <ul role="none" className="ms-0 flex flex-col ps-0 before:hidden">
                {tramo.opciones.map((opcion, posicion) => filaDeOpcion(opcion, tramo.inicio + posicion))}
              </ul>
            </li>
          ))
        : filtradas.map((opcion, indice) => filaDeOpcion(opcion, indice))}
      {fijas.map((opcion, posicion) => filaDeOpcion(opcion, filtradas.length + posicion))}
      {accion && (
        <li>
          <button
            type="button"
            id={idOpcion(recorrido.length - 1)}
            tabIndex={-1}
            className={`text-primary${indiceActivo === recorrido.length - 1 ? " active" : ""}`}
            data-accion-sin-resultados
            onMouseDown={(evento) => {
              evento.preventDefault();
              usarAccion();
            }}
            onMouseEnter={() => setActiva(recorrido.length - 1)}
          >
            {accion.texto(escrito)}
          </button>
        </li>
      )}
    </ul>
  );

  return (
    <div ref={ancla}>
      <input
        id={id}
        ref={entrada}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={visible}
        aria-controls={visible ? idLista : undefined}
        aria-autocomplete="list"
        aria-required={obligatorio || undefined}
        aria-invalid={invalido || undefined}
        aria-describedby={describe}
        aria-activedescendant={visible && recorrido.length > 0 ? idOpcion(indiceActivo) : undefined}
        className={`input w-full${invalido ? " input-error" : ""}`}
        placeholder={deshabilitado && marcadorDeshabilitado ? marcadorDeshabilitado : marcador}
        value={busqueda}
        disabled={deshabilitado}
        onChange={(evento) => {
          setBusqueda(evento.target.value);
          setActiva(0);
          setAbierta(true);
        }}
        onKeyDown={alTeclear}
        onFocus={() => setAbierta(true)}
        onBlur={() => setAbierta(false)}
      />
      {listaFlotante && createPortal(listaFlotante, document.body)}
    </div>
  );
};

export default SelectUnicoBuscable;
