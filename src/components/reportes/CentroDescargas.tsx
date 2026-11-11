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
 * EL ESTADO NUNCA SOLO POR COLOR: cada etiqueta lleva su icono y su texto («En cola», «Generando»,
 * «Listo», «Fallido», «Caducado»); el progreso es un `<progress>` con su porcentaje escrito.
 *
 * ACCIONES POR ESTADO (referencia del generador): Listo → Descargar · Fallido → Reintentar ·
 * Caducado → Volver a generar · En cola o generando → Cancelar · siempre → Quitar.
 *
 * AJUSTES VISUALES (2026-11-10): columnas Reporte (30 %) · Formato · Estado · Periodo · Tamaño ·
 * Solicitado (con «Caduca …» debajo, 11 px) · Acciones. Las acciones son iconos con su `Tooltip`
 * (`BotonIcono`): Descargar y Reintentar con contorno azul (`acento`); Cancelar y Quitar en gris
 * (`secundario`). El azul sólido queda para el botón principal del generador. El nombre es el
 * `titulo` del servidor (la plantilla, o el reporte y su filtro principal); el periodo va solo en su
 * columna. Fila con fondo tenue al pasar.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useState, type FC } from "react";

import { BotonIcono } from "../common/AccionesFila.tsx";
import AvisoEnLinea from "../common/AvisoEnLinea.tsx";
import Boton from "../common/Boton.tsx";
import Iconos, { type NombreIcono } from "../common/Iconos.tsx";
import Insignia, { type VarianteInsignia } from "../common/Insignia.tsx";
import Loading from "../common/Loading";
import SelectorSegmentado from "../forms/SelectorSegmentado.tsx";
import { useCentroDescargas } from "../../hooks/useCentroDescargas.ts";
import type { EjecucionReporte, EstadoEjecucion } from "../../interfaces/Reportes.ts";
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

const ESTADO: Record<
  EstadoEjecucion,
  { texto: string; variante: VarianteInsignia; icono: NombreIcono }
> = {
  EN_COLA: { texto: "En cola", variante: "suave", icono: "horario" },
  GENERANDO: { texto: "Generando", variante: "info", icono: "actualizar" },
  LISTO: { texto: "Listo", variante: "exito", icono: "check" },
  FALLIDO: { texto: "Fallido", variante: "error", icono: "alerta" },
  CADUCADO: { texto: "Caducado", variante: "neutro", icono: "candado" },
};

const VARIANTE_FORMATO = { pdf: "error", xlsx: "exito", csv: "info" } as const;

/** La etiqueta de estado: icono y texto, nunca solo el color. */
export const EtiquetaEstadoEjecucion: FC<{ estado: EstadoEjecucion }> = ({ estado }) => (
  <Insignia variante={ESTADO[estado].variante} className="gap-1 whitespace-nowrap">
    <Iconos nombre={ESTADO[estado].icono} />
    {ESTADO[estado].texto}
  </Insignia>
);

type Props = {
  filtro: FiltroCentro;
  onFiltro: (filtro: FiltroCentro) => void;
};

const CentroDescargas: FC<Props> = ({ filtro, onFiltro }) => {
  const { centro, cargando, error, refrescar } = useCentroDescargas();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const { ejecuciones } = centro;
  const visibles = ejecuciones.filter((e) => pasaFiltroCentro(e.estado, filtro));
  const cuenta = (id: FiltroCentro) =>
    ejecuciones.filter((e) => pasaFiltroCentro(e.estado, id)).length;
  const hayCaducados = ejecuciones.some((e) => e.estado === "CADUCADO");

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

  const quitarCaducados = () =>
    accion(
      "caducados",
      async () => {
        const quitados = await ReportesService.quitarCaducados();
        toast.exito(
          quitados === 1
            ? "Se quitó 1 reporte caducado"
            : `Se quitaron ${quitados} reportes caducados`,
        );
      },
      "No se pudieron quitar los caducados",
    );

  if (cargando) return <Loading />;

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-base-200 px-4 py-3">
        <SelectorSegmentado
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
        <span className="flex-1" />
        <Boton
          variante="secundario"
          tamano="sm"
          cargando={ocupado === "caducados"}
          motivoDeshabilitado={hayCaducados ? null : "No hay reportes caducados."}
          onClick={() => void quitarCaducados()}
        >
          Quitar caducados
        </Boton>
      </div>

      {error !== null && (
        <div className="p-4">
          <AvisoEnLinea
            variante="error"
            titulo="No se pudo cargar el centro de descargas"
            accion={
              <Boton variante="secundario" tamano="sm" onClick={() => void refrescar()}>
                Reintentar
              </Boton>
            }
          >
            {avisoDeFallo(error).texto}
          </AvisoEnLinea>
        </div>
      )}

      {visibles.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-base-200 text-2xl text-app-label">
            <Iconos nombre={ejecuciones.length === 0 ? "descargar" : "buscar"} />
          </span>
          <strong className="text-base text-app-strong">
            {ejecuciones.length === 0 ? "Todavía no ha generado reportes" : "Nada en esta vista"}
          </strong>
          <p className="max-w-md text-sm text-app-muted">
            {ejecuciones.length === 0
              ? "Configure un reporte arriba y elija «Descargar ahora» o «Generar en segundo plano». Sus archivos aparecerán aquí durante 7 días."
              : "No hay reportes con este estado. Cambie el filtro para ver los demás."}
          </p>
        </div>
      ) : (
        <div className="app-data-table-shell overflow-x-auto">
          <table
            className="app-data-table table table-sm w-full text-sm"
            aria-label="Centro de descargas"
          >
            <thead>
              <tr className="app-data-table-header-row text-xs uppercase tracking-[0.14em] text-app-label">
                <th scope="col" className="w-[30%]">
                  Reporte
                </th>
                <th scope="col">Formato</th>
                <th scope="col">Estado</th>
                <th scope="col">Periodo</th>
                <th scope="col" className="text-right">
                  Tamaño
                </th>
                <th scope="col">Solicitado</th>
                <th scope="col" className="text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((e) => {
                const nombre = nombreDeEjecucion(e);
                return (
                  <tr
                    key={e.id}
                    data-estado={e.estado}
                    className={`transition-colors hover:bg-base-200/60 ${e.estado === "CADUCADO" ? "text-app-muted" : ""}`}
                  >
                    <td className="text-[13px]">
                      <strong className="break-words">{nombre}</strong>
                      <div className="text-xs text-app-muted">
                        {e.columnas.length} {e.columnas.length === 1 ? "columna" : "columnas"}
                      </div>
                    </td>
                    <td>
                      <Insignia variante={VARIANTE_FORMATO[e.formato]}>
                        {SIGLA_FORMATO[e.formato]}
                      </Insignia>
                    </td>
                    <td>
                      <EtiquetaEstadoEjecucion estado={e.estado} />
                      {e.estado === "GENERANDO" && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <progress
                            className="progress progress-primary h-1.5 w-24"
                            value={e.progreso}
                            max={100}
                            aria-label={`Progreso de ${nombre}`}
                          />
                          <span className="text-xs text-app-muted">{e.progreso} %</span>
                        </div>
                      )}
                      {e.estado === "FALLIDO" && e.motivoFallo && (
                        <div className="mt-1 text-xs text-error">{e.motivoFallo}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-[13px]">
                      {periodoCorto(e.periodo.desde, e.periodo.hasta)}
                    </td>
                    <td className="whitespace-nowrap text-right text-[13px] tabular-nums">
                      {tamanoLegible(e.tamanoBytes)}
                    </td>
                    <td className="whitespace-nowrap text-[13px]">
                      {momentoCorto(e.solicitadoEn)}
                      <div
                        className={`text-[11px] ${e.estado === "CADUCADO" ? "text-error" : "text-app-muted"}`}
                        data-caduca
                      >
                        {textoCaducidad(e)}
                      </div>
                    </td>
                    <td className="w-px whitespace-nowrap text-right">
                      <div className="app-acciones-icono flex items-center justify-end gap-1">
                        {e.estado === "LISTO" && (
                          <BotonIcono
                            icono="descargar"
                            rotulo="Descargar"
                            nombre={nombre}
                            variante="acento"
                            procesando={ocupado === `bajar:${e.id}`}
                            onClick={() => void descargar(e)}
                          />
                        )}
                        {(e.estado === "FALLIDO" || e.estado === "CADUCADO") && (
                          <BotonIcono
                            icono="actualizar"
                            rotulo={e.estado === "CADUCADO" ? "Volver a generar" : "Reintentar"}
                            nombre={nombre}
                            variante="acento"
                            procesando={ocupado === `re:${e.id}`}
                            onClick={() =>
                              void accion(
                                `re:${e.id}`,
                                () => ReportesService.reintentar(e.id),
                                "No se pudo volver a poner en cola",
                              )
                            }
                          />
                        )}
                        {enProceso(e.estado) && (
                          <BotonIcono
                            icono="cerrar"
                            rotulo="Cancelar"
                            nombre={nombre}
                            procesando={ocupado === `cancelar:${e.id}`}
                            onClick={() =>
                              void accion(
                                `cancelar:${e.id}`,
                                () => ReportesService.cancelar(e.id),
                                "No se pudo cancelar el reporte",
                              )
                            }
                          />
                        )}
                        <BotonIcono
                          icono="eliminar"
                          rotulo="Quitar de la lista"
                          nombre={nombre}
                          alinear="fin"
                          procesando={ocupado === `quitar:${e.id}`}
                          onClick={() =>
                            void accion(
                              `quitar:${e.id}`,
                              () => ReportesService.quitar(e.id),
                              "No se pudo quitar el reporte",
                            )
                          }
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CentroDescargas;
