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

import Badge from "../ui/Badge.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type { ResumenDepartamento } from "../../interfaces/Jornada.ts";
import { distintivoDe, subtituloDeJornada } from "../../utils/aprobacion.util.ts";
import { LINEA_SIN_APROBADOR } from "./SelectorDepartamentoJornada.tsx";

type TarjetasJornadasDelDiaProps = {
  jornadas: ResumenDepartamento[];
  /** La del departamento que se mira, resaltada; `null` para la Dirección. */
  activo: RolDepartamental | null;
};

const TarjetasJornadasDelDia: FC<TarjetasJornadasDelDiaProps> = ({ jornadas, activo }) => (
  <ul aria-label="Jornadas del día" className="ds-tabs-tarjetas">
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
          // El mismo aspecto que las pestañas-tarjeta (2026-12-01): aquí no se elige, solo se lee.
          className="ds-tab-tarjeta cursor-default"
          data-elegida={elegida || undefined}
        >
          <span>{jornada.departamentoNombre}</span>
          <span className="flex flex-wrap items-center gap-2">
            {distintivo ? (
              <Badge variante={distintivo.variante}>
                {distintivo.simbolo} {distintivo.texto}
              </Badge>
            ) : (
              <Badge variante="warning">Sin aprobador</Badge>
            )}
            <span className="text-xs font-normal text-app-muted">
              {distintivo ? subtituloDeJornada(jornada) : LINEA_SIN_APROBADOR}
            </span>
          </span>
        </li>
      );
    })}
  </ul>
);

export default TarjetasJornadasDelDia;
