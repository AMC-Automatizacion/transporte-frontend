/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro de operativo configurable
 * Archivo: TarjetasZonas.tsx
 * Responsabilidad: Las zonas del registro por zonas (formularios con `multiZona`) en la PÁGINA: una
 *   tarjeta por zona (Z1, Z2…) con su Id, «Quitar zona», Zonal · Punto · Instituciones · Tipo de
 *   control en 2 × 2 y Cantidad con contador, y «+ Agregar zona».
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-26
 *
 * Plan `transporte-backend/docs/PLAN-registro-dos-columnas.md` §3 y D3: reemplaza a la tabla
 * horizontal (`TablaZonas`, retirada) para caber en la columna de 440 px. Las reglas son las MISMAS,
 * de `utils/registroPorZonas.util.ts`: una zonal por zona, la que ya usa otra zona apagada, el punto
 * apagado hasta elegir la zonal y la numeración que avanza zona por zona desde la vista previa del
 * servidor. El cajón de edición sigue con `BloqueZonas`.
 *
 * DESIGN SYSTEM DE EJECUCIÓN (2026-11-26): cada campo es un `Field` (etiqueta arriba) con `Select`,
 * `MultiSelect` (su etiqueta larga, «… de la zona N», queda para el lector de pantalla) o
 * `NumberStepper`; los botones son `Button` y el Id de la zona va con `.app-id`.
 *
 * TRÁMITE POR IDENTIFICADOR (2026-12-10): con `tramitePorId.activo`, bajo la cantidad va UNA línea
 * de resumen (`ResumenTramiteZona`, que abre la ventana de la zona) y bajar la cantidad con filas
 * escritas pide confirmar.
 */

import type { FC } from "react";

import {
  useTramitePorIdentificador,
  type ContextoTramitePorId,
} from "../../../hooks/useTramitePorIdentificador.ts";
import type { CatalogosFormulario } from "../../../interfaces/Formulario.ts";
import { filasDeZona } from "../../../utils/tramitePorIdentificador.util.ts";
import ResumenTramiteZona from "../ResumenTramiteZona.tsx";
import Alert from "../../ui/Alert.tsx";
import {
  agregarZona,
  MAX_CANTIDAD_POR_ZONA,
  zonalesUsadasPorOtras,
  type ZonaCaptura,
} from "../../../utils/registroPorZonas.util.ts";
import Button from "../../ui/Button.tsx";
import Field from "../../ui/Field.tsx";
import SearchSelect from "../../ui/SearchSelect.tsx";
import NumberStepper from "../../ui/NumberStepper.tsx";
import Select from "../../ui/Select.tsx";

type Institucion = CatalogosFormulario["instituciones"][number];
type TipoControl = CatalogosFormulario["tiposControl"][number];

const sigla = (institucion: Institucion): string => institucion.sigla;
const nombreInstitucion = (institucion: Institucion): string =>
  institucion.sigla === institucion.nombre
    ? institucion.nombre
    : `${institucion.sigla} · ${institucion.nombre}`;
const nombreTipo = (tipo: TipoControl): string => tipo.nombre;

type TarjetasZonasProps = {
  zonas: ZonaCaptura[];
  onCambiar: (zonas: ZonaCaptura[]) => void;
  catalogos: CatalogosFormulario | null;
  /** «IG-001» o «IG-002 a IG-004» por zona; `null` sin tipo de personal o sin vista previa. */
  rangos: string[] | null;
  indicePrincipal: number;
  deshabilitado: boolean;
  intentado: boolean;
  /** Trámite por identificador (2026-12-10): la marca, la persona, la fecha y la vista previa. */
  tramitePorId?: ContextoTramitePorId;
};

const TarjetasZonas: FC<TarjetasZonasProps> = ({
  zonas,
  onCambiar,
  catalogos,
  rangos,
  indicePrincipal,
  deshabilitado,
  intentado,
  tramitePorId,
}) => {
  const filasTramite = useTramitePorIdentificador(tramitePorId, zonas);
  const puntos = (catalogos?.puntos ?? []).filter((punto) => punto.activo !== false);
  const cambiar = (indice: number, cambio: Partial<ZonaCaptura>): void =>
    onCambiar(zonas.map((zona, i) => (i === indice ? { ...zona, ...cambio } : zona)));

  return (
    <div className="min-w-0" data-tarjetas-zonas>
      {filasTramite.activo && !filasTramite.disponible && (
        <div className="mb-2" data-inspeccion-caida>
          <Alert variante="warning">
            {filasTramite.motivo ?? "Inspección no responde."} Los operativos van sin trámite: escriba el memorando u oficio y el motivo de cada uno.
          </Alert>
        </div>
      )}
      {zonas.map((zona, indice) => {
        const numero = indice + 1;
        const usadas = zonalesUsadasPorOtras(zonas, indice);
        const propios = puntos.filter((punto) => punto.zonalId === zona.zonalId);
        const id = (campo: string) => `zona-${numero}-${campo}`;
        const falta = (vacio: boolean) => intentado && vacio;
        return (
          <section
            key={indice}
            className="mb-2 rounded-card border border-base-200 p-2.5"
            aria-label={`Zona ${numero}`}
            data-zona={numero}
          >
            <div className="mb-2 flex items-center gap-2">
              <b className="text-13 text-secondary">Z{numero}</b>
              {indice === indicePrincipal && zonas.length > 1 && (
                <span className="text-xs text-ayuda">principal</span>
              )}
              <span className="app-id text-xs" data-id-zona={numero}>
                {rangos?.[indice] ?? "—"}
              </span>
              {zonas.length > 1 && (
                <span className="ml-auto">
                  <Button
                    tamano="sm"
                    variante="softError"
                    icono="cerrar"
                    cuadrado
                    etiqueta={`Quitar la zona ${numero}`}
                    tooltip="Quitar zona"
                    deshabilitado={deshabilitado}
                    onClick={() => onCambiar(zonas.filter((_, i) => i !== indice))}
                  />
                </span>
              )}
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-2.5 [&>*]:min-w-0">
              <Field htmlFor={id("zonal")} etiqueta="Zonal" obligatorio>
                <Select
                  aria-label={`Zonal de la zona ${numero}`}
                  className="min-w-0"
                  error={falta(zona.zonalId === null)}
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
                </Select>
              </Field>
              <Field htmlFor={id("punto")} etiqueta="Punto de encuentro" obligatorio>
                <Select
                  aria-label={`Punto de encuentro de la zona ${numero}`}
                  className="min-w-0"
                  error={falta(zona.puntoId === null)}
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
                </Select>
              </Field>
              <Field htmlFor={id("instituciones")} etiqueta="Instituciones" obligatorio vincular={false}>
                <SearchSelect
                  modo="multi"
                  etiquetaOculta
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
              </Field>
              <Field htmlFor={id("tipos")} etiqueta="Tipo de control" obligatorio vincular={false}>
                <SearchSelect
                  modo="multi"
                  etiquetaOculta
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
              </Field>
              <Field htmlFor={id("cantidad")} etiqueta="Cantidad" vincular={false}>
                <NumberStepper
                  id={id("cantidad")}
                  etiqueta={`Cantidad de la zona ${numero}`}
                  valor={zona.cantidad}
                  maximo={MAX_CANTIDAD_POR_ZONA}
                  deshabilitado={deshabilitado}
                  onCambio={(cantidad) =>
                    void filasTramite
                      .conCantidad(zona, cantidad, filasTramite.ids[indice] ?? [])
                      .then((nueva) => {
                        if (nueva) onCambiar(zonas.map((z, i) => (i === indice ? nueva : z)));
                      })
                  }
                />
              </Field>
            </div>
            {filasTramite.activo && (
              <ResumenTramiteZona
                numeroFormulario={tramitePorId?.numeroFormulario ?? null}
                numeroZona={numero}
                filas={filasDeZona(zona)}
                ids={filasTramite.ids[indice] ?? []}
                tramites={filasTramite.tramites}
                inspeccionDisponible={filasTramite.disponible}
                usados={filasTramite.usados}
                intentado={intentado}
                deshabilitado={deshabilitado}
                onCambiar={(filas) => cambiar(indice, { tramites: filas })}
              />
            )}
          </section>
        );
      })}
      <Button tamano="sm" variante="outline" deshabilitado={deshabilitado} onClick={() => onCambiar(agregarZona(zonas))}>
        + Agregar zona
      </Button>
    </div>
  );
};

export default TarjetasZonas;
