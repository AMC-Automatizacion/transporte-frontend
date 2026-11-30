/**
 * App: Cuadro de Colores
 * Módulo: Transporte (DAF)
 * Feature: Flota y garajes
 * Archivo: FichasPatron.tsx
 * Responsabilidad: Pintar el patrón de rotación de un conductor como fichas de colores por letra.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-14
 *
 * La paleta es la de «Turnos del mes» (`paletaTurnos.util.ts`). Cada ficha lleva su LETRA y su
 * `title` con el nombre del turno, y el grupo entero se lee como la secuencia en palabras: el color
 * acompaña, no informa solo (regla 6). Sin patrón, «Sin patrón» en texto atenuado.
 *
 * DS de Ejecución (2026-11-26): `FichaTurno` es la ficha de una letra, compartida con los botones de
 * `ConstructorPatron`. Solo usa la escala (`h-5 w-5`, `rounded-field`, `text-xs`) y el color del turno
 * sale de las clases del tema que declara `paletaTurnos.util.ts`; sin estilos sueltos.
 */

import type { FC } from "react";

import { turnoDeLetra } from "../../utils/paletaTurnos.util.ts";
import { secuenciaPatron } from "../../utils/flota.util.ts";

/** La ficha de una letra del patrón, con el color de su turno. Decorativa: el texto lo dice otro. */
export const FichaTurno: FC<{ letra: string; conTitulo?: boolean }> = ({ letra, conTitulo = true }) => {
  const turno = turnoDeLetra(letra);
  return (
    <span
      aria-hidden="true"
      title={conTitulo ? (turno?.nombre ?? letra) : undefined}
      className={`flex h-5 w-5 items-center justify-center rounded-field font-mono text-xs font-semibold ${turno?.clase ?? "bg-base-200"}`}
    >
      {letra}
    </span>
  );
};

const FichasPatron: FC<{ patron: string | null | undefined }> = ({ patron }) => {
  const letras = (patron ?? "").trim().toUpperCase();
  if (!letras) return <span className="text-app-muted">Sin patrón</span>;

  return (
    <span
      role="img"
      aria-label={`Patrón: ${secuenciaPatron(letras)}`}
      className="inline-flex flex-wrap gap-0.5"
    >
      {[...letras].map((letra, indice) => (
        // El orden importa y las letras se repiten: la posición es la identidad.
        <FichaTurno key={`${letra}-${indice}`} letra={letra} />
      ))}
    </span>
  );
};

export default FichasPatron;
