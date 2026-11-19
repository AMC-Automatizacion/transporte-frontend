/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Aprobación de la Jornada del Día · entrega unificada
 * Archivo: TarjetasJornadasDelDia.tsx
 * Responsabilidad: Las tarjetas «Jornada de» de los tres departamentos que llenan, de solo lectura:
 *   su insignia de estado y una línea («En revisión con X», «Reabierta por X», «No pasa por
 *   aprobación»…).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-19
 *
 * Plan `PLAN-aprobacion-jornada-unificada.md` §3 y prototipo «flujo completo»: las ve quien llena
 * un solo departamento (la suya resaltada) y la Dirección, que hasta hoy no tenía ninguna. Con dos o
 * más departamentos la pantalla sigue con las pestañas de `SelectorDepartamentoJornada`, que son
 * botones; estas no eligen nada. Salen de `jornada.jornadasDelDia`: sin ella (servidor anterior) no
 * se pintan.
 */

import type { FC } from "react";

import Insignia from "../common/Insignia.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type { ResumenDepartamento } from "../../interfaces/Jornada.ts";
import { distintivoDe, subtituloDeJornada } from "../../utils/aprobacion.util.ts";

type TarjetasJornadasDelDiaProps = {
  jornadas: ResumenDepartamento[];
  /** La del departamento que se mira, resaltada; `null` para la Dirección. */
  activo: RolDepartamental | null;
};

const TarjetasJornadasDelDia: FC<TarjetasJornadasDelDiaProps> = ({ jornadas, activo }) => (
  <ul aria-label="Jornadas del día" className="flex flex-wrap gap-3">
    {jornadas.map((jornada) => {
      const distintivo =
        jornada.conAprobador && jornada.estado
          ? distintivoDe(jornada.estado, jornada.situacion)
          : null;
      const elegida = jornada.departamento === activo;
      return (
        <li
          key={jornada.departamento}
          data-jornada-del-dia={jornada.departamento}
          aria-current={elegida || undefined}
          className={`flex min-w-[15rem] flex-1 flex-col gap-1 rounded-card border bg-base-100 px-4 py-2.5 shadow-sm ${
            elegida ? "border-primary ring-2 ring-primary" : "border-base-300"
          }`}
        >
          <span className="text-11 font-semibold uppercase tracking-[0.12em] text-app-label">
            Jornada de
          </span>
          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-app-strong">
            {jornada.departamentoNombre}
            {distintivo ? (
              <Insignia variante={distintivo.variante}>
                {distintivo.simbolo} {distintivo.texto}
              </Insignia>
            ) : (
              <Insignia variante="neutro">Sin Aprobador</Insignia>
            )}
          </span>
          <span className="text-xs text-app-muted">{subtituloDeJornada(jornada)}</span>
        </li>
      );
    })}
  </ul>
);

export default TarjetasJornadasDelDia;
