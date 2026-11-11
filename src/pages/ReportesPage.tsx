/**
 * App: Cuadro de Colores
 * Módulo: Reportes
 * Feature: Reportes · generador
 * Archivo: ReportesPage.tsx
 * Responsabilidad: El generador de reportes (tipo, filtros, columnas, plantilla, formato y modo) y,
 *                  debajo, el centro de descargas. Una sola pantalla: `/home/reportes`.
 * Desarrollador: Jose Sosa
 * Fecha: 2026-11-09
 *
 * ═══════════════════════════════════════════════════════════════════════════════
 * GENERADOR (2026-11-10, referencia «Reportes — generador … y centro de descargas»). Reemplaza la
 * pantalla de gráficos de cuatro pestañas. Arriba «Generar reporte» con la plantilla; luego
 * «1 · Reporte y filtros» y «2 · Columnas del reporte» lado a lado, «3 · Formato y envío» con la
 * estimación de filas, y al pie el «Centro de descargas».
 *
 * EL TIPO Y LOS FILTROS VIVEN EN LA URL (`?tipo=…&desde=…`): el enlace se comparte y se recarga
 * igual. Columnas, formato y modo son de la pantalla. `?centro=LISTO` (la campana) filtra el centro
 * en «Listos», baja hasta él y marca esos reportes como vistos.
 *
 * POR AHORA SOLO LA DIRECCIÓN: la ruta y el menú piden alguno de los cuatro permisos de reportes Y el
 * rol DIRECTOR (`config/reportes.ts`), y el servidor responde 403 a cualquier otro rol. Qué tipos se
 * ofrecen lo dice `/reportes/configuracion`.
 *
 * DUPLICADOS (2026-11-10): si ya tiene este mismo reporte listo, el servidor responde 409
 * `REPORTE_YA_LISTO` y aquí sale «Ya tiene este reporte listo» con [Descargar] (ese archivo),
 * [Generar de nuevo] (`repetir`) y [Cerrar]. Cualquier cambio de la configuración lo oculta. Con
 * una plantilla elegida, el pedido lleva su `plantillaId`: el centro la muestra con su nombre.
 *
 * `LimiteErrorReporte` (ErrorBoundary) envuelve el generador y el centro por separado: si uno falla
 * al pintarse, el otro sigue disponible.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import { useCallback, useEffect, useRef, useState, type FC } from "react";
import { useSearchParams } from "react-router-dom";

import AvisoEnLinea from "../components/common/AvisoEnLinea.tsx";
import Boton from "../components/common/Boton.tsx";
import EncabezadoPagina from "../components/common/EncabezadoPagina.tsx";
import Loading from "../components/common/Loading";
import PanelTabla from "../components/common/PanelTabla.tsx";
import CentroDescargas from "../components/reportes/CentroDescargas.tsx";
import FiltrosReporte from "../components/reportes/FiltrosReporte.tsx";
import FormatoYModo, { type ModoEnvio } from "../components/reportes/FormatoYModo.tsx";
import LimiteErrorReporte from "../components/reportes/LimiteErrorReporte.tsx";
import ModalGuardarPlantilla from "../components/reportes/ModalGuardarPlantilla.tsx";
import SelectorColumnas from "../components/reportes/SelectorColumnas.tsx";
import { useCentroDescargas } from "../hooks/useCentroDescargas.ts";
import type { Zonal } from "../interfaces/Formulario.ts";
import type {
  ConfiguracionReportes,
  EjecucionRepetida,
  EstimacionReporte,
  FiltrosReporte as Filtros,
  FormatoExportacion,
  OpcionesGeneracion,
  PlantillaReporte,
  TipoReporte,
} from "../interfaces/Reportes.ts";
import { CatalogoCuadroService } from "../services/catalogoCuadro.service.ts";
import { ReportesService, ejecucionRepetida } from "../services/reportes.service.ts";
import { descargarArchivo } from "../utils/banner.util.ts";
import { avisoDeFallo, esCancelacion } from "../utils/errorApi.util.ts";
import { mensaje, toast } from "../utils/mensaje.ts";
import {
  SIGLA_FORMATO,
  TITULO_REPORTE,
  momentoCorto,
  atajoDelPeriodo,
  bloqueoDelPeriodo,
  columnasPorDefecto,
  columnasVigentes,
  diasDelPeriodo,
  esFiltroCentro,
  esTipoReporte,
  filtrosDesdeUrl,
  periodoDeAtajo,
  textoEstimacion,
  urlDeFiltros,
  type FiltroCentro,
} from "../utils/reportes.util.ts";

/** Cuánto se espera tras el último cambio antes de pedir la estimación. */
export const ESPERA_ESTIMACION_MS = 400;

type EstadoConfiguracion =
  | { fase: "cargando" }
  | {
      fase: "error";
      texto: string;
      variante: "error" | "advertencia" | "info" | "exito";
    }
  | { fase: "lista"; configuracion: ConfiguracionReportes };

/** Lo que se estima: viaja como clave para que el efecto dependa de un solo valor. */
type PedidoEstimacion = {
  tipo: TipoReporte;
  filtros: Filtros;
  formato: FormatoExportacion;
  columnas: string[];
};

const ReportesPage: FC = () => {
  const [busqueda, setBusqueda] = useSearchParams();
  const { refrescar, centro } = useCentroDescargas();
  const [estado, setEstado] = useState<EstadoConfiguracion>({
    fase: "cargando",
  });
  const [intento, setIntento] = useState(0);
  const [zonales, setZonales] = useState<Zonal[]>([]);
  const [plantillas, setPlantillas] = useState<PlantillaReporte[]>([]);
  const [plantillaId, setPlantillaId] = useState<number | null>(null);
  const [columnas, setColumnas] = useState<string[] | null>(null);
  const [formato, setFormato] = useState<FormatoExportacion>("xlsx");
  const [modo, setModo] = useState<ModoEnvio>("ahora");
  const [estimacion, setEstimacion] = useState<{
    clave: string;
    dato: EstimacionReporte;
  } | null>(null);
  const [generando, setGenerando] = useState(false);
  const [guardarAbierto, setGuardarAbierto] = useState(false);
  /** El aviso de duplicado, atado a la configuración con que se pidió. */
  const [repetida, setRepetida] = useState<{ clave: string; ejecucion: EjecucionRepetida } | null>(
    null,
  );
  const [bajandoRepetida, setBajandoRepetida] = useState(false);
  const centroRef = useRef<HTMLDivElement>(null);

  const configuracion = estado.fase === "lista" ? estado.configuracion : null;
  const tipos = configuracion?.tipos.map((t) => t.tipo) ?? [];
  const tipoUrl = busqueda.get("tipo");
  const tipo: TipoReporte =
    esTipoReporte(tipoUrl) && tipos.includes(tipoUrl) ? tipoUrl : (tipos[0] ?? "operativos");
  const delTipo = configuracion?.tipos.find((t) => t.tipo === tipo) ?? null;
  const catalogo = delTipo?.columnas ?? [];
  const elegidas = columnas ?? columnasPorDefecto(catalogo);
  const filtros = filtrosDesdeUrl(busqueda);
  const centroUrl = busqueda.get("centro");
  const filtroCentro: FiltroCentro = esFiltroCentro(centroUrl) ? centroUrl : "todos";

  /** Escribe tipo y filtros en la URL sin perder el filtro del centro. */
  const escribirUrl = useCallback(
    (nuevoTipo: TipoReporte, nuevos: Filtros, nuevoCentro: FiltroCentro = filtroCentro) => {
      const url = urlDeFiltros(nuevoTipo, nuevos);
      if (nuevoCentro !== "todos") url.set("centro", nuevoCentro);
      setBusqueda(url, { replace: true });
    },
    [filtroCentro, setBusqueda],
  );

  useEffect(() => {
    let vigente = true;
    ReportesService.configuracion()
      .then((leida) => {
        if (vigente) setEstado({ fase: "lista", configuracion: leida });
      })
      .catch((fallo: unknown) => {
        if (vigente) setEstado({ fase: "error", ...avisoDeFallo(fallo) });
      });
    return () => {
      vigente = false;
    };
  }, [intento]);

  useEffect(() => {
    CatalogoCuadroService.listarZonales()
      .then(setZonales)
      // Sin zonales el filtro queda con «Todas»: el generador sigue funcionando.
      .catch(() => setZonales([]));
    ReportesService.plantillas()
      .then(setPlantillas)
      .catch(() => setPlantillas([]));
  }, []);

  // La campana: «?centro=LISTO» baja al centro y marca como vistos los listos.
  const noVistos = centro.noVistos;
  const enGenerador = estado.fase === "lista";
  useEffect(() => {
    if (filtroCentro !== "LISTO" || !enGenerador) return;
    centroRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    if (noVistos > 0) {
      ReportesService.marcarVistas()
        .then(refrescar)
        .catch(() => undefined);
    }
  }, [filtroCentro, enGenerador, noVistos, refrescar]);

  const maxDias = configuracion?.rangoMaxDias ?? 92;
  const maxDirecta = configuracion?.descargaDirectaMaxDias ?? 31;
  const forzarFondo = diasDelPeriodo(filtros.desde, filtros.hasta) > maxDirecta;
  const modoEfectivo: ModoEnvio = forzarFondo ? "fondo" : modo;
  const bloqueo =
    configuracion === null
      ? "Espere a que cargue la configuración de reportes."
      : (bloqueoDelPeriodo(filtros.desde, filtros.hasta, maxDias) ??
        (elegidas.length === 0 ? "Elija al menos una columna." : null));

  // La configuración entera: la estimación y el aviso de duplicado dependen de ella.
  const claveConfiguracion = JSON.stringify({
    tipo,
    filtros,
    formato,
    columnas: elegidas,
  } satisfies PedidoEstimacion);
  // La estimación de filas: con una espera breve tras el último cambio.
  const claveEstimacion = bloqueo ? null : claveConfiguracion;
  const repetidaVigente = repetida && repetida.clave === claveConfiguracion ? repetida : null;
  useEffect(() => {
    if (!claveEstimacion) return;
    const control = new AbortController();
    const temporizador = setTimeout(() => {
      const pedido = JSON.parse(claveEstimacion) as PedidoEstimacion;
      ReportesService.estimar(
        pedido.tipo,
        pedido.formato,
        pedido.filtros,
        pedido.columnas,
        control.signal,
      )
        .then((dato) => setEstimacion({ clave: claveEstimacion, dato }))
        .catch((fallo: unknown) => {
          if (!esCancelacion(fallo)) setEstimacion(null);
        });
    }, ESPERA_ESTIMACION_MS);
    return () => {
      clearTimeout(temporizador);
      control.abort();
    };
  }, [claveEstimacion]);
  const estimacionVigente =
    estimacion && estimacion.clave === claveEstimacion ? estimacion.dato : null;

  const cambiarTipo = (nuevo: TipoReporte) => {
    // Otro reporte, otras columnas: vuelven las suyas por defecto (referencia del generador).
    setColumnas(null);
    setPlantillaId(null);
    escribirUrl(nuevo, filtros);
  };

  const aplicarPlantilla = (id: number | null) => {
    setPlantillaId(id);
    const plantilla = plantillas.find((p) => p.id === id);
    if (!plantilla) return;
    const suyas = configuracion?.tipos.find((t) => t.tipo === plantilla.tipo)?.columnas ?? [];
    const vigentes = columnasVigentes(plantilla.columnas, suyas);
    setColumnas(vigentes.length ? vigentes : null);
    setFormato(plantilla.formato);
    escribirUrl(plantilla.tipo, {
      ...periodoDeAtajo(plantilla.periodo),
      departamento: plantilla.filtros.departamento ?? undefined,
      formularioId: plantilla.filtros.formularioId ?? undefined,
      zonaId: plantilla.filtros.zonaId ?? undefined,
    });
    toast.exito(`Plantilla «${plantilla.nombre}» aplicada`);
  };

  const quitarPlantilla = async () => {
    const plantilla = plantillas.find((p) => p.id === plantillaId);
    if (!plantilla) return;
    const hecho = await mensaje.confirmar({
      variante: "peligro",
      titulo: `¿Quitar la plantilla «${plantilla.nombre}»?`,
      mensaje: "Deja de ofrecerse en el selector. Los reportes ya generados no cambian.",
      textoPrincipal: "Quitar",
      onPrincipal: () => ReportesService.quitarPlantilla(plantilla.id),
      exito: "Plantilla quitada",
    });
    if (!hecho) return;
    setPlantillaId(null);
    setPlantillas((antes) => antes.filter((p) => p.id !== plantilla.id));
  };

  const generar = async (repetir = false) => {
    if (bloqueo) return;
    setGenerando(true);
    setRepetida(null);
    const opciones: OpcionesGeneracion = {
      ...(plantillaId !== null ? { plantillaId } : {}),
      ...(repetir ? { repetir: true } : {}),
    };
    try {
      if (modoEfectivo === "ahora") {
        const { archivo, nombre } = await ReportesService.exportar(
          tipo,
          formato,
          filtros,
          elegidas,
          opciones,
        );
        descargarArchivo(archivo, nombre);
        toast.exito(`Descargado: ${TITULO_REPORTE[tipo]} (${SIGLA_FORMATO[formato]})`);
      } else {
        await ReportesService.encolar({
          tipo,
          formato,
          filtros,
          columnas: elegidas,
          ...opciones,
        });
        toast.info("En cola", { texto: "Le avisaremos en la campana cuando esté listo." });
        escribirUrl(tipo, filtros, "todos");
      }
    } catch (fallo: unknown) {
      const igual = ejecucionRepetida(fallo);
      if (igual) {
        setRepetida({ clave: claveConfiguracion, ejecucion: igual });
        return;
      }
      void mensaje.errorDe(fallo, {
        titulo:
          modoEfectivo === "ahora"
            ? "No se pudo descargar el reporte"
            : "No se pudo poner en cola el reporte",
      });
    } finally {
      setGenerando(false);
      await refrescar();
    }
  };

  const descargarRepetida = async (ejecucion: EjecucionRepetida) => {
    setBajandoRepetida(true);
    try {
      const { archivo, nombre } = await ReportesService.descargar(
        ejecucion.id,
        `reporte.${ejecucion.formato}`,
      );
      descargarArchivo(archivo, nombre);
      setRepetida(null);
    } catch (fallo: unknown) {
      void mensaje.errorDe(fallo, { titulo: "No se pudo descargar el reporte" });
    } finally {
      setBajandoRepetida(false);
      await refrescar();
    }
  };

  if (estado.fase === "cargando") return <Loading />;
  if (estado.fase === "error") {
    return (
      <div className="flex flex-col gap-6">
        <EncabezadoPagina modulo="Reportes" titulo="Generar reporte" />
        <AvisoEnLinea
          variante={estado.variante}
          titulo="No se pudo cargar el generador de reportes"
          accion={
            <Boton variante="secundario" tamano="sm" onClick={() => setIntento((n) => n + 1)}>
              Reintentar
            </Boton>
          }
        >
          {estado.texto}
        </AvisoEnLinea>
      </div>
    );
  }

  const titulos = elegidas.map((clave) => catalogo.find((c) => c.clave === clave)?.titulo ?? clave);

  return (
    <div className="flex flex-col gap-6">
      <EncabezadoPagina
        modulo="Reportes"
        titulo="Generar reporte"
        subtitulo="Elija el reporte, sus filtros y columnas, y descárguelo o déjelo generándose."
        chips={
          delTipo && (
            <span className="badge badge-ghost badge-sm" data-chip-alcance>
              Alcance: {delTipo.alcance.texto}
            </span>
          )
        }
        contexto={
          <div className="flex flex-col gap-1">
            <label
              htmlFor="reporte-plantilla"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-app-label"
            >
              Plantilla
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                id="reporte-plantilla"
                className="select select-bordered select-sm h-9 min-h-9 w-72 max-w-full text-[13px]"
                value={plantillaId ?? ""}
                onChange={(evento) =>
                  aplicarPlantilla(evento.target.value ? Number(evento.target.value) : null)
                }
              >
                <option value="">— Sin plantilla —</option>
                {plantillas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              {plantillaId !== null && (
                <Boton
                  variante="peligroTexto"
                  tamano="sm"
                  icono="eliminar"
                  aria-label="Quitar la plantilla elegida"
                  title="Quitar la plantilla elegida"
                  onClick={() => void quitarPlantilla()}
                />
              )}
              <Boton
                variante="acento"
                tamano="sm"
                icono="guardar"
                motivoDeshabilitado={elegidas.length === 0 ? "Elija al menos una columna." : null}
                onClick={() => setGuardarAbierto(true)}
              >
                Guardar como plantilla
              </Boton>
            </div>
          </div>
        }
      />

      <LimiteErrorReporte
        titulo="el generador de reportes"
        onReintentar={() => setIntento((n) => n + 1)}
      >
        <div className="grid items-start gap-4 xl:grid-cols-2">
          <PanelTabla titulo="1 · Reporte y filtros" etiqueta="Reporte y filtros">
            <div className="p-4">
              <FiltrosReporte
                tipo={tipo}
                tipos={tipos}
                onTipo={cambiarTipo}
                filtros={filtros}
                onCambiar={(nuevos) => escribirUrl(tipo, nuevos)}
                onLimpiar={() => escribirUrl(tipo, periodoDeAtajo("mes"))}
                alcance={delTipo?.alcance ?? null}
                zonales={zonales}
                maxDias={maxDias}
              />
            </div>
          </PanelTabla>
          <PanelTabla
            titulo="2 · Columnas del reporte"
            etiqueta="Columnas del reporte"
            acciones={
              <span
                className="app-section-heading text-xs font-normal normal-case tracking-normal"
                data-contador-columnas
              >
                {elegidas.length} de {catalogo.length} columnas
              </span>
            }
          >
            <div className="p-4">
              <SelectorColumnas
                catalogo={catalogo}
                elegidas={elegidas}
                onCambiar={setColumnas}
                onRestaurar={() => setColumnas(null)}
              />
            </div>
          </PanelTabla>
        </div>

        <div className="mt-4">
          <PanelTabla
            titulo="3 · Formato y envío"
            etiqueta="Formato y envío"
            acciones={
              <span
                className="app-section-heading text-xs font-normal normal-case tracking-normal"
                data-estimacion
              >
                {estimacionVigente
                  ? `Estimado: ${textoEstimacion(estimacionVigente.filas, estimacionVigente.bytes)}`
                  : "Estimado: —"}
              </span>
            }
          >
            <div className="p-4">
              <FormatoYModo
                formato={formato}
                onFormato={setFormato}
                modo={modo}
                onModo={setModo}
                forzarFondo={forzarFondo}
                descargaDirectaMaxDias={maxDirecta}
                bloqueo={bloqueo}
                generando={generando}
                onGenerar={() => void generar()}
                aviso={
                  repetidaVigente && (
                    <AvisoEnLinea
                      variante="info"
                      titulo="Ya tiene este reporte listo"
                      accion={
                        <div className="flex flex-wrap gap-2" data-aviso-duplicado>
                          <Boton
                            variante="acento"
                            tamano="sm"
                            icono="descargar"
                            cargando={bajandoRepetida}
                            onClick={() => void descargarRepetida(repetidaVigente.ejecucion)}
                          >
                            Descargar
                          </Boton>
                          <Boton
                            variante="secundario"
                            tamano="sm"
                            cargando={generando}
                            onClick={() => void generar(true)}
                          >
                            Generar de nuevo
                          </Boton>
                          <Boton variante="enlace" tamano="sm" onClick={() => setRepetida(null)}>
                            Cerrar
                          </Boton>
                        </div>
                      }
                    >
                      {`${repetidaVigente.ejecucion.titulo} (${SIGLA_FORMATO[repetidaVigente.ejecucion.formato]}) · Solicitado: ${momentoCorto(repetidaVigente.ejecucion.solicitadoEn)}. Está en su centro de descargas.`}
                    </AvisoEnLinea>
                  )
                }
              />
            </div>
          </PanelTabla>
        </div>
      </LimiteErrorReporte>

      <div ref={centroRef} id="centro" className="scroll-mt-20">
        <PanelTabla
          titulo="Centro de descargas"
          etiqueta="Centro de descargas"
          acciones={
            <span className="app-section-heading text-xs font-normal normal-case tracking-normal">
              Los archivos se conservan {configuracion?.caducidadDias ?? 7} días
            </span>
          }
        >
          <LimiteErrorReporte titulo="el centro de descargas" onReintentar={() => void refrescar()}>
            <CentroDescargas
              filtro={filtroCentro}
              onFiltro={(f) => escribirUrl(tipo, filtros, f)}
            />
          </LimiteErrorReporte>
        </PanelTabla>
      </div>

      {guardarAbierto && (
        <ModalGuardarPlantilla
          abierto
          tipo={tipo}
          periodoActual={atajoDelPeriodo(filtros.desde, filtros.hasta)}
          columnas={titulos}
          formato={formato}
          onGuardar={(nombre, periodo) =>
            ReportesService.crearPlantilla({
              nombre,
              tipo,
              periodo,
              columnas: elegidas,
              formato,
              filtros: {
                departamento: filtros.departamento,
                formularioId: filtros.formularioId,
                zonaId: filtros.zonaId,
              },
            })
          }
          onGuardada={(guardada) => {
            setPlantillas((antes) =>
              [...antes, guardada].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
            );
            setPlantillaId(guardada.id);
            toast.exito(`Plantilla «${guardada.nombre}» guardada`);
          }}
          onCerrar={() => setGuardarAbierto(false)}
        />
      )}
    </div>
  );
};

export default ReportesPage;
