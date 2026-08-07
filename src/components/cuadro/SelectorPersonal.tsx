/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo
 * Archivo: SelectorPersonal.tsx
 * Responsabilidad: Elegir personal de la lista que el servidor ya filtró.
 * Desarrollador: Steven Matute
 * Fecha: 2026-08-06
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA LISTA LLEGA FILTRADA, Y EL MOTIVO SE CONOCE AL ASIGNAR.
 *
 * **Corregido el 2026-08-07.** Este componente mostraba a cada persona con su veredicto
 * —«BENAVIDES FERNANDO salió en patrulla ayer»— y deshabilitaba a los no elegibles. Se
 * construyó sobre un contrato que no existe: `GET /personal/elegible` **no devuelve
 * veredictos**, devuelve solo a quien puede salir, ya descartados los ausentes y los que
 * incumplen las reglas de descanso.
 *
 * El resultado era peor que no tener la función: `persona.nombre` llegaba `undefined` y
 * la pantalla se rompía al escribir en la búsqueda.
 *
 * Ahora se ofrece lo que el servidor ofrece, y el motivo aparece **al intentar asignar**,
 * en el `409` que llega a `avisoRechazo`. Es el caso 7 del plan: «agregar persona no
 * elegible → aviso con nombre y motivo, y lo capturado se conserva».
 *
 * **Queda una pérdida real, registrada como PV-37:** quien no puede salir **desaparece de
 * la lista** en lugar de aparecer con su explicación, y una persona que desaparece sin
 * decir por qué es lo que obliga a llamar por teléfono. Resolverlo exige que el endpoint
 * devuelva el veredicto, que es trabajo de backend.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * EL TELÉFONO NO SE DIGITA (RN-34): viene del maestro y se muestra en el distintivo de
 * cada persona ya agregada.
 */

import { useMemo, useState, type FC } from "react";

import {
  nombreDePersona,
  type PersonaElegible,
} from "../../interfaces/Personal.ts";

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
      .filter((persona) => !yaAgregadas.has(persona.id))
      .filter((persona) =>
        nombreDePersona(persona).toLowerCase().includes(texto),
      );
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
              key={persona.id}
              type="button"
              disabled={deshabilitado}
              onClick={() => onAgregar(persona)}
              className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-base-200"
            >
              <span className="text-sm font-medium">
                {nombreDePersona(persona)}
              </span>
              <span className="text-xs text-gray-500">
                {persona.area}
                {persona.cargo ? ` · ${persona.cargo}` : ""}
              </span>
            </button>
          ))}
      </div>
    </div>
  );
};

export default SelectorPersonal;
