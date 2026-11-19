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
 */

import type { FC } from "react";

import BotonEnlace from "../common/BotonEnlace.tsx";
import Insignia from "../common/Insignia.tsx";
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
  const sinAprobador = departamentos.filter((opcion) => !opcion.estado);

  return (
    <div className="flex flex-col gap-2">
      <div role="tablist" aria-label="Jornada de" className="flex flex-wrap gap-3">
        {departamentos.map((opcion) => {
          const elegido = opcion.departamento === activo;
          const distintivo = opcion.estado ? distintivoDe(opcion.estado, opcion.situacion) : null;
          return (
            <button
              key={opcion.departamento}
              type="button"
              role="tab"
              aria-selected={elegido}
              data-departamento={opcion.departamento}
              onClick={() => {
                if (!elegido) onElegir(opcion.departamento);
              }}
              className={`flex min-w-[16rem] flex-1 flex-col gap-1 rounded-card border bg-base-100 px-4 py-3 text-left shadow-sm ${
                elegido ? "border-primary ring-2 ring-primary" : "border-base-300"
              }`}
            >
              <span className="text-11 font-semibold uppercase tracking-[0.12em] text-app-label">
                Jornada de
              </span>
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-app-strong">
                {opcion.nombre}
                {distintivo ? (
                  <Insignia variante={distintivo.variante}>
                    {distintivo.simbolo} {distintivo.texto}
                  </Insignia>
                ) : (
                  <Insignia variante="neutro">Sin Aprobador</Insignia>
                )}
              </span>
              <span className="text-xs text-app-muted">{lineaDePestana(opcion)}</span>
            </button>
          );
        })}
      </div>
      {enlaceAsignarAprobador &&
        sinAprobador.map((opcion) => (
          <p
            key={opcion.departamento}
            className="flex flex-wrap items-center gap-2 text-xs text-app-muted"
          >
            {opcion.nombre} no tiene Aprobador: su jornada no pasa por aprobación.
            <BotonEnlace
              to={enlaceAsignarAprobador}
              variante="enlace"
              tamano="sm"
              title={`Asignar el rol de Aprobador de ${opcion.nombre} en Cuentas del cuadro`}
            >
              Asignar Aprobador
            </BotonEnlace>
          </p>
        ))}
    </div>
  );
};

export default SelectorDepartamentoJornada;
