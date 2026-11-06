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
 * del formulario no se muestra. Mismo permiso: `catalogos:administrar`.
 *
 * Solo la tabla: la página pone el `PanelTabla`, «+ Nueva zona», la nota y el cajón, y el estado
 * vive en `useZonasCiudad`. «Uso» va en una línea («6 formularios · 64 puntos»); el detalle
 * —operativos, fichas, garajes y en qué formularios está activa— va al tooltip de Eliminar y
 * Desactivar cuando están apagados (2026-11-06).
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { FC } from "react";

import AccionesFila from "../common/AccionesFila.tsx";
import EtiquetaEstado from "../common/EtiquetaEstado.tsx";
import type { ZonaCiudad } from "../../interfaces/ZonaCiudad.ts";
import {
  MOTIVO_DMQ,
  motivoDesactivarZona,
  motivoEliminarZona,
  nombreSector,
  textoUso,
} from "../../utils/zonaCiudad.util.ts";

type PanelZonasCiudadProps = {
  zonas: ZonaCiudad[];
  cargando: boolean;
  procesandoId: number | null;
  resaltadoId: number | null;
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
  onEditar,
  onDesactivar,
  onReactivar,
  onEliminar,
}) => (
  <div className="app-data-table-shell overflow-x-auto">
    <table className="app-data-table table table-sm table-zebra">
      <thead>
        <tr className="app-data-table-header-row text-xs uppercase tracking-[0.16em] text-app-label">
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
              <td className="px-3 py-2 align-top text-xs">{textoUso(zona.uso)}</td>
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
                          motivo: motivoDesactivarZona(zona),
                        }
                      : { tipo: "activar", onClick: () => onReactivar(zona) }
                  }
                  eliminar={{
                    onClick: () => onEliminar(zona),
                    motivo: motivoEliminarZona(zona),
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
