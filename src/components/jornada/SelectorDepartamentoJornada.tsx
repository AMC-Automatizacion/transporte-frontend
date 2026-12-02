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
import Tabs from "../ui/Tabs.tsx";
import type { RolDepartamental } from "../../config/env.ts";
import type { DepartamentoElegible } from "../../interfaces/Jornada.ts";
import { distintivoDe, lineaDePestana } from "../../utils/aprobacion.util.ts";

type SelectorDepartamentoJornadaProps = {
  departamentos: DepartamentoElegible[];
  activo: RolDepartamental | null;
  onElegir: (departamento: RolDepartamental) => void;
};

/** La línea de una pestaña sin Aprobador (2026-12-01): lo dice el aviso único de la página. */
export const LINEA_SIN_APROBADOR = "No pasa por aprobación";

const SelectorDepartamentoJornada: FC<SelectorDepartamentoJornadaProps> = ({
  departamentos,
  activo,
  onElegir,
}) => {
  if (departamentos.length === 0) return null;
  // Sin un departamento elegido todavía, la primera pestaña es la que recibe el foco.
  const elegido = activo ?? departamentos[0].departamento;

  return (
    <div className="flex flex-col gap-2">
      {/*
        PESTAÑAS-TARJETA (2026-12-01, plan `PLAN-jornada-dia-franja.md`): nombre, distintivo y una
        línea. Sin Aprobador, «Sin aprobador» en aviso y «No pasa por aprobación»; el enlace para
        asignarlo va en el aviso único de la página, no repetido bajo cada pestaña.
      */}
      <Tabs<RolDepartamental>
        etiqueta="Jornada de"
        tarjetas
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
                  <Badge variante="warning">Sin aprobador</Badge>
                )}
                <span className="text-xs font-normal text-app-muted">
                  {distintivo ? lineaDePestana(opcion) : LINEA_SIN_APROBADOR}
                </span>
              </>
            ),
          };
        })}
      />
    </div>
  );
};

export default SelectorDepartamentoJornada;
