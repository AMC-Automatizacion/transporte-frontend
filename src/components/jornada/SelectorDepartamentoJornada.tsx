/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Jornada del Día · usuario multirol
 * Archivo: SelectorDepartamentoJornada.tsx
 * Responsabilidad: Las pestañas «Jornada de»: un departamento por pestaña, con el estado de su
 *   jornada y a quién se envía. Reemplaza al combo del 2026-11-13.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-18
 *
 * Prototipo «Jornada del Día — usuario multirol». Con el combo, ldelaguerra envió la jornada de
 * Operativos creyendo que enviaba la de Instrucción: la pestaña dice el departamento, su estado y
 * su Aprobador antes de pulsar nada. La elige la página (`?dpto=`); aquí solo se pinta y se avisa.
 *
 * «ASIGNAR APROBADOR» VA FUERA DEL `tablist` (2026-11-18): dentro de una pestaña sería un enlace
 * dentro de un botón, y en el `tablist` solo caben pestañas. Va en una línea debajo, una por cada
 * departamento sin Aprobador, y solo para quien administra Cuentas del cuadro.
 *
 * DESIGN SYSTEM (2026-11-26): las pestañas son `ui/Tabs` con su `detalle` (el distintivo de estado y
 * la línea de cada departamento), en lugar del `tablist` hecho a mano.
 */

import type { FC } from "react";

import Badge from "../ui/Badge.tsx";
import ButtonLink from "../ui/ButtonLink.tsx";
import Tabs from "../ui/Tabs.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type { DepartamentoElegible } from "../../interfaces/Jornada.ts";
import { distintivoDe, lineaDePestana } from "../../utils/aprobacion.util.ts";

type SelectorDepartamentoJornadaProps = {
  departamentos: DepartamentoElegible[];
  activo: RolDepartamental | null;
  onElegir: (departamento: RolDepartamental) => void;
  /**
   * A dónde se asigna un Aprobador: solo para quien administra Cuentas del cuadro
   * (`usuarios:administrar`). Sin él, la pestaña sin Aprobador solo lo dice.
   */
  enlaceAsignarAprobador?: string | null;
};

const SelectorDepartamentoJornada: FC<SelectorDepartamentoJornadaProps> = ({
  departamentos,
  activo,
  onElegir,
  enlaceAsignarAprobador,
}) => {
  if (departamentos.length === 0) return null;
  const sinAprobador = departamentos.filter((opcion) => !opcion.estado);
  // Sin un departamento elegido todavía, la primera pestaña es la que recibe el foco.
  const elegido = activo ?? departamentos[0].departamento;

  return (
    <div className="flex flex-col gap-2">
      <Tabs<RolDepartamental>
        etiqueta="Jornada de"
        activa={elegido}
        onElegir={(departamento) => {
          if (departamento !== activo) onElegir(departamento);
        }}
        pestanas={departamentos.map((opcion) => {
          const distintivo = opcion.estado ? distintivoDe(opcion.estado, opcion.situacion) : null;
          return {
            id: opcion.departamento,
            titulo: opcion.nombre,
            detalle: (
              <>
                {distintivo ? (
                  <Badge variante={distintivo.variante}>
                    {distintivo.simbolo} {distintivo.texto}
                  </Badge>
                ) : (
                  <Badge variante="ghost">Sin Aprobador</Badge>
                )}
                <span className="text-xs font-normal text-app-muted">{lineaDePestana(opcion)}</span>
              </>
            ),
          };
        })}
      />
      {enlaceAsignarAprobador &&
        sinAprobador.map((opcion) => (
          <p
            key={opcion.departamento}
            className="flex flex-wrap items-center gap-2 text-xs text-app-muted"
          >
            {opcion.nombre} no tiene Aprobador: su jornada no pasa por aprobación.
            <ButtonLink
              to={enlaceAsignarAprobador}
              variante="ghost"
              tamano="sm"
              title={`Asignar el rol de Aprobador de ${opcion.nombre} en Cuentas del cuadro`}
            >
              Asignar Aprobador
            </ButtonLink>
          </p>
        ))}
    </div>
  );
};

export default SelectorDepartamentoJornada;
