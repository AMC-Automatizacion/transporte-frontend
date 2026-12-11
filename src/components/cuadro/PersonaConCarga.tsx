/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Carga del personal
 * Archivo: PersonaConCarga.tsx
 * Responsabilidad: El cuerpo de la tarjeta de una persona elegible: su anillo de carga a la
 *   izquierda, el nombre y, debajo, cargo · nivel en color · «N op. esta semana», y las etiquetas
 *   extra («Ocupado…», «Sugerido»).
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-27
 *
 * Plan `PLAN-carga-circular.md`. La comparten las tarjetas del Registro de operativo (`PasoPersonal`)
 * y las de Editar operativo, adicional, patrulla y Jornada del Día (`SelectorPersonal`); cada pantalla
 * conserva su botón y sus reglas para habilitarlo. El nivel es el de `utils/cargaPersonal.util.ts`
 * (el índice contra la cuota de su puesto, que ya calcula el servidor). Sin índice calculado, ni
 * anillo ni nivel: solo el nombre, el cargo y los operativos.
 */

import type { FC, ReactNode } from "react";

import Iconos from "../common/Iconos.tsx";
import Badge from "../ui/Badge.tsx";
import CargaRing from "../ui/CargaRing.tsx";
import { nombreDePersona, type PersonaElegible } from "../../interfaces/Personal.ts";
import {
  CLASE_TEXTO_CARGA,
  nivelDeCarga,
  operativosEstaSemana,
  TEXTO_NIVEL_CARGA,
} from "../../utils/cargaPersonal.util.ts";

type PersonaConCargaProps = {
  persona: PersonaElegible;
  /** Lo que va antes del nivel en la segunda línea (el cargo, o la unidad · el cargo). */
  cargo?: string | null;
  /** Etiquetas extra bajo la segunda línea: «Ocupado 8:00 AM – 4:00 PM», «Sugerido». */
  extras?: ReactNode;
};

const PersonaConCarga: FC<PersonaConCargaProps> = ({ persona, cargo, extras }) => {
  const nombre = nombreDePersona(persona);
  const indice = persona.indiceCarga;
  const nivel = nivelDeCarga(persona);
  const operativos = operativosEstaSemana(persona.operativosAsignados);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5" data-persona-carga={indice === undefined ? undefined : nivel}>
      {indice !== undefined && <CargaRing indice={indice} nivel={nivel} cuota={persona.cuotaJusta} />}
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-app-strong" title={nombre}>
          {nombre}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-app-muted">
          {cargo && <span>{cargo}</span>}
          {indice !== undefined && (
            <>
              {cargo && <span aria-hidden="true">·</span>}
              <b className={CLASE_TEXTO_CARGA[nivel]} data-nivel-carga={nivel}>
                {TEXTO_NIVEL_CARGA[nivel]}
              </b>
            </>
          )}
          {operativos && (
            <Badge variante="ghost" className="gap-1" data-operativos-semana="">
              <Iconos nombre="ausencias" />
              {operativos}
            </Badge>
          )}
        </p>
        {extras && <div className="mt-1 flex flex-wrap items-center gap-1">{extras}</div>}
      </div>
    </div>
  );
};

export default PersonaConCarga;
