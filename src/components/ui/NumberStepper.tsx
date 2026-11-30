/**
 * App: Transporte
 * Módulo: Compartido
 * Feature: Design System de Ejecución
 * Archivo: NumberStepper.tsx
 * Responsabilidad: El contador «− [n] +» con teclado, escritura libre y acotado al rango.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * Sección 10 del DS: 2.5rem de alto, botones de 2.5rem en azul tenue, valor de 3rem en 700. API de
 * `ContadorNumero`, que reemplaza: «Restar» y «Sumar» se apagan en los límites; ↑ y ↓ suman y
 * restan; lo escrito se acota al salir del campo (lo que no es número vuelve al mínimo).
 *
 * `etiquetaRestar` / `etiquetaSumar` (2026-11-26, selector de personal): nombres accesibles propios
 * de los botones («Un operativo menos para X»); sin ellos siguen «Restar» y «Sumar».
 * `soloBotones`: la cifra no se escribe, solo se lee (un `<output>` con el nombre del campo); se
 * cambia únicamente con los dos botones, como pidió el negocio para la cantidad por persona.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC, type KeyboardEvent } from "react";

export type NumberStepperProps = {
  id: string;
  /** Nombre accesible del campo («Cantidad de la zona 1»). */
  etiqueta: string;
  valor: number;
  onCambio: (valor: number) => void;
  minimo?: number;
  maximo: number;
  deshabilitado?: boolean;
  /** Nombre accesible del botón «−». Por omisión, «Restar». */
  etiquetaRestar?: string;
  /** Nombre accesible del botón «+». Por omisión, «Sumar». */
  etiquetaSumar?: string;
  /** La cifra solo se lee: no hay campo para escribirla. */
  soloBotones?: boolean;
};

/** Entero dentro del rango; lo que no es un número vuelve al mínimo. */
const acotarAlRango = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Math.trunc(valor) || minimo));

const NumberStepper: FC<NumberStepperProps> = ({
  id,
  etiqueta,
  valor,
  onCambio,
  minimo = 1,
  maximo,
  deshabilitado = false,
  etiquetaRestar = "Restar",
  etiquetaSumar = "Sumar",
  soloBotones = false,
}) => {
  /** Lo que se está escribiendo; `null` cuando el campo muestra el valor. */
  const [texto, setTexto] = useState<string | null>(null);
  const fijar = (nuevo: number) => onCambio(acotarAlRango(nuevo, minimo, maximo));
  const confirmar = () => {
    if (texto === null) return;
    fijar(Number(texto));
    setTexto(null);
  };
  const alTeclear = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key !== "ArrowUp" && evento.key !== "ArrowDown") return;
    evento.preventDefault();
    const base = texto === null ? valor : acotarAlRango(Number(texto), minimo, maximo);
    setTexto(null);
    fijar(base + (evento.key === "ArrowUp" ? 1 : -1));
  };

  return (
    <div className="ds-stepper" data-contador>
      <button
        type="button"
        className="ds-stepper-boton"
        aria-label={etiquetaRestar}
        disabled={deshabilitado || valor <= minimo}
        onClick={() => fijar(valor - 1)}
      >
        −
      </button>
      {soloBotones ? (
        <output id={id} aria-label={etiqueta} className="ds-stepper-valor">
          {valor}
        </output>
      ) : (
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={minimo}
          max={maximo}
          aria-label={etiqueta}
          className="ds-stepper-valor"
          value={texto ?? String(valor)}
          disabled={deshabilitado}
          onChange={(evento) => setTexto(evento.target.value)}
          onBlur={confirmar}
          onKeyDown={alTeclear}
        />
      )}
      <button
        type="button"
        className="ds-stepper-boton"
        aria-label={etiquetaSumar}
        disabled={deshabilitado || valor >= maximo}
        onClick={() => fijar(valor + 1)}
      >
        +
      </button>
    </div>
  );
};

export default NumberStepper;
