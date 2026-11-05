/**
 * App: Cuadro de Colores
 * Módulo: Administración
 * Feature: Zonas de la ciudad
 * Archivo: PanelZonasCiudad.tsx
 * Responsabilidad: Tabla de las zonas de la ciudad, la lista maestra de las zonales.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-05
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LAS ZONALES SALEN DE AQUÍ (2026-11-05). Cada zonal de un formulario, la ficha de personal, la
 * flota, los tramos y la matriz de traslados apuntan a una zona de esta lista. Es la primera
 * pestaña de Catálogos del cuadro: no es de ningún formulario, por eso con ella activa el selector
 * del formulario queda apagado. Mismo permiso: `catalogos:administrar`.
 *
 * Solo la tabla: la página pone el `PanelTabla`, «+ Nueva zona», la nota y el cajón, y el estado
 * vive en `useZonasCiudad`. En «Uso», cada formulario donde la zona está activa es un enlace a
 * «Puntos de encuentro y zonales» de ese formulario; si no es de los que el rol ve, queda en texto.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { Fragment, type FC } from "react";

import AccionesFila from "../common/AccionesFila.tsx";
import Boton from "../common/Boton.tsx";
import EtiquetaEstado from "../common/EtiquetaEstado.tsx";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import { MOTIVO_DMQ, nombreSector, textoUso } from "../../utils/zonaCiudad.util.ts";

type PanelZonasCiudadProps = {
  zonas: ZonaCiudad[];
  cargando: boolean;
  procesandoId: number | null;
  resaltadoId: number | null;
  /** Número → código de los formularios que el rol ve: los que se pueden abrir desde «Uso». */
  codigosPorNumero: ReadonlyMap<number, string>;
  onIrAFormulario: (codigo: string) => void;
  onEditar: (zona: ZonaCiudad) => void;
  onDesactivar: (zona: ZonaCiudad) => void;
  onReactivar: (zona: ZonaCiudad) => void;
  onEliminar: (zona: ZonaCiudad) => void;
};

const PanelZonasCiudad: FC<PanelZonasCiudadProps> = ({
  zonas,
  cargando,
  procesandoId,
  resaltadoId,
  codigosPorNumero,
  onIrAFormulario,
  onEditar,
  onDesactivar,
  onReactivar,
  onEliminar,
}) => (
  <div className="overflow-x-auto">
    <table className="table table-sm table-zebra">
      <thead>
        <tr className="text-xs uppercase tracking-wider text-app-label">
          <th scope="col">Zona</th>
          <th scope="col">Sector</th>
          <th scope="col">Uso</th>
          <th scope="col">Estado</th>
          <th scope="col" className="text-right">
            Acciones
          </th>
        </tr>
      </thead>
      <tbody>
        {zonas.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-app-muted">
              {cargando ? "Cargando las zonas…" : "No hay zonas de la ciudad registradas."}
            </td>
          </tr>
        ) : (
          zonas.map((zona) => (
            <tr
              key={zona.id}
              className={resaltadoId === zona.id ? "bg-primary/5" : "hover:bg-primary/5"}
            >
              <td className="px-3 py-2 align-top">
                <span className="block font-medium">{zona.nombre}</span>
                <span className="block font-mono text-xs text-app-muted">{zona.codigo}</span>
              </td>
              <td className="px-3 py-2 align-top">{nombreSector(zona.sector)}</td>
              <td className="px-3 py-2 align-top text-xs">
                <span className="block">{textoUso(zona.uso)}</span>
                {zona.formulariosActivos.length > 0 && (
                  <span className="block text-app-muted">
                    Activa en {zona.formulariosActivos.length === 1 ? "el formulario" : "los formularios"}{" "}
                    {zona.formulariosActivos.map((numero, indice) => {
                      const codigo = codigosPorNumero.get(numero);
                      return (
                        <Fragment key={numero}>
                          {indice > 0 && ", "}
                          {codigo ? (
                            <Boton
                              variante="enlace"
                              tamano="sm"
                              aria-label={`Abrir las zonales del formulario ${numero}`}
                              onClick={() => onIrAFormulario(codigo)}
                            >
                              {numero}
                            </Boton>
                          ) : (
                            numero
                          )}
                        </Fragment>
                      );
                    })}
                  </span>
                )}
              </td>
              {/* El estado lleva color y palabra (regla 6). */}
              <td className="px-3 py-2 align-top">
                <EtiquetaEstado tono={zona.activo ? "activo" : "inactivo"}>
                  {zona.activo ? "Activa" : "Inactiva"}
                </EtiquetaEstado>
              </td>
              <td className="px-3 py-2 text-right align-top">
                <AccionesFila
                  nombre={`la zona ${zona.nombre}`}
                  procesando={procesandoId === zona.id}
                  editar={{
                    onClick: () => onEditar(zona),
                    motivo: zona.esDmq ? MOTIVO_DMQ : null,
                  }}
                  estado={
                    zona.activo
                      ? {
                          tipo: "desactivar",
                          onClick: () => onDesactivar(zona),
                          motivo: zona.puedeDesactivar ? null : zona.motivoNoDesactivar,
                        }
                      : { tipo: "activar", onClick: () => onReactivar(zona) }
                  }
                  eliminar={{
                    onClick: () => onEliminar(zona),
                    motivo: zona.puedeEliminar ? null : zona.motivoNoEliminar,
                  }}
                />
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default PanelZonasCiudad;
