/**
 * App: Cuadro de Colores
 * Módulo: Cuadro
 * Feature: Transporte requerido
 * Archivo: SelectorTipoTransporte.tsx
 * Responsabilidad: Elegir el tipo de transporte que se pide a la DAF, con la explicación de cada opción.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-07
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UN COMBO PROPIO, NO UN `<select>`, PORQUE CADA OPCIÓN TIENE QUE EXPLICARSE (2026-10-07).
 *
 * Un `<select>` nativo no puede mostrar la explicación de la opción que se recorre con el ratón o con
 * ↑/↓, y quien registra no sabía qué distinguía «Solo dejar» de «Dejar y retirar» (hoy «Solo traslado»).
 * Desde el 2026-11-26 la lista es el `ui/Combobox` del DS (patrón ARIA de lista desplegable, con la
 * explicación de la opción activa al lado); aquí solo quedan la etiqueta, la ayuda y la línea fija.
 *
 * Tres ayudas, todas con los MISMOS textos (`tipoTransporte.util.ts`):
 *   a) la de la opción activa del combo (ratón y teclado), que pinta `ui/Combobox`;
 *   b) «ⓘ» junto a la etiqueta: un `ui/Popover` con las seis opciones y la actual resaltada, que se
 *      abre con ratón, teclado o toque y se cierra con Esc o tocando fuera;
 *   c) una línea fija bajo el combo con la explicación de lo elegido (las que no piden vehículo, en neutro).
 *
 * MAQUETACIÓN (2026-10-07, segunda vuelta). Tres filas: (1) etiqueta + ⓘ + «· sugerido…», que envuelve;
 * (2) el combo —NO se encoge, con un ancho mínimo, `min-w-56`— y, al lado, lo que llegue en `junto` (la
 * casilla del macrooperativo), con `flex-wrap`; (3) la línea de ayuda a todo el ancho. La lista tiene un
 * ancho mínimo PROPIO (`ANCHO_MINIMO_LISTA`) y la explicación, uno máximo (`ANCHO_MAXIMO_EXPLICACION`).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useId, useRef, useState, type FC, type ReactNode } from "react";

import type { TipoTransporte } from "../../interfaces/Operativo.ts";
import {
  OPCIONES_TRANSPORTE,
  opcionTransporte,
  textoSugerencia,
} from "../../utils/tipoTransporte.util.ts";
import Button from "../ui/Button.tsx";
import Combobox, { type OpcionCombobox } from "../ui/Combobox.tsx";
import Popover from "../ui/Popover.tsx";

type SelectorTipoTransporteProps = {
  valor: TipoTransporte;
  onCambiar: (valor: TipoTransporte) => void;
  /** Lo que propone el formulario (solo en el alta). Sin él no se pinta la sugerencia. */
  sugerido?: TipoTransporte;
  deshabilitado?: boolean;
  /** Lo que va al lado del combo, en su misma fila (la casilla del macrooperativo). */
  junto?: ReactNode;
  /**
   * Tipos que no se pueden elegir y por qué (2026-11-24, registro configurable): los que el
   * formulario no permite y, de noche con conductor obligatorio, los que no llevan conductor. Se
   * ven apagados con su motivo; el servidor rechaza los no permitidos con 400.
   */
  noPermitidos?: ReadonlyMap<TipoTransporte, string>;
  /** Texto propio bajo el combo (el registro horizontal); sin él, la descripción del tipo. */
  explicacion?: string;
  /** Solo «Transporte requerido *», sin «sugerido…» ni el ⓘ (registro horizontal: lo dice el chip). */
  etiquetaSimple?: boolean;
};

/** Ancho mínimo de la lista: no hereda el del combo y cada opción cabe en una línea. */
export const ANCHO_MINIMO_LISTA = 260;
/** Ancho máximo de la explicación que se abre al lado de la lista. */
export const ANCHO_MAXIMO_EXPLICACION = 320;

const SelectorTipoTransporte: FC<SelectorTipoTransporteProps> = ({
  valor,
  onCambiar,
  sugerido,
  deshabilitado = false,
  junto,
  noPermitidos,
  explicacion,
  etiquetaSimple = false,
}) => {
  const base = useId();
  const idEtiqueta = `${base}-etiqueta`;
  const idLinea = `${base}-explicacion`;
  const idAyuda = `${base}-ayuda`;

  const elegida = opcionTransporte(valor);
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const botonAyudaRef = useRef<HTMLButtonElement>(null);

  const cerrarAyuda = useCallback(() => {
    setAyudaAbierta(false);
    botonAyudaRef.current?.focus();
  }, []);

  // La opción que propone el formulario se marca en el combo y en la lista (2026-10-16).
  const opciones: OpcionCombobox<TipoTransporte>[] = OPCIONES_TRANSPORTE.map((opcion) => ({
    valor: opcion.valor,
    nombre: opcion.nombre,
    descripcion: opcion.descripcion,
    marca: opcion.valor === sugerido ? "(sugerido)" : undefined,
    motivoApagada: noPermitidos?.get(opcion.valor),
  }));

  const sugerencia = etiquetaSimple ? null : textoSugerencia(valor, sugerido);
  // Propios medios y vehículo de otra institución (2026-10-23): no piden vehículo, en neutro.
  const sinVehiculoDaf =
    elegida.valor === "PROPIOS_MEDIOS" || elegida.valor === "OTRA_INSTITUCION";

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-1 pb-1.5">
        <span id={idEtiqueta} className="ds-field-label min-w-0">
          Transporte requerido<span className="ds-field-obligatorio"> *</span>
          {sugerencia && (
            <span className="ml-1 text-xs font-normal text-app-muted">{sugerencia}</span>
          )}
        </span>
        {!etiquetaSimple && (
          <Button
            ref={botonAyudaRef}
            variante="ghost"
            tamano="sm"
            icono="informacion"
            aria-label="Qué significa cada opción de transporte"
            aria-haspopup="dialog"
            aria-expanded={ayudaAbierta}
            aria-controls={ayudaAbierta ? idAyuda : undefined}
            onClick={() => setAyudaAbierta((v) => !v)}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Ancho mínimo: muestra entero el nombre más largo («Solo traslado»). */}
        <Combobox<TipoTransporte>
          opciones={opciones}
          valor={elegida.valor}
          onCambiar={onCambiar}
          idEtiqueta={idEtiqueta}
          idDescripcion={idLinea}
          obligatorio
          deshabilitado={deshabilitado}
          anchoMinimoLista={ANCHO_MINIMO_LISTA}
          anchoMaximoExplicacion={ANCHO_MAXIMO_EXPLICACION}
          className="min-w-56 shrink-0"
        />
        {junto}
      </div>

      {/* (c) La explicación de lo elegido, siempre visible. Sin vehículo de la DAF, en neutro. */}
      <p
        id={idLinea}
        className={`mt-1 text-xs ${sinVehiculoDaf ? "text-app-muted" : "text-base-content"}`}
      >
        {explicacion ?? elegida.descripcion}
      </p>

      <Popover
        ancla={botonAyudaRef}
        abierto={ayudaAbierta}
        onCerrar={cerrarAyuda}
        titulo="Opciones de transporte"
      >
        <div id={idAyuda}>
          <ul className="flex flex-col gap-2 text-sm">
            {OPCIONES_TRANSPORTE.map((opcion) => {
              const actual = opcion.valor === elegida.valor;
              return (
                <li
                  key={opcion.valor}
                  aria-current={actual ? "true" : undefined}
                  className={`rounded-field px-2 py-1 ${actual ? "bg-primary/10" : ""}`}
                >
                  <span className="font-semibold">{opcion.nombre}</span>
                  {actual && <span className="ml-1 text-xs">· opción actual</span>}
                  <span className="block text-xs text-app-muted">{opcion.descripcion}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </Popover>
    </div>
  );
};

export default SelectorTipoTransporte;
