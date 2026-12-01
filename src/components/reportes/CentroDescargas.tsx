/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: CentroDescargas.tsx
 * Responsabilidad: El panel «Centro de descargas»: los reportes de la persona con su estado,
 *                  progreso, motivo, tamaño y caducidad, y sus acciones.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-10
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * LOS DATOS LOS TRAE `CentroDescargasContext` (un solo sondeo para la campana y esta tabla). Aquí
 * solo se filtra por estado y se ejecutan las acciones; tras cada una se vuelve a leer.
 *
 * EL ESTADO NUNCA SOLO POR COLOR: `StatusBadge` lleva su símbolo y su texto («En cola», «Generando»,
 * «Listo», «Fallido», «Caducado»; el diccionario es `ui/estados.ts`); el progreso es un
 * `<progress>` con su porcentaje escrito.
 *
 * ACCIONES POR ESTADO (referencia del generador): Listo → Descargar · Fallido → Reintentar ·
 * Caducado → Volver a generar · En cola o generando → Cancelar · siempre → Quitar de la lista.
 *
 * DESIGN SYSTEM (2026-11-26): `DataPanel` con el filtro por estado y «Quitar caducados» en su barra
 * y la conservación en la nota; `ui/Table` con columnas Reporte (30 %) · Formato · Estado · Periodo
 * · Tamaño · Solicitado (con «Caduca …» debajo) · Acciones; `RowActions` con su tooltip (quitar en
 * rojo suave); vacío con `EmptyState` y carga con `Skeleton`. El nombre es el `titulo` del servidor
 * (la plantilla, o el reporte y su filtro principal); el periodo va solo en su columna.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useMemo, useRef, useState, type FC } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import Alert from "../ui/Alert.tsx";
import Badge from "../ui/Badge.tsx";
import Button from "../ui/Button.tsx";
import DataPanel from "../ui/DataPanel.tsx";
import FilterBar from "../ui/FilterBar.tsx";
import RowActions, { type AccionFila } from "../ui/RowActions.tsx";
import SegmentedControl from "../ui/SegmentedControl.tsx";
import StatusBadge from "../ui/StatusBadge.tsx";
import Table from "../ui/Table.tsx";
import type { VarianteBadge } from "../ui/estados.ts";
import { useCentroDescargas } from "../../hooks/useCentroDescargas.ts";
import type {
  EjecucionReporte,
  EstadoEjecucion,
  FormatoExportacion,
} from "../../interfaces/Reportes.ts";
import { ReportesService } from "../../services/reportes.service.ts";
import { descargarArchivo } from "../../utils/banner.util.ts";
import { avisoDeFallo } from "../../utils/errorApi.util.ts";
import { mensaje, toast } from "../../utils/mensaje.ts";
import {
  FILTROS_CENTRO,
  SIGLA_FORMATO,
  enProceso,
  momentoCorto,
  nombreDeEjecucion,
  pasaFiltroCentro,
  periodoCorto,
  tamanoLegible,
  textoCaducidad,
  type FiltroCentro,
} from "../../utils/reportes.util.ts";

/** El estado como lo lee la persona: `StatusBadge` decide su variante por este texto. */
const TEXTO_ESTADO: Record<EstadoEjecucion, string> = {
  EN_COLA: "En cola",
  GENERANDO: "Generando",
  LISTO: "Listo",
  FALLIDO: "Fallido",
  CADUCADO: "Caducado",
};

/** El formato es una etiqueta, no un estado: `Badge`. */
const VARIANTE_FORMATO: Record<FormatoExportacion, VarianteBadge> = {
  pdf: "error",
  xlsx: "success",
  csv: "info",
};

type Props = {
  filtro: FiltroCentro;
  onFiltro: (filtro: FiltroCentro) => void;
  /** Cuántos días se conservan los archivos (la nota del panel). */
  caducidadDias: number;
};

const CentroDescargas: FC<Props> = ({ filtro, onFiltro, caducidadDias }) => {
  const { centro, cargando, error, refrescar } = useCentroDescargas();
  const [ocupado, setOcupado] = useState<string | null>(null);
  // Las columnas son estables (ui/Table remonta las celdas si cambian): la fila ocupada se lee de
  // una referencia que se actualiza en cada pintado.
  const ocupadoRef = useRef(ocupado);
  ocupadoRef.current = ocupado;
  const { ejecuciones } = centro;
  const visibles = useMemo(
    () => ejecuciones.filter((e) => pasaFiltroCentro(e.estado, filtro)),
    [ejecuciones, filtro],
  );
  const cuenta = (id: FiltroCentro) =>
    ejecuciones.filter((e) => pasaFiltroCentro(e.estado, id)).length;
  const hayCaducados = ejecuciones.some((e) => e.estado === "CADUCADO");

  const columnas = useMemo((): ColumnDef<EjecucionReporte>[] => {
    /** Corre una acción sobre una fila y vuelve a leer el centro. */
    const accion = async (clave: string, hacer: () => Promise<unknown>, tituloError: string) => {
      setOcupado(clave);
      try {
        await hacer();
      } catch (fallo) {
        void mensaje.errorDe(fallo, { titulo: tituloError });
      } finally {
        setOcupado(null);
        await refrescar();
      }
    };

    const descargar = (e: EjecucionReporte) =>
      accion(
        `bajar:${e.id}`,
        async () => {
          const { archivo, nombre } = await ReportesService.descargar(e.id, e.nombreArchivo);
          descargarArchivo(archivo, nombre);
        },
        "No se pudo descargar el reporte",
      );

    /** Las acciones de la fila según su estado, en el orden de siempre. */
    const accionesDe = (e: EjecucionReporte, nombre: string): AccionFila[] => {
      const lista: AccionFila[] = [];
      if (e.estado === "LISTO") {
        lista.push({
          icono: "descargar",
          etiqueta: "Descargar",
          nombreAccesible: `Descargar ${nombre}`,
          onClick: () => void descargar(e),
        });
      }
      if (e.estado === "FALLIDO" || e.estado === "CADUCADO") {
        const rotulo = e.estado === "CADUCADO" ? "Volver a generar" : "Reintentar";
        lista.push({
          icono: "actualizar",
          etiqueta: rotulo,
          nombreAccesible: `${rotulo} ${nombre}`,
          onClick: () =>
            void accion(
              `re:${e.id}`,
              () => ReportesService.reintentar(e.id),
              "No se pudo volver a poner en cola",
            ),
        });
      }
      if (enProceso(e.estado)) {
        lista.push({
          icono: "cerrar",
          etiqueta: "Cancelar",
          nombreAccesible: `Cancelar ${nombre}`,
          onClick: () =>
            void accion(
              `cancelar:${e.id}`,
              () => ReportesService.cancelar(e.id),
              "No se pudo cancelar el reporte",
            ),
        });
      }
      lista.push({
        icono: "eliminar",
        etiqueta: "Quitar de la lista",
        nombreAccesible: `Quitar de la lista ${nombre}`,
        peligro: true,
        onClick: () =>
          void accion(
            `quitar:${e.id}`,
            () => ReportesService.quitar(e.id),
            "No se pudo quitar el reporte",
          ),
      });
      return lista;
    };

    return [
      {
        id: "reporte",
        header: "Reporte",
        meta: { claseCabecera: "w-3/10" },
        cell: ({ row }) => {
          const e = row.original;
          return (
            <>
              <strong className="break-words">{nombreDeEjecucion(e)}</strong>
              <div className="text-xs text-ayuda">
                {e.columnas.length} {e.columnas.length === 1 ? "columna" : "columnas"}
              </div>
            </>
          );
        },
      },
      {
        id: "formato",
        header: "Formato",
        cell: ({ row }) => (
          <Badge variante={VARIANTE_FORMATO[row.original.formato]}>
            {SIGLA_FORMATO[row.original.formato]}
          </Badge>
        ),
      },
      {
        id: "estado",
        header: "Estado",
        cell: ({ row }) => {
          const e = row.original;
          return (
            <>
              <StatusBadge estado={TEXTO_ESTADO[e.estado]} />
              {e.estado === "GENERANDO" && (
                <div className="mt-1 flex items-center gap-1.5">
                  <progress
                    className="progress progress-primary h-1.5 w-24"
                    value={e.progreso}
                    max={100}
                    aria-label={`Progreso de ${nombreDeEjecucion(e)}`}
                  />
                  <span className="text-xs text-ayuda">{e.progreso} %</span>
                </div>
              )}
              {e.estado === "FALLIDO" && e.motivoFallo && (
                <div className="mt-1 text-xs text-error">{e.motivoFallo}</div>
              )}
            </>
          );
        },
      },
      {
        id: "periodo",
        header: "Periodo",
        meta: { claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => periodoCorto(row.original.periodo.desde, row.original.periodo.hasta),
      },
      {
        id: "tamano",
        header: "Tamaño",
        meta: { tipoCelda: "numero", claseCelda: "whitespace-nowrap text-right tabular-nums", claseCabecera: "text-right" },
        cell: ({ row }) => tamanoLegible(row.original.tamanoBytes),
      },
      {
        id: "solicitado",
        header: "Solicitado",
        meta: { claseCelda: "whitespace-nowrap" },
        cell: ({ row }) => {
          const e = row.original;
          return (
            <>
              {momentoCorto(e.solicitadoEn)}
              <div
                className={`text-xs ${e.estado === "CADUCADO" ? "text-error" : "text-ayuda"}`}
                data-caduca
              >
                {textoCaducidad(e)}
              </div>
            </>
          );
        },
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { claseCelda: "w-px whitespace-nowrap", claseCabecera: "text-right" },
        cell: ({ row }) => {
          const e = row.original;
          return (
            <RowActions
              className="justify-end"
              acciones={accionesDe(e, nombreDeEjecucion(e))}
              procesando={ocupadoRef.current?.endsWith(`:${e.id}`) ?? false}
            />
          );
        },
      },
    ];
  }, [refrescar]);

  const quitarCaducados = async () => {
    setOcupado("caducados");
    try {
      const quitados = await ReportesService.quitarCaducados();
      toast.exito(
        quitados === 1 ? "Se quitó 1 reporte caducado" : `Se quitaron ${quitados} reportes caducados`,
      );
    } catch (fallo) {
      void mensaje.errorDe(fallo, { titulo: "No se pudieron quitar los caducados" });
    } finally {
      setOcupado(null);
      await refrescar();
    }
  };

  return (
    <DataPanel
      titulo="Centro de descargas"
      etiqueta="Centro de descargas"
      nota={`Los archivos se conservan ${caducidadDias} días`}
      filtros={
        <>
          <FilterBar hayFiltros={filtro !== "todos"} onLimpiar={() => onFiltro("todos")}>
          <SegmentedControl
            id="centro-filtro"
            etiqueta="Filtrar por estado"
            etiquetaOculta
            opciones={FILTROS_CENTRO.map((f) => ({
              valor: f.id,
              nombre: `${f.nombre} (${cuenta(f.id)})`,
            }))}
            valor={filtro}
            onCambiar={(valor) => onFiltro(valor as FiltroCentro)}
          />
          </FilterBar>
          <Button
            variante="outline"
            tamano="sm"
            cargando={ocupado === "caducados"}
            motivoDeshabilitado={hayCaducados ? null : "No hay reportes caducados."}
            tooltip={hayCaducados ? null : "No hay reportes caducados."}
            onClick={() => void quitarCaducados()}
          >
            Quitar caducados
          </Button>
        </>
      }
    >
      {error !== null && (
        <Alert
          variante="error"
          titulo="No se pudo cargar el centro de descargas"
          accion={{ texto: "Reintentar", onClick: () => void refrescar() }}
          className="mb-3"
        >
          {avisoDeFallo(error).texto}
        </Alert>
      )}
      <Table
        etiqueta="Centro de descargas"
        columnas={columnas}
        datos={visibles}
        idFila={(e) => e.id}
        cargando={cargando}
        paginacion={{ tamano: 10, etiqueta: "reportes" }}
        claseFila={(e) => (e.estado === "CADUCADO" ? "text-ayuda" : undefined)}
        vacio={
          ejecuciones.length === 0
            ? {
                icono: "descargar",
                titulo: "Todavía no ha generado reportes",
                texto:
                  "Configure un reporte arriba y elija «Descargar ahora» o «Generar en segundo plano». Sus archivos aparecerán aquí durante 7 días.",
              }
            : {
                icono: "buscar",
                titulo: "Nada en esta vista",
                texto: "No hay reportes con este estado. Cambie el filtro para ver los demás.",
              }
        }
      />
    </DataPanel>
  );
};

export default CentroDescargas;
