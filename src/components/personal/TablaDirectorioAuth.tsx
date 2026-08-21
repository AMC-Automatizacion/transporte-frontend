/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Personal y disponibilidad
 * Archivo: TablaDirectorioAuth.tsx
 * Responsabilidad: Mostrar el personal de la institución y quién falta por fichar.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-08-21
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LA COLUMNA QUE IMPORTA ES «FICHA», Y TODO LO DEMÁS ES CONTEXTO PARA DECIDIRLA.
 *
 * Esta tabla no administra nada: muestra lo que Auth central sabe de cada persona para que
 * el administrador decida a quién dar de alta en el maestro. Sin ficha, esa persona **no
 * puede ser convocada a un operativo**, y eso no produce ningún error hasta el día en que
 * alguien la busca en el selector de P-01 y no está.
 *
 * Por eso la ausencia se escribe **con palabras** —«Sin ficha: no puede ser convocado»— y
 * no con un color ni un guion. Regla 6 de CLAUDE.md, y aquí es lo único que la fila viene
 * a decir.
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * ES LA SEGUNDA PANTALLA QUE MUESTRA CÉDULAS Y CORREOS, después de P-07 misma. Las dos son
 * del `ADMINISTRADOR`, y el servidor lo exige además de la interfaz: `GET /users` de Auth
 * **no comprueba rol**, así que la restricción tiene que ponerla este módulo.
 *
 * SIN ACCIONES DE EDICIÓN. Lo que Auth sabe se corrige en Auth, no aquí. La única acción es
 * crear la ficha que falta, que es lo nuestro.
 */

import type { FC } from "react";

import {
  NOMBRE_TIPO_INSPECTOR,
  type FilaDirectorio,
} from "../../interfaces/DirectorioAuth.ts";

type TablaDirectorioAuthProps = {
  filas: FilaDirectorio[];
  procesando: boolean;
  onCrearFicha: (fila: FilaDirectorio) => void;
  mensajeVacio: string;
};

const TablaDirectorioAuth: FC<TablaDirectorioAuthProps> = ({
  filas,
  procesando,
  onCrearFicha,
  mensajeVacio,
}) => (
  <div className="overflow-x-auto">
    <table className="table table-sm">
      <thead>
        <tr className="text-xs uppercase tracking-wider text-base-content/70">
          <th scope="col">Cédula</th>
          <th scope="col">Nombre</th>
          <th scope="col">Correo</th>
          <th scope="col">Dependencia</th>
          <th scope="col">Roles</th>
          <th scope="col">Inspector</th>
          <th scope="col">Ficha</th>
        </tr>
      </thead>
      <tbody>
        {filas.length === 0 ? (
          <tr>
            <td
              colSpan={7}
              className="px-3 py-6 text-center text-sm text-base-content/70"
            >
              {mensajeVacio}
            </td>
          </tr>
        ) : (
          filas.map((fila) => (
            <tr
              key={fila.authId}
              // Quien ya tiene ficha está resuelto: se atenúa para que destaque lo
              // pendiente, que es a lo que se viene a esta pantalla.
              className={fila.ficha ? "opacity-70" : "hover:bg-info/10"}
            >
              <td className="px-3 py-1 align-top font-mono text-xs">
                {fila.cedula || (
                  <span className="badge badge-warning badge-sm">
                    Sin cédula en Auth
                  </span>
                )}
              </td>

              <td className="px-3 py-1 align-top font-medium">
                {fila.nombre}
                <span className="block text-xs font-normal text-base-content/70">
                  {fila.usuario}
                </span>
              </td>

              <td className="px-3 py-1 align-top text-xs">{fila.correo}</td>

              <td className="px-3 py-1 align-top text-sm">
                {fila.dependencia ?? (
                  <span className="text-xs text-base-content/70">Sin dependencia</span>
                )}
              </td>

              {/* Uno por etiqueta: una lista separada por comas no deja ver de un vistazo
                  cuántos tiene, y quien acumula roles es lo que hay que mirar. */}
              <td className="px-3 py-1 align-top">
                {fila.roles.length === 0 ? (
                  <span className="text-xs text-base-content/70">Sin roles</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {fila.roles.map((rol) => (
                      <span
                        key={rol}
                        className="badge badge-outline badge-xs"
                      >
                        {rol}
                      </span>
                    ))}
                  </div>
                )}
              </td>

              {/* La sigla NO va sola: `IT` no significa nada para quien no conoce la
                  nomenclatura de Auth. Se acompaña de su nombre (regla 6). */}
              <td className="px-3 py-1 align-top">
                {fila.inspector ? (
                  <>
                    <span className="badge badge-info badge-sm">
                      {NOMBRE_TIPO_INSPECTOR[fila.inspector.tipo] ??
                        fila.inspector.tipo}
                    </span>
                    {fila.inspector.zonal && (
                      <span className="block text-xs text-base-content/70">
                        {fila.inspector.zonal}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-base-content/70">No</span>
                )}
              </td>

              <td className="px-3 py-1 align-top">
                {fila.ficha ? (
                  <>
                    <span
                      className={`badge badge-sm ${
                        fila.ficha.activo ? "badge-success" : "badge-ghost"
                      }`}
                    >
                      {fila.ficha.activo ? "Con ficha" : "Ficha dada de baja"}
                    </span>
                    <span className="block text-xs text-base-content/70">
                      {fila.ficha.apellidos} {fila.ficha.nombres}
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-start gap-1">
                    <span className="badge badge-warning badge-sm">
                      Sin ficha: no puede ser convocado
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      onClick={() => onCrearFicha(fila)}
                      disabled={procesando || !fila.cedula}
                      title={
                        fila.cedula
                          ? undefined
                          : "Sin cédula en Auth no se puede crear la ficha: es la llave con la que se enlazan."
                      }
                    >
                      Crear ficha
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default TablaDirectorioAuth;
