/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: SelectorFormulario.tsx
 * Responsabilidad: Ofrecer los formularios del rol, con la barra de su color.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * OFRECE **SOLO LOS FORMULARIOS DEL ROL**, y no porque aquí se filtren: la lista llega ya
 * filtrada de `GET /formularios/permitidos` (PER-01). Este componente no descarta
 * ninguno; si lo hiciera, quitar una línea bastaría para ofrecer los ajenos.
 *
 * DISTINGUE DUEÑO DE COMPARTIDO. En el formulario 6 el DMIT participa con cupo de
 * personal pero **no registra operativos** (PER-06): esos aparecen deshabilitados con la
 * explicación, en lugar de desaparecer. Un formulario que no está en la lista hace pensar
 * que el sistema se equivocó; uno deshabilitado con motivo, no.
 *
 * EL COLOR VIENE DEL SERVIDOR (regla 3 de CLAUDE.md). Se aplica como estilo en línea
 * porque es un dato, no una clase: no existe —ni debe existir— una clase por formulario.
 */

import type { FC } from "react";

import type { Formulario } from "../../interfaces/Formulario.ts";

type SelectorFormularioProps = {
  formularios: Formulario[];
  seleccionado: string | null;
  onSeleccionar: (codigo: string) => void;
  deshabilitado?: boolean;
};

const SelectorFormulario: FC<SelectorFormularioProps> = ({
  formularios,
  seleccionado,
  onSeleccionar,
  deshabilitado = false,
}) => {
  if (formularios.length === 0) {
    return (
      <div className="alert alert-info">
        <span>Su perfil no tiene formularios asignados en el cuadro.</span>
      </div>
    );
  }

  return (
    <div
      className="flex flex-wrap gap-2"
      role="group"
      aria-label="Formularios disponibles"
    >
      {formularios.map((formulario) => {
        // `ESCRITURA` es el valor que envía el servidor cuando el rol es dueño del
        // formulario. `COMPARTIDO` aporta personal y no registra; `LECTURA` solo mira.
        const puedeRegistrar = formulario.acceso === "ESCRITURA";
        const activo = formulario.codigo === seleccionado;
        const bloqueado = deshabilitado || !puedeRegistrar;

        return (
          <button
            key={formulario.codigo}
            type="button"
            disabled={bloqueado}
            aria-pressed={activo}
            title={
              puedeRegistrar
                ? formulario.nombre
                : `Su departamento participa en ${formulario.nombre} con cupo de personal, pero no registra sus operativos.`
            }
            onClick={() => onSeleccionar(formulario.codigo)}
            className={[
              "btn btn-sm justify-start gap-2 normal-case",
              activo ? "btn-primary" : "btn-outline",
              bloqueado ? "opacity-40" : "",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className="inline-block h-4 w-1.5 rounded"
              style={{ backgroundColor: formulario.colorFondo }}
            />
            <span>
              {formulario.numero}. {formulario.nombre}
            </span>
            {!puedeRegistrar && (
              <span className="badge badge-ghost badge-sm">Solo personal</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default SelectorFormulario;
