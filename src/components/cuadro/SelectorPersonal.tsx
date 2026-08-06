/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: SelectorPersonal.tsx
 * Responsabilidad: Elegir personal con búsqueda, y mostrar por qué alguien no puede.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * QUIEN NO ES ELEGIBLE **SE MUESTRA**, DESHABILITADO Y CON SU MOTIVO.
 *
 * Es la decisión de interfaz más importante de esta pantalla. El servidor devuelve a cada
 * persona con su veredicto y su motivo —«BENAVIDES FERNANDO salió en patrulla ayer»—, y
 * esconder a los no elegibles convertiría una regla explicada en una desaparición
 * inexplicable.
 *
 * Quien arma el cuadro necesita saber **por qué** no puede contar con alguien; si no lo
 * sabe, llama por teléfono, que es el canal que este sistema existe para reemplazar.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EL TELÉFONO NO SE DIGITA (RN-34): viene del maestro y se muestra en el distintivo de
 * cada persona ya agregada.
 */

import { useMemo, useState, type FC } from "react";

import type { PersonaElegible } from "../../interfaces/Personal.ts";

/** Persona ya agregada al operativo en construcción. */
export type PersonaAgregada = {
  funcionarioId: number;
  nombre: string;
  telefono: string | null;
};

type SelectorPersonalProps = {
  candidatos: PersonaElegible[];
  cargando: boolean;
  agregadas: PersonaAgregada[];
  onAgregar: (persona: PersonaElegible) => void;
  onRetirar: (funcionarioId: number) => void;
  deshabilitado: boolean;
  /** Aviso del servidor tras un `409`. Se muestra tal cual. */
  avisoRechazo: string | null;
};

const SelectorPersonal: FC<SelectorPersonalProps> = ({
  candidatos,
  cargando,
  agregadas,
  onAgregar,
  onRetirar,
  deshabilitado,
  avisoRechazo,
}) => {
  const [busqueda, setBusqueda] = useState("");

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const yaAgregadas = new Set(agregadas.map((persona) => persona.funcionarioId));

    return candidatos
      .filter((persona) => !yaAgregadas.has(persona.funcionarioId))
      .filter((persona) => persona.nombre.toLowerCase().includes(texto));
  }, [busqueda, candidatos, agregadas]);

  return (
    <div className="flex flex-col gap-2">
      <label
        className="label"
        htmlFor="busquedaPersonal"
      >
        <span className="label-text font-medium">Personal asignado</span>
      </label>

      {agregadas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {agregadas.map((persona) => (
            <span
              key={persona.funcionarioId}
              className="badge badge-primary gap-2"
            >
              {persona.nombre}
              {persona.telefono && (
                <span className="opacity-80">{persona.telefono}</span>
              )}
              <button
                type="button"
                aria-label={`Retirar a ${persona.nombre}`}
                disabled={deshabilitado}
                onClick={() => onRetirar(persona.funcionarioId)}
                className="btn btn-ghost btn-xs"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Caso 7 del plan: el motivo del servidor se muestra tal cual, y lo capturado en
          el resto del formulario **no se pierde**. */}
      {avisoRechazo && (
        <div
          className="alert alert-error"
          role="alert"
        >
          <span>{avisoRechazo}</span>
        </div>
      )}

      <input
        id="busquedaPersonal"
        type="search"
        className="input input-bordered w-full"
        placeholder="Buscar por apellido…"
        value={busqueda}
        disabled={deshabilitado}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      <div className="max-h-48 overflow-y-auto rounded-box border border-base-300">
        {cargando && (
          <p className="px-3 py-2 text-sm text-gray-500">
            Consultando personal disponible…
          </p>
        )}

        {!cargando && visibles.length === 0 && (
          <p className="px-3 py-2 text-sm text-gray-500">
            No hay personal que coincida con la búsqueda.
          </p>
        )}

        {!cargando &&
          visibles.map((persona) => (
            <button
              key={persona.funcionarioId}
              type="button"
              disabled={deshabilitado || !persona.elegible}
              title={persona.motivo}
              onClick={() => onAgregar(persona)}
              className={[
                "flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left",
                persona.elegible ? "hover:bg-base-200" : "opacity-60",
              ].join(" ")}
            >
              <span className="text-sm font-medium">{persona.nombre}</span>
              <span className="text-xs text-gray-500">{persona.area}</span>
              {/* El motivo va como texto, no como color: quien no distingue el
                  atenuado tiene que poder leer por qué no está disponible. */}
              {!persona.elegible && persona.motivo && (
                <span className="text-xs text-error">{persona.motivo}</span>
              )}
            </button>
          ))}
      </div>
    </div>
  );
};

export default SelectorPersonal;
