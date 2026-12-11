/**
 * App: Cuadro de Colores
 * Módulo: Cuadro de Colores
 * Feature: Registro por zonas (formulario 8)
 * Archivo: TarjetaZona.tsx
 * Responsabilidad: UNA zona del registro por zonas: Zonal y Punto con buscador (el punto depende de
 *   la zonal), Instituciones y Tipo de control con chips, Cantidad y el trámite por identificador.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-12-11
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * UNA SOLA TARJETA PARA LA PÁGINA Y EL CAJÓN (DS v4, sección 28). Antes había dos copias —
 * `registro/TarjetasZonas` en la página y `BloqueZonas` en el cajón— con `<select>` nativos para
 * Zonal y Punto. Ahora las dos listas pintan esta tarjeta y solo cambia su cabecera:
 *
 *   · Zonal: `SearchSelect` simple; la zonal que ya usa otra zona no se ofrece.
 *   · Punto: `SearchSelect` simple con `dependsOn` (la zonal de la zona): sin zonal se apaga con
 *     «Elija primero una zonal»; al cambiar la zonal, el punto se limpia o toma el único que hay.
 *   · Instituciones y Tipo de control: `SearchSelect` múltiple.
 *
 * Las reglas siguen en `utils/registroPorZonas.util.ts`; aquí solo se pintan.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ReactNode } from "react";

import type { ContextoTramitePorId, FilasTramite } from "../../hooks/useTramitePorIdentificador.ts";
import type { CatalogosFormulario } from "../../interfaces/Formulario.ts";
import {
  cantidadAcotada,
  MAX_CANTIDAD_POR_ZONA,
  type ZonaCaptura,
} from "../../utils/registroPorZonas.util.ts";
import { filasDeZona, type FilaTramite } from "../../utils/tramitePorIdentificador.util.ts";
import Field from "../ui/Field.tsx";
import NumberStepper from "../ui/NumberStepper.tsx";
import SearchSelect from "../ui/SearchSelect.tsx";
import ResumenTramiteZona from "./ResumenTramiteZona.tsx";

type Institucion = CatalogosFormulario["instituciones"][number];
type TipoControl = CatalogosFormulario["tiposControl"][number];

/* Etiquetas fuera del componente: el buscador las lleva en las dependencias de su filtro. */
const siglaDeInstitucion = (institucion: Institucion): string => institucion.sigla;
const nombreDeInstitucion = (institucion: Institucion): string =>
  institucion.sigla === institucion.nombre ? institucion.nombre : `${institucion.sigla} · ${institucion.nombre}`;
const nombreDeTipo = (tipo: TipoControl): string => tipo.nombre;

export type TarjetaZonaProps = {
  zona: ZonaCaptura;
  indice: number;
  /** Las zonales que ya usa otra zona: no se ofrecen. */
  usadas: ReadonlySet<number>;
  catalogos: CatalogosFormulario | null;
  /** La cabecera (Z1, el Id, «principal», quitar): la pone cada lista. */
  cabecera: ReactNode;
  /** Resaltada (la zona principal en el cajón). */
  resaltada?: boolean;
  onCambiar: (cambio: Partial<ZonaCaptura>) => void;
  /** Reemplaza la zona entera (la cantidad con trámite puede pedir confirmar). */
  onReemplazar: (zona: ZonaCaptura) => void;
  /** El trámite por identificador de la lista (`useTramitePorIdentificador`). */
  tramite: FilasTramite;
  tramitePorId?: ContextoTramitePorId;
  deshabilitado: boolean;
  intentado: boolean;
};

export default function TarjetaZona({
  zona,
  indice,
  usadas,
  catalogos,
  cabecera,
  resaltada = false,
  onCambiar,
  onReemplazar,
  tramite,
  tramitePorId,
  deshabilitado,
  intentado,
}: TarjetaZonaProps) {
  const numero = indice + 1;
  const id = (campo: string) => `zona-${numero}-${campo}`;
  const falta = (vacio: boolean) => intentado && vacio;
  const puntos = (catalogos?.puntos ?? []).filter((punto) => punto.activo !== false);
  const zonales = (catalogos?.zonales ?? []).filter((zonal) => !usadas.has(zonal.id));
  const sinPuntos = zona.zonalId !== null && !puntos.some((punto) => punto.zonalId === zona.zonalId);

  return (
    <section
      aria-label={`Zona ${numero}`}
      data-zona={numero}
      className={`flex min-w-0 flex-col gap-2.5 rounded-card border p-2.5 ${
        resaltada ? "border-primary" : "border-base-200"
      }`}
    >
      {cabecera}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-2.5 [&>*]:min-w-0">
        <Field htmlFor={id("zonal")} etiqueta="Zonal" obligatorio error={falta(zona.zonalId === null) ? "Elija la zonal." : null}>
          <SearchSelect
            modo="single"
            id={id("zonal")}
            etiqueta={`Zonales de la zona ${numero}`}
            opciones={zonales.map((zonal) => ({ clave: String(zonal.id), texto: zonal.nombre }))}
            valor={zona.zonalId === null ? "" : String(zona.zonalId)}
            onCambio={(clave) => {
              const zonalId = clave === "" ? null : Number(clave);
              const suyos = puntos.filter((punto) => punto.zonalId === zonalId);
              // Al quitar o cambiar la zonal, el punto se limpia (o toma el único).
              onCambiar({ zonalId, puntoId: suyos.length === 1 ? suyos[0].id : null });
            }}
            marcador="Buscar zonal…"
            obligatorio
            invalido={falta(zona.zonalId === null)}
            deshabilitado={deshabilitado}
            textoVacio="Todas las zonales ya están en otra zona."
          />
        </Field>
        <Field htmlFor={id("punto")} etiqueta="Punto de encuentro" obligatorio error={falta(zona.puntoId === null) ? "Elija el punto." : null}>
          <SearchSelect
            modo="single"
            id={id("punto")}
            etiqueta={`Puntos de encuentro de la zona ${numero}`}
            opciones={puntos.map((punto) => ({ clave: String(punto.id), texto: punto.nombre, padre: punto.zonalId }))}
            dependsOn={{
              padres: zona.zonalId === null ? [] : [zona.zonalId],
              marcadorSinPadre: "Elija primero una zonal",
            }}
            valor={zona.puntoId === null ? "" : String(zona.puntoId)}
            onCambio={(clave) => onCambiar({ puntoId: clave === "" ? null : Number(clave) })}
            marcador="Buscar punto…"
            marcadorDeshabilitado={sinPuntos ? "No hay puntos configurados para esta zonal" : undefined}
            obligatorio
            invalido={falta(zona.puntoId === null)}
            deshabilitado={deshabilitado || sinPuntos}
            textoVacio="No hay puntos de encuentro."
          />
        </Field>
        <Field htmlFor={id("instituciones")} etiqueta="Instituciones" obligatorio vincular={false}>
          <SearchSelect
            modo="multi"
            etiquetaOculta
            id={id("instituciones")}
            etiqueta={`Instituciones de la zona ${numero}`}
            opciones={catalogos?.instituciones ?? []}
            seleccionadas={zona.institucionIds}
            onCambio={(ids) => onCambiar({ institucionIds: ids })}
            etiquetaCorta={siglaDeInstitucion}
            etiquetaLarga={nombreDeInstitucion}
            marcador="Buscar…"
            flotante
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
            onCambio={(ids) => onCambiar({ tipoControlIds: ids })}
            etiquetaCorta={nombreDeTipo}
            etiquetaLarga={nombreDeTipo}
            marcador="Buscar…"
            flotante
            deshabilitado={deshabilitado}
            error={falta(zona.tipoControlIds.length === 0) ? "Elija al menos uno." : null}
          />
        </Field>
        <Field htmlFor={id("cantidad")} etiqueta="Cantidad" obligatorio vincular={false}>
          <NumberStepper
            id={id("cantidad")}
            etiqueta={`Cantidad de la zona ${numero}`}
            valor={zona.cantidad}
            minimo={1}
            maximo={MAX_CANTIDAD_POR_ZONA}
            deshabilitado={deshabilitado}
            onCambio={(cantidad) =>
              void tramite
                .conCantidad(zona, cantidadAcotada(cantidad), tramite.ids[indice] ?? [])
                .then((nueva) => {
                  if (nueva) onReemplazar(nueva);
                })
            }
          />
        </Field>
      </div>
      {tramite.activo && (
        <ResumenTramiteZona
          numeroFormulario={tramitePorId?.numeroFormulario ?? null}
          numeroZona={numero}
          filas={filasDeZona(zona)}
          ids={tramite.ids[indice] ?? []}
          tramites={tramite.tramites}
          inspeccionDisponible={tramite.disponible}
          usados={tramite.usados}
          intentado={intentado}
          deshabilitado={deshabilitado}
          onCambiar={(filas: FilaTramite[]) => onCambiar({ tramites: filas })}
        />
      )}
    </section>
  );
}
