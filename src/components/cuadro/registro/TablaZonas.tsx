/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: TablaZonas.tsx
 * Responsabilidad: La tabla de zonas del registro por zonas (formularios con `multiZona`): Z1, Z2…
 *   con Zonal · Punto · Instituciones · Tipo de control · Cantidad · Id por zona · quitar, y
 *   «+ Agregar zona».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-24
 *
 * Plan F10. Reemplaza en la PÁGINA a las tarjetas de `BloqueZonas` (que siguen en el cajón de
 * edición, D5) con las MISMAS reglas puras de `utils/registroPorZonas.util.ts`: una zonal por zona,
 * la que ya usa otra zona apagada, el punto apagado hasta elegir la zonal y la numeración que avanza
 * zona por zona desde la vista previa del servidor.
 */

import type { FC } from "react";

import type { CatalogosFormulario } from "../../../interfaces/Formulario.ts";
import {
  agregarZona,
  cantidadAcotada,
  MAX_CANTIDAD_POR_ZONA,
  zonalesUsadasPorOtras,
  type ZonaCaptura,
} from "../../../utils/registroPorZonas.util.ts";
import Boton from "../../common/Boton.tsx";
import SelectorTokens from "../../forms/SelectorTokens.tsx";

type Institucion = CatalogosFormulario["instituciones"][number];
type TipoControl = CatalogosFormulario["tiposControl"][number];

const sigla = (institucion: Institucion): string => institucion.sigla;
const nombreInstitucion = (institucion: Institucion): string =>
  institucion.sigla === institucion.nombre
    ? institucion.nombre
    : `${institucion.sigla} · ${institucion.nombre}`;
const nombreTipo = (tipo: TipoControl): string => tipo.nombre;

type TablaZonasProps = {
  zonas: ZonaCaptura[];
  onCambiar: (zonas: ZonaCaptura[]) => void;
  catalogos: CatalogosFormulario | null;
  /** «IG-001» o «IG-002 a IG-004» por zona; `null` sin tipo de personal o sin vista previa. */
  rangos: string[] | null;
  indicePrincipal: number;
  deshabilitado: boolean;
  intentado: boolean;
};

const TablaZonas: FC<TablaZonasProps> = ({
  zonas,
  onCambiar,
  catalogos,
  rangos,
  indicePrincipal,
  deshabilitado,
  intentado,
}) => {
  const puntos = (catalogos?.puntos ?? []).filter((punto) => punto.activo !== false);
  const cambiar = (indice: number, cambio: Partial<ZonaCaptura>): void =>
    onCambiar(zonas.map((zona, i) => (i === indice ? { ...zona, ...cambio } : zona)));

  return (
    <div className="mt-3 min-w-0" data-tabla-zonas>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-13">
          <thead>
            <tr className="text-left text-11 uppercase tracking-wider text-ayuda">
              <th className="px-1.5 pb-1.5" />
              <th className="px-1.5 pb-1.5">Zonal *</th>
              <th className="px-1.5 pb-1.5">Punto *</th>
              <th className="px-1.5 pb-1.5">Instituciones *</th>
              <th className="px-1.5 pb-1.5">Tipo de control *</th>
              <th className="px-1.5 pb-1.5">Cantidad</th>
              <th className="px-1.5 pb-1.5">Id</th>
              <th className="px-1.5 pb-1.5" />
            </tr>
          </thead>
          <tbody>
            {zonas.map((zona, indice) => {
              const numero = indice + 1;
              const usadas = zonalesUsadasPorOtras(zonas, indice);
              const propios = puntos.filter((punto) => punto.zonalId === zona.zonalId);
              const id = (campo: string) => `zona-${numero}-${campo}`;
              const falta = (vacio: boolean) => intentado && vacio;
              return (
                <tr key={indice} className="align-top" data-zona={numero}>
                  <td className="w-[52px] px-1.5 pt-3 font-bold text-secondary">
                    Z{numero}
                    {indice === indicePrincipal && zonas.length > 1 && (
                      <span className="block text-11 font-normal text-ayuda">principal</span>
                    )}
                  </td>
                  <td className="min-w-[150px] px-1.5 py-1">
                    <select
                      id={id("zonal")}
                      aria-label={`Zonal de la zona ${numero}`}
                      className={`select select-bordered w-full ${falta(zona.zonalId === null) ? "select-error" : ""}`}
                      value={zona.zonalId ?? ""}
                      disabled={deshabilitado}
                      onChange={(evento) => {
                        const zonalId = evento.target.value === "" ? null : Number(evento.target.value);
                        const suyos = puntos.filter((punto) => punto.zonalId === zonalId);
                        cambiar(indice, {
                          zonalId,
                          // Al quitar o cambiar la zonal, el punto se limpia (o toma el único).
                          puntoId: suyos.length === 1 ? suyos[0].id : null,
                        });
                      }}
                    >
                      <option value="">Elija una zonal…</option>
                      {(catalogos?.zonales ?? []).map((zonal) => (
                        <option key={zonal.id} value={zonal.id} disabled={usadas.has(zonal.id)}>
                          {zonal.nombre}
                          {usadas.has(zonal.id) ? " · ya en otra zona" : ""}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="min-w-[150px] px-1.5 py-1">
                    <select
                      id={id("punto")}
                      aria-label={`Punto de encuentro de la zona ${numero}`}
                      className={`select select-bordered w-full ${falta(zona.puntoId === null) ? "select-error" : ""}`}
                      value={zona.puntoId ?? ""}
                      disabled={deshabilitado || zona.zonalId === null}
                      onChange={(evento) =>
                        cambiar(indice, {
                          puntoId: evento.target.value === "" ? null : Number(evento.target.value),
                        })
                      }
                    >
                      <option value="">
                        {zona.zonalId === null ? "Elija primero una zonal" : "Elija un punto…"}
                      </option>
                      {propios.map((punto) => (
                        <option key={punto.id} value={punto.id}>
                          {punto.nombre}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="min-w-[170px] px-1.5 py-1 [&_.label]:hidden">
                    <SelectorTokens
                      id={id("instituciones")}
                      etiqueta={`Instituciones de la zona ${numero}`}
                      opciones={catalogos?.instituciones ?? []}
                      seleccionadas={zona.institucionIds}
                      onCambio={(ids) => cambiar(indice, { institucionIds: ids })}
                      etiquetaCorta={sigla}
                      etiquetaLarga={nombreInstitucion}
                      marcador="Buscar…"
                      unaLinea
                      deshabilitado={deshabilitado}
                      error={falta(zona.institucionIds.length === 0) ? "Elija al menos una." : null}
                    />
                  </td>
                  <td className="min-w-[190px] px-1.5 py-1 [&_.label]:hidden">
                    <SelectorTokens
                      id={id("tipos")}
                      etiqueta={`Tipo de control de la zona ${numero}`}
                      opciones={catalogos?.tiposControl ?? []}
                      seleccionadas={zona.tipoControlIds}
                      onCambio={(ids) => cambiar(indice, { tipoControlIds: ids })}
                      etiquetaCorta={nombreTipo}
                      etiquetaLarga={nombreTipo}
                      marcador="Buscar…"
                      unaLinea
                      deshabilitado={deshabilitado}
                      error={falta(zona.tipoControlIds.length === 0) ? "Elija al menos uno." : null}
                    />
                  </td>
                  <td className="w-[88px] px-1.5 py-1">
                    <input
                      id={id("cantidad")}
                      type="number"
                      min={1}
                      max={MAX_CANTIDAD_POR_ZONA}
                      aria-label={`Cantidad de la zona ${numero}`}
                      className="input input-bordered w-full"
                      value={zona.cantidad}
                      disabled={deshabilitado}
                      onChange={(evento) =>
                        cambiar(indice, { cantidad: cantidadAcotada(Number(evento.target.value)) })
                      }
                    />
                  </td>
                  <td className="whitespace-nowrap px-1.5 pt-3">
                    <span className="font-mono text-xs font-bold" data-id-zona={numero}>
                      {rangos?.[indice] ?? "—"}
                    </span>
                  </td>
                  <td className="px-1.5 py-1">
                    {zonas.length > 1 && (
                      <Boton
                        tamano="sm"
                        icono="cerrar"
                        aria-label={`Quitar la zona ${numero}`}
                        deshabilitado={deshabilitado}
                        onClick={() => onCambiar(zonas.filter((_, i) => i !== indice))}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Boton
        tamano="sm"
        className="mt-1.5"
        deshabilitado={deshabilitado}
        onClick={() => onCambiar(agregarZona(zonas))}
      >
        + Agregar zona
      </Boton>
    </div>
  );
};

export default TablaZonas;
