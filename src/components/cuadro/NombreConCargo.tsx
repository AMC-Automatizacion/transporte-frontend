/**
 * App: Cuadro de Colores
 * Módulo: Cuadro
 * Feature: Personal de las tablas de operativos
 * Archivo: NombreConCargo.tsx
 * Responsabilidad: Pintar el nombre de una persona y, debajo, su cargo del Maestro (y su teléfono y
 *                  su turno cuando la tabla los pide), igual en Mis operativos, el Registro, la
 *                  Jornada del Día y la Matriz.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-10-27
 *
 * EL CARGO ES EL DEL MAESTRO, LEÍDO EN VIVO: el «Cargo (opcional)» de la ficha, tal como está
 * escrito. Línea secundaria de 12,5 px muted; sin cargo no hay segunda línea (ni «—»).
 *
 * ES UNA FUNCIÓN Y NO UN COMPONENTE, a propósito: sin nombre devuelve `null`, y así `CeldaAlerta`
 * sigue viendo la celda vacía (ALV-01, «No se publica»). Un `<NombreConCargo />` que pintara nada
 * seguiría siendo un hijo y apagaría la alerta.
 *
 * TABLAS COMPLETAS (2026-11-27, plan `PLAN-tablas-completas.md`, D2): sin recortes. El teléfono va
 * debajo de cada persona («TEL. 0989801469»), porque cada una tiene el suyo; y con turnos distintos
 * (RN-66), también su horario.
 */
import type { ReactNode } from "react";

import { CeldaNumero, CeldaPersona, LineaSecundaria } from "../ui/Celda.tsx";

/** El texto de quien no tiene teléfono en el Maestro (RN-34). */
export const TEXTO_SIN_TELEFONO = "Sin teléfono";

/** Lo que va bajo el nombre, además del cargo. */
type Extras = {
  /** El teléfono del Maestro, o «Sin teléfono». */
  telefono?: string | null;
  /** El turno propio de la persona, ya en 12 h. */
  horario?: string | null;
};

export const nombreConCargo = (
  nombre: string | null | undefined,
  cargo: string | null | undefined,
  { telefono, horario }: Extras = {},
): ReactNode => {
  if (!nombre) return null;
  const cargoVisible = cargo?.trim();
  return (
    <>
      <CeldaPersona nombre={nombre} cargo={cargoVisible} />
      {horario && (
        <LineaSecundaria>
          <CeldaNumero>{horario}</CeldaNumero>
        </LineaSecundaria>
      )}
      {telefono === TEXTO_SIN_TELEFONO ? (
        // Que falte el teléfono es un aviso (2026-12-01): se dice en palabras y en tono de aviso.
        <LineaSecundaria>
          <span className="font-semibold text-aviso-texto" data-sin-telefono>
            {TEXTO_SIN_TELEFONO}
          </span>
        </LineaSecundaria>
      ) : (
        telefono && (
          <LineaSecundaria rotulo="Tel.">
            <CeldaNumero>{telefono}</CeldaNumero>
          </LineaSecundaria>
        )
      )}
    </>
  );
};
